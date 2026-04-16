import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import MentalHistory from '@/models/MentalHistory';
import ChatHistory from '@/models/ChatHistory';
import UserMemory from '@/models/UserMemory';
import { getCurrentUser } from '@/lib/auth';
import { getLocalModelClient } from '@/lib/local-model';

/**
 * GET /api/trends
 * Returns trend data INSTANTLY — no AI call.
 * AI insights are fetched separately via POST /api/trends (lazy).
 */
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);

        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        await connectDB();

        // Run DB queries in parallel
        const [mentalHistory, recentChats] = await Promise.all([
            MentalHistory.findOne({ userId: user.userId }),
            ChatHistory.find({ userId: user.userId })
                .sort({ createdAt: -1 })
                .limit(30)
                .select('overallSentiment createdAt'),
        ]);

        const now = new Date();
        const oneWeekAgo  = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000);
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const weeklyScores = (mentalHistory?.emotionalScores ?? [])
            .filter((s: { timestamp: Date }) => new Date(s.timestamp) > oneWeekAgo);

        // Daily averages
        const dailyAverages: { [key: string]: { sum: number; count: number } } = {};
        weeklyScores.forEach((score: { timestamp: Date; score: number }) => {
            const day = new Date(score.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
            if (!dailyAverages[day]) dailyAverages[day] = { sum: 0, count: 0 };
            dailyAverages[day].sum += score.score;
            dailyAverages[day].count++;
        });

        const weeklyMoodTrend = Object.entries(dailyAverages).map(([day, data]) => ({
            day,
            averageScore: data.sum / data.count,
        }));

        const monthlyScores = (mentalHistory?.emotionalScores ?? [])
            .filter((s: { timestamp: Date }) => new Date(s.timestamp) > oneMonthAgo);

        // Monthly averages (last 30 days array pre-filled)
        const last30DaysArray: string[] = [];
        for (let i = 29; i >= 0; i--) {
            const d30 = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            last30DaysArray.push(d30.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }

        const monthlyAverages: { [key: string]: { sum: number; count: number } } = {};
        last30DaysArray.forEach(d => { monthlyAverages[d] = { sum: 0, count: 0 }; });

        monthlyScores.forEach((score: { timestamp: Date; score: number }) => {
            const dKey = new Date(score.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            if (monthlyAverages[dKey]) {
                monthlyAverages[dKey].sum += score.score;
                monthlyAverages[dKey].count++;
            }
        });

        const monthlyMoodTrend = last30DaysArray.map(day => ({
            day,
            averageScore: monthlyAverages[day].count > 0 ? monthlyAverages[day].sum / monthlyAverages[day].count : 0,
        }));

        // Emotion distribution
        const emotionCounts: { [key: string]: number } = {};
        weeklyScores.forEach((s: { emotion: string }) => {
            emotionCounts[s.emotion] = (emotionCounts[s.emotion] || 0) + 1;
        });
        const totalEmotions = Object.values(emotionCounts).reduce((a, b) => a + b, 0);
        const emotionDistribution = Object.entries(emotionCounts).map(([emotion, count]) => ({
            emotion,
            percentage: totalEmotions > 0 ? (count / totalEmotions) * 100 : 0,
        }));

        // Vocabulary richness
        const vocabularyTrend = (mentalHistory?.vocabularyRichnessMetrics ?? [])
            .filter((m: { timestamp: Date }) => new Date(m.timestamp) > oneMonthAgo)
            .map((m: { timestamp: Date; richnessScore: number; negativeRepetition: number }) => ({
                timestamp: m.timestamp,
                richness: m.richnessScore,
                negativeRepetition: m.negativeRepetition,
            }));

        const totalSessions = recentChats.length;
        const averageSentiment = recentChats.reduce(
            (sum: number, chat: { overallSentiment?: number }) => sum + (chat.overallSentiment || 0), 0
        ) / (totalSessions || 1);

        // Streak
        const checkInDates = new Set(
            (mentalHistory?.emotionalScores ?? []).map((s: { timestamp: Date }) =>
                new Date(s.timestamp).toDateString()
            )
        );
        let streak = 0;
        const d = new Date();
        while (checkInDates.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }

        // Quick static insights (no AI blocking)
        const insights: string[] = [];
        if (streak >= 3) insights.push(`✨ Great consistency! You have a ${streak}-day streak going.`);
        insights.push('📊 Keep checking in to build your personalized AI insights over time.');

        return NextResponse.json({
            success: true,
            trends: {
                weeklyMoodTrend,
                monthlyMoodTrend,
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
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

/**
 * POST /api/trends
 * Called lazily by the dashboard AFTER the page has loaded.
 * Runs the slow AI insight generation without blocking the initial load.
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        await connectDB();

        const [mentalHistory, userMemory] = await Promise.all([
            MentalHistory.findOne({ userId: user.userId }),
            UserMemory.findOne({ userId: user.userId }).lean(),
        ]);

        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const weeklyScores = (mentalHistory?.emotionalScores ?? [])
            .filter((s: { timestamp: Date }) => new Date(s.timestamp) > oneWeekAgo);

        const emotionCounts: { [key: string]: number } = {};
        weeklyScores.forEach((s: { emotion: string }) => {
            emotionCounts[s.emotion] = (emotionCounts[s.emotion] || 0) + 1;
        });
        const total = Object.values(emotionCounts).reduce((a, b) => a + b, 0);
        const emotionDistribution = Object.entries(emotionCounts).map(([emotion, count]) => ({
            emotion,
            percentage: total > 0 ? (count / total) * 100 : 0,
        }));

        const checkInDates = new Set(
            (mentalHistory?.emotionalScores ?? []).map((s: { timestamp: Date }) =>
                new Date(s.timestamp).toDateString()
            )
        );
        let streak = 0;
        const d2 = new Date();
        while (checkInDates.has(d2.toDateString())) { streak++; d2.setDate(d2.getDate() - 1); }

        const insights = await generateAIInsights(weeklyScores, emotionDistribution, streak, userMemory);

        return NextResponse.json({ success: true, insights });

    } catch (error) {
        console.error('Insights generation error:', error);
        return NextResponse.json({ error: 'Failed to generate insights' }, { status: 500 });
    }
}

async function generateAIInsights(
    weeklyScores: Array<{ score: number; emotion: string; timestamp: Date }>,
    emotionDistribution: Array<{ emotion: string; percentage: number }>,
    streak: number,
    userMemory: any
): Promise<string[]> {
    const defaultInsights: string[] = [];
    if (streak >= 3) defaultInsights.push(`✨ Great consistency! You have a ${streak}-day streak going.`);

    if (weeklyScores.length < 2 && (!userMemory || userMemory.sessionSummaries?.length === 0)) {
        defaultInsights.push('📊 Keep checking in to build your personalized AI insights over time.');
        return defaultInsights;
    }

    try {
        let promptData = `Streak: ${streak} days\n`;
        promptData += `Weekly Emotion Distribution: ${emotionDistribution.map(e => `${e.emotion}: ${Math.round(e.percentage)}%`).join(', ')}\n`;

        if (userMemory?.facts?.length > 0) {
            promptData += `User Context/Facts: ${userMemory.facts.map((f: any) => f.text).join(' | ')}\n`;
        }
        if (userMemory?.emotionalProfile?.triggers?.length > 0) {
            promptData += `Known Triggers: ${userMemory.emotionalProfile.triggers.join(', ')}\n`;
        }
        if (userMemory?.sessionSummaries?.length > 0) {
            const recent = userMemory.sessionSummaries.slice(-3).map((s: any) => s.summary).join(' | ');
            promptData += `Recent Session Summaries: ${recent}\n`;
        }

        const resp = await getLocalModelClient().createJsonCompletion(
            [
                {
                    role: 'system' as const,
                    content: `You are Mind Mitra's AI Insight Generator. Analyze the provided user data and generate exactly 3 highly personalized, empathetic, and uniquely helpful insights.
Do NOT generate generic insights like "You have a 3 day streak" - the UI already shows stats.
Instead, find patterns: "We noticed your mood often dips when you discuss exams, consider a 5-minute meditation tonight."
Return ONLY valid JSON with a single key "insights" mapping to an array of 3 strings. Each string should start with a relevant emoji.`,
                },
                { role: 'user' as const, content: promptData },
            ],
            { temperature: 0.4, num_predict: 300 }
        );

        if (resp && typeof resp === 'object' && Array.isArray(resp.insights) && resp.insights.length > 0) {
            return resp.insights as string[];
        }
    } catch (error) {
        console.error('AI Insight Generation failed:', error);
    }

    defaultInsights.push('📊 Keep checking in to build your personalized AI insights over time.');
    return defaultInsights;
}
