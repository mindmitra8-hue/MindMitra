import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import MentalHistory from '@/models/MentalHistory';
import { getCurrentUser } from '@/lib/auth';

// Map dashboard mood options to a numeric score (-1 to 1)
const MOOD_SCORES: Record<string, number> = {
    great: 0.9,
    good: 0.5,
    okay: 0.1,
    low: -0.4,
    struggling: -0.8,
};

// Map mood to an emotion label that fits the existing emotion schema
const MOOD_EMOTIONS: Record<string, string> = {
    great: 'happy',
    good: 'happy',
    okay: 'neutral',
    low: 'sad',
    struggling: 'sad',
};

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const body = await request.json();
        const { mood } = body as { mood: string };

        if (!mood || !MOOD_SCORES[mood]) {
            return NextResponse.json(
                { error: 'Invalid mood value. Must be one of: great, good, okay, low, struggling' },
                { status: 400 }
            );
        }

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

        // Push a new emotional score entry from the manual mood check-in
        mentalHistory.emotionalScores.push({
            timestamp: new Date(),
            score: MOOD_SCORES[mood],
            emotion: MOOD_EMOTIONS[mood],
            intensity: Math.abs(MOOD_SCORES[mood]),    // intensity = magnitude of the score
        });

        await mentalHistory.save();

        return NextResponse.json({ success: true, mood, score: MOOD_SCORES[mood] });

    } catch (error) {
        console.error('Mood save error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
