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

// ── GET /api/journal/[id] — fetch single full entry ───────────────────────────
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(request);
        if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

        await connectDB();
        const { id } = await params;
        const entry = await JournalEntry.findOne({ _id: id, userId: user.userId });
        if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });

        return NextResponse.json({
            success: true,
            entry: {
                id: entry._id,
                title: entry.title,
                content: entry.content,
                mood: entry.mood,
                tags: entry.tags,
                aiScanned: entry.aiScanned,
                sentiment: entry.sentiment,
                dominantEmotion: entry.dominantEmotion,
                createdAt: entry.createdAt,
                updatedAt: entry.updatedAt,
            },
        });
    } catch (error) {
        console.error('Journal GET [id] error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// ── PATCH /api/journal/[id] — update entry ────────────────────────────────────
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(request);
        if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

        const body = await request.json();
        const { title, content, mood } = body;

        if (content !== undefined && content.length > 5000) {
            return NextResponse.json({ error: 'Content exceeds 5000 characters' }, { status: 400 });
        }

        await connectDB();
        const { id } = await params;
        const entry = await JournalEntry.findOne({ _id: id, userId: user.userId });
        if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });

        if (title !== undefined) entry.title = title.slice(0, 120);
        if (content !== undefined) {
            entry.content = content.trim();
            entry.aiScanned = false;  // re-scan on edit
            entry.tags = [];
        }
        if (mood !== undefined) entry.mood = mood;

        await entry.save();

        // Re-trigger AI scan if content changed
        if (content !== undefined) {
            analyzeJournalAsync(
                user.userId,
                String(entry._id),
                entry.content,
                entry.mood,
                getGroqClient(),
            );
        }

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
                updatedAt: entry.updatedAt,
            },
        });
    } catch (error) {
        console.error('Journal PATCH error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// ── DELETE /api/journal/[id] — delete entry ───────────────────────────────────
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(request);
        if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

        await connectDB();
        const { id } = await params;
        const result = await JournalEntry.deleteOne({ _id: id, userId: user.userId });
        if (result.deletedCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Journal DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
