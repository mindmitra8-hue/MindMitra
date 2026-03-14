import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import MentalHistory from '@/models/MentalHistory';
import { getCurrentUser } from '@/lib/auth';

// Recommendations based on dominant emotion
const EMOTION_RECOMMENDATIONS: { [key: string]: { title: string; items: string[] } } = {
    sad: {
        title: "We noticed you're feeling down. Here are some things that might help:",
        items: [
            "🫁 Try a guided breathing exercise — inhale for 4 seconds, hold for 4, exhale for 4",
            "📝 Write down 3 things you're grateful for, no matter how small",
            "🎵 Listen to music that makes you feel comforted",
            "🤝 Reach out to someone you trust — you don't have to face this alone",
            "🚶 Take a short walk outside, even just 5 minutes can help",
        ],
    },
    angry: {
        title: "It looks like you might be feeling frustrated. Try these calming strategies:",
        items: [
            "🧊 Hold something cold (ice cube, cold water) to ground yourself",
            "💪 Try progressive muscle relaxation — tense and release each muscle group",
            "📝 Write down what's making you angry without filtering",
            "🫁 Practice box breathing: 4 sec inhale, 4 sec hold, 4 sec exhale, 4 sec hold",
            "🏃 Channel the energy into physical activity",
        ],
    },
    fearful: {
        title: "We can see you might be feeling anxious. Here's what can help:",
        items: [
            "🌍 5-4-3-2-1 Grounding: Name 5 things you see, 4 you touch, 3 you hear, 2 you smell, 1 you taste",
            "🫁 Slow your breathing — long exhales activate your calming system",
            "🧠 Remind yourself: 'This feeling is temporary. I am safe right now.'",
            "📱 Talk to someone you trust about what you're feeling",
            "🧘 Try a body scan meditation to release tension",
        ],
    },
    disgusted: {
        title: "We noticed some discomfort. Here are some self-compassion exercises:",
        items: [
            "💜 Practice self-compassion — speak to yourself as you would to a close friend",
            "🔄 Try reframing: What would a different perspective look like?",
            "🧘 Do a mindful body scan to check in with how you're physically feeling",
            "📖 Journal about this feeling without judgment",
            "🌿 Step into a different environment for a fresh perspective",
        ],
    },
    neutral: {
        title: "You seem calm and balanced. Here's how to maintain and explore:",
        items: [
            "📝 This is a great time for reflective journaling",
            "🎯 Set a small intention for the rest of your day",
            "🧘 Try a short mindfulness meditation to deepen your awareness",
            "🎨 Engage in a creative activity — drawing, writing, or music",
            "📊 Review your emotional patterns on the dashboard",
        ],
    },
    happy: {
        title: "You're looking great! Here's how to capture this positive energy:",
        items: [
            "🌟 Take a moment to savor this feeling — what contributed to it?",
            "📝 Write down what made you feel this way so you can recreate it",
            "🤝 Share your positivity with someone — it amplifies good feelings",
            "🎯 Use this energy to tackle something you've been putting off",
            "🔥 Your streak is building! Keep checking in daily",
        ],
    },
    surprised: {
        title: "Something caught you off guard! Here's how to process it:",
        items: [
            "🤔 Take a moment to reflect — what surprised you?",
            "📝 Journal about unexpected feelings to build emotional awareness",
            "🫁 A few deep breaths can help you process unexpected emotions",
            "💬 Talk about what you're experiencing with someone you trust",
            "🧠 Surprise often signals growth — embrace new experiences",
        ],
    },
};

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);

        const body = await request.json();
        const {
            dominantEmotion,
            emotionDistribution,
            sessionDuration,
            averageConfidence,
            totalDetections,
        } = body;

        // Validate required fields
        if (!dominantEmotion || !emotionDistribution) {
            return NextResponse.json(
                { error: 'Missing required fields: dominantEmotion, emotionDistribution' },
                { status: 400 }
            );
        }

        // Generate recommendations
        const recommendations = EMOTION_RECOMMENDATIONS[dominantEmotion] ||
            EMOTION_RECOMMENDATIONS['neutral'];

        // Determine if this is a concerning session
        const negativeEmotions = ['sad', 'angry', 'fearful', 'disgusted'];
        const isConcerning = negativeEmotions.includes(dominantEmotion);

        // Calculate emotional variability
        const emotionValues = Object.values(emotionDistribution) as number[];
        const maxEmotion = Math.max(...emotionValues);
        const expressionVariability = 1 - maxEmotion; // Higher = more variable

        // Save to database if user is authenticated
        if (user) {
            await connectDB();

            let mentalHistory = await MentalHistory.findOne({ userId: user.userId });

            if (!mentalHistory) {
                mentalHistory = new MentalHistory({
                    userId: user.userId,
                    emotionalScores: [],
                    vocabularyRichnessMetrics: [],
                    facialExpressionMetrics: [],
                });
            }

            // Add emotional score entry
            mentalHistory.emotionalScores.push({
                timestamp: new Date(),
                score: getEmotionScore(dominantEmotion),
                emotion: dominantEmotion,
                intensity: averageConfidence || 0.7,
            });

            // Add facial expression metrics
            mentalHistory.facialExpressionMetrics.push({
                timestamp: new Date(),
                dominantEmotion,
                expressionVariability,
                neutralDominance: emotionDistribution['neutral'] || 0,
                emotionalResponsiveness: 1 - (emotionDistribution['neutral'] || 0),
            });

            await mentalHistory.save();
        }

        return NextResponse.json({
            success: true,
            saved: !!user,
            session: {
                dominantEmotion,
                averageConfidence,
                sessionDuration,
                totalDetections,
                isConcerning,
            },
            recommendations: {
                title: recommendations.title,
                items: recommendations.items,
            },
        });

    } catch (error) {
        console.error('Video session save error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

// Map emotions to a sentiment score (-1 to 1)
function getEmotionScore(emotion: string): number {
    const scores: { [key: string]: number } = {
        happy: 0.8,
        surprised: 0.3,
        neutral: 0,
        sad: -0.6,
        fearful: -0.5,
        angry: -0.7,
        disgusted: -0.4,
    };
    return scores[emotion] ?? 0;
}
