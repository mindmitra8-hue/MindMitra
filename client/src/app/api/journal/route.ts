import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import JournalEntry from '@/models/JournalEntry';
import { getCurrentUser } from '@/lib/auth';
import { analyzeJournalAsync } from '@/lib/journal-analysis';
import Groq from 'groq-sdk';

let groqClient: Groq | null = null;
function getGroqClient(): Groq | null {
    if (!process.env.GROQ_API_KEY) return null;
    if (!groqClient) groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    return groqClient;
}

// ── GET /api/journal — list user's entries ────────────────────────────────────
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        await connectDB();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page') ?? '1', 10);
        const limit = 30;
        const skip = (page - 1) * limit;

        const entries = await JournalEntry.find({ userId: user.userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('title content mood tags aiScanned sentiment dominantEmotion createdAt updatedAt');

        const total = await JournalEntry.countDocuments({ userId: user.userId });

        return NextResponse.json({
            success: true,
            entries: entries.map((e) => ({
                id: e._id,
                title: e.title,
                snippet: e.content.slice(0, 160),
                content: e.content,
                mood: e.mood,
                tags: e.tags,
                aiScanned: e.aiScanned,
                sentiment: e.sentiment,
                dominantEmotion: e.dominantEmotion,
                createdAt: e.createdAt,
                updatedAt: e.updatedAt,
            })),
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error('Journal GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// ── POST /api/journal — create new entry ──────────────────────────────────────
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const body = await request.json();
        const { title = '', content, mood = '' } = body;

        if (!content || typeof content !== 'string' || content.trim().length === 0) {
            return NextResponse.json({ error: 'Content is required' }, { status: 400 });
        }
        if (content.length > 5000) {
            return NextResponse.json({ error: 'Content exceeds 5000 characters' }, { status: 400 });
        }

        await connectDB();

        const entry = await JournalEntry.create({
            userId: user.userId,
            title: title.slice(0, 120),
            content: content.trim(),
            mood,
        });

        // Fire-and-forget AI scan
        analyzeJournalAsync(
            user.userId,
            String(entry._id),
            content.trim(),
            mood,
            getGroqClient(),
        );

        return NextResponse.json({
            success: true,
            entry: {
                id: entry._id,
                title: entry.title,
                snippet: entry.content.slice(0, 160),
                content: entry.content,
                mood: entry.mood,
                tags: entry.tags,
                aiScanned: entry.aiScanned,
                createdAt: entry.createdAt,
            },
        }, { status: 201 });
    } catch (error) {
        console.error('Journal POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
