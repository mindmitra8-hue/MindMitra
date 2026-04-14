import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import UserMemory from '@/models/UserMemory';
import { getCurrentUser } from '@/lib/auth';
import ChatHistory from '@/models/ChatHistory';

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        await connectDB();

        const [userMemory, chatHistories] = await Promise.all([
            UserMemory.findOne({ userId: user.userId }).lean(),
            ChatHistory.find({ userId: user.userId }).sort({ createdAt: -1 }).lean()
        ]);

        if (!userMemory || !userMemory.sessionSummaries) {
            return NextResponse.json({ success: true, sessions: [] });
        }

        // Sort by date descending
        const sortedSessions = userMemory.sessionSummaries.sort((a: any, b: any) => {
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        });

        const enrichedSessions = sortedSessions.map((sessionSummary: any) => {
            const sessionTime = new Date(sessionSummary.date).getTime();
            let closestChat = null;
            let minDiff = Infinity;
            for (const chat of (chatHistories || [])) {
                const chatTime = new Date(chat.createdAt).getTime();
                const diff = Math.abs(chatTime - sessionTime);
                if (diff < minDiff) {
                    minDiff = diff;
                    closestChat = chat;
                }
            }

            let messages: any[] = [];
            // Match if within 12 hours
            if (closestChat && minDiff < 1000 * 60 * 60 * 12) {
                 messages = closestChat.messages.map((m: any) => ({ role: m.role, content: m.content }));
            }

            return {
                ...sessionSummary,
                messages,
                sessionId: closestChat ? closestChat.sessionId : null
            };
        });

        return NextResponse.json({
            success: true,
            sessions: enrichedSessions,
        });
    } catch (error) {
        console.error('Get sessions error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
