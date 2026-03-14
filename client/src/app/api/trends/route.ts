import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import MentalHistory from '@/models/MentalHistory';
import ChatHistory from '@/models/ChatHistory';
import UserMemory from '@/models/UserMemory';
import { getCurrentUser } from '@/lib/auth';
import Groq from 'groq-sdk';

const groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json(
                { error: 'Not authenticated' },
                { status: 401 }
            );
        }

        await connectDB();

        // Get mental history
        const mentalHistory = await MentalHistory.findOne({ userId: user.userId });

        // Get recent chat statistics
        const recentChats = await ChatHistory.find({ userId: user.userId })
            .sort({ createdAt: -1 })
            .limit(30);

        // Calculate trends
        const now = new Date();
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        // Weekly emotional scores
        const weeklyScores = mentalHistory?.emotionalScores
            .filter(score => new Date(score.timestamp) > oneWeekAgo) || [];

        // Calculate daily averages for the week
        const dailyAverages: { [key: string]: { sum: number; count: number } } = {};
        weeklyScores.forEach(score => {
            const day = new Date(score.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
            if (!dailyAverages[day]) {
                dailyAverages[day] = { sum: 0, count: 0 };
            }
            dailyAverages[day].sum += score.score;
            dailyAverages[day].count += 1;
        });

        const weeklyTrend = Object.entries(dailyAverages).map(([day, data]) => ({
            day,
            averageScore: data.sum / data.count,
        }));

        // Calculate emotion distribution
        const emotionCounts: { [key: string]: number } = {};
        weeklyScores.forEach(score => {
            emotionCounts[score.emotion] = (emotionCounts[score.emotion] || 0) + 1;
        });

        const totalEmotions = Object.values(emotionCounts).reduce((a, b) => a + b, 0);
        const emotionDistribution = Object.entries(emotionCounts).map(([emotion, count]) => ({
            emotion,
            percentage: totalEmotions > 0 ? (count / totalEmotions) * 100 : 0,
        }));

        // Calculate vocabulary richness trend
        const vocabularyTrend = mentalHistory?.vocabularyRichnessMetrics
            .filter(metric => new Date(metric.timestamp) > oneMonthAgo)
            .map(metric => ({
                timestamp: metric.timestamp,
                richness: metric.richnessScore,
                negativeRepetition: metric.negativeRepetition,
            })) || [];

        // Calculate overall stats
        const totalSessions = recentChats.length;
        const averageSentiment = recentChats.reduce((sum, chat) =>
            sum + (chat.overallSentiment || 0), 0) / (totalSessions || 1);

        // Calculate streak (consecutive days with check-ins)
        const checkInDates = new Set(
            (mentalHistory?.emotionalScores || []).map(score =>
                new Date(score.timestamp).toDateString()
            )
        );

        let streak = 0;
        let currentDate = new Date();
        while (checkInDates.has(currentDate.toDateString())) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        }

        // Get UserMemory for deep insights
        const userMemory = await UserMemory.findOne({ userId: user.userId }).lean();

        const insights = await generateInsightsAsync(weeklyScores, emotionDistribution, streak, userMemory);

        return NextResponse.json({
            success: true,
            trends: {
                weeklyMoodTrend: weeklyTrend,
                emotionDistribution,
                vocabularyTrend,
                averageSentiment,
                totalSessions,
                streak,
                insights,
            },
        });

    } catch (error) {
        console.error('Get trends error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

async function generateInsightsAsync(
    weeklyScores: Array<{ score: number; emotion: string; timestamp: Date }>,
    emotionDistribution: Array<{ emotion: string; percentage: number }>,
    streak: number,
    userMemory: any
): Promise<string[]> {
    const defaultInsights: string[] = [];
    if (streak >= 3) defaultInsights.push(`✨ Great consistency! You have a ${streak}-day streak going.`);

    // If no real data to analyze, return defaults
    if (weeklyScores.length < 2 && (!userMemory || userMemory.sessionSummaries.length === 0)) {
        defaultInsights.push(`📊 Keep checking in to build your personalized AI insights over time.`);
        return defaultInsights;
    }

    try {
        // Compile a compressed string of data for the AI to analyze
        let promptData = `Streak: ${streak} days\n`;
        promptData += `Weekly Emotion Distribution: ${emotionDistribution.map(e => `${e.emotion}: ${Math.round(e.percentage)}%`).join(', ')}\n`;

        if (userMemory) {
            if (userMemory.facts && userMemory.facts.length > 0) {
                promptData += `User Context/Facts: ${userMemory.facts.map((f: any) => f.text).join(' | ')}\n`;
            }
            if (userMemory.emotionalProfile?.triggers?.length > 0) {
                promptData += `Known Triggers: ${userMemory.emotionalProfile.triggers.join(', ')}\n`;
            }
            if (userMemory.sessionSummaries && userMemory.sessionSummaries.length > 0) {
                const recentSummaries = userMemory.sessionSummaries.slice(-3).map((s: any) => s.summary).join(' | ');
                promptData += `Recent Session Summaries: ${recentSummaries}\n`;
            }
        }

        const resp = await groqClient.chat.completions.create({
            model: 'llama-3.1-8b-instant',
            messages: [
                {
                    role: 'system',
                    content: `You are Mind Mitra's AI Insight Generator. Analyze the provided user data and generate exactly 3 highly personalized, empathetic, and uniquely helpful insights. 
Do NOT generate generic insights like "You have a 3 day streak" - the UI already shows stats.
Instead, find patterns: "We noticed your mood often dips when you discuss exams, consider a 5-minute meditation tonight."
Return ONLY valid JSON with a single key "insights" mapping to an array of 3 strings. Each string should start with a relevant emoji.`,
                },
                { role: 'user', content: promptData },
            ],
            response_format: { type: 'json_object' },
            max_tokens: 300,
            temperature: 0.4,
        });

        const jsonStr = resp.choices[0]?.message?.content?.trim();
        if (jsonStr) {
            const parsed = JSON.parse(jsonStr);
            if (Array.isArray(parsed.insights) && parsed.insights.length > 0) {
                return parsed.insights;
            }
        }
    } catch (error) {
        console.error('AI Insight Generation failed:', error);
    }

    // Fallback if AI fails
    defaultInsights.push(`📊 Keep checking in to build your personalized AI insights over time.`);
    return defaultInsights;
}
