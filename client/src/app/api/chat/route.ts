/**
 * app/api/chat/route.ts
 *
 * Optimised Groq chat endpoint — 4-phase token/request reduction strategy:
 *
 * Phase 1 — Quick wins
 *   • Trivial bypass   : pure regex short-circuit for filler messages (no Groq call)
 *   • Opener cache     : pre-written empathetic responses for the 10 most common first messages
 *   • Compressed prompt: ~220 tokens vs the old ~400 tokens
 *   • max_tokens 400→280
 *
 * Phase 2 — Memory layer
 *   • buildMemoryContext() fetches user facts/summaries from MongoDB → injected into system prompt
 *   • conversationHistory slice: 6 turns → 2 turns (memory fills the gap)
 *   • updateMemoryAsync() runs in background after response is sent (zero latency cost)
 *
 * Phase 3 — Model routing
 *   • Simple / neutral messages → llama-3.1-8b-instant   (14 400 req/day free)
 *   • Complex / crisis messages → llama-3.3-70b-versatile (1 000 req/day free)
 *
 * Phase 4 — Opener cache
 *   • First message in a session matched against OPENER_CACHE → zero API call
 */

import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import connectDB from '@/lib/mongodb';
import ChatHistory from '@/models/ChatHistory';
import MentalHistory from '@/models/MentalHistory';
import { getCurrentUser } from '@/lib/auth';
import { buildMemoryContext, updateMemoryAsync } from '@/lib/memory';
import {
    analyzeText,
    generateResponse,
    getRecommendations,
    ConversationContext,
    createConversationContext,
} from '@/lib/nlp';

// ─── Groq client (lazy singleton) ────────────────────────────────────────────
let groqClient: Groq | null = null;
function getGroqClient(): Groq | null {
    if (!process.env.GROQ_API_KEY) return null;
    if (!groqClient) groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    return groqClient;
}

// ─── In-memory session context store ─────────────────────────────────────────
const sessionContexts = new Map<string, ConversationContext>();

function cleanupContexts() {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    for (const [key, ctx] of sessionContexts) {
        if (ctx.sessionStartTime < twoHoursAgo) sessionContexts.delete(key);
    }
}

function generateSessionId(): string {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 15);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1 — Trivial bypass (skip Groq entirely for filler messages)
// ═══════════════════════════════════════════════════════════════════════════════

const TRIVIAL_PATTERN =
    /^(ok|okay|yes|yeah|yep|nope|nah|sure|alright|fine|hmm?|mhm|uh huh|thanks?|thank you|ty|thx|great|nice|cool|got it|i see|understood|k)\.?[!?]?$/i;

const TRIVIAL_RESPONSES = [
    "I'm right here 🌿 Take your time — what's on your mind?",
    "Of course. You can share as much or as little as you'd like.",
    "I hear you. What would you like to explore together?",
    "I'm listening 💜 Whenever you're ready.",
];

function getTrivialResponse(message: string): string | null {
    if (!TRIVIAL_PATTERN.test(message.trim())) return null;
    return TRIVIAL_RESPONSES[Math.floor(Math.random() * TRIVIAL_RESPONSES.length)];
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 4 — Opener cache (pre-written responses for first message in session)
// ═══════════════════════════════════════════════════════════════════════════════

const OPENER_CACHE = new Map<string, string>([
    ['hi', "Hello! 🌿 I'm glad you're here. How are you feeling today?"],
    ['hey', "Hey there 👋 I'm here and ready to listen. What's on your mind?"],
    ['hello', "Hi! Welcome — this is a safe space. How are you doing today?"],

    ["i feel sad",
        "I'm really glad you shared that. Sadness is valid, and you don't have to face it alone.\n\nWhat's been weighing on your heart lately?"],
    ["i'm feeling sad",
        "It takes courage to acknowledge that feeling. I'm here with you.\n\nWould you like to tell me what's been going on?"],
    ["i feel anxious",
        "Anxiety can feel so overwhelming — like your thoughts are racing ahead of you.\n\nCan you tell me what's making you feel anxious right now?"],
    ["i'm feeling anxious",
        "It's okay to feel anxious, and it's brave to name it 💜\n\nWhat's been on your mind that's been making you feel this way?"],
    ["i'm stressed",
        "Stress has a way of creeping into everything. I'm here to help you work through it.\n\nWhat's been feeling most overwhelming for you lately?"],
    ["i feel stressed",
        "That sounds really tough. You don't have to carry it alone.\n\nWhat's been causing you the most stress?"],
    ["i can't sleep",
        "Sleep struggles are exhausting in more ways than one. I'm sorry you're going through that.\n\nIs your mind racing at night, or is something specific keeping you awake?"],
    ["feeling overwhelmed",
        "It sounds like a lot is piling up right now. That's a really hard place to be.\n\nWhat feels like the biggest thing weighing on you?"],
]);

function getCachedOpenerResponse(message: string): string | null {
    return OPENER_CACHE.get(message.trim().toLowerCase()) ?? null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 3 — Model routing
// ═══════════════════════════════════════════════════════════════════════════════

const COMPLEX_KEYWORDS = /\b(suicid|self.harm|want to die|end my life|kill myself|hopeless|worthless|can'?t go on|no point|give up on life)\b/i;

function selectModel(message: string, isCrisis: boolean, sentiment: number): string {
    // Always use powerful model for crisis or severe distress
    if (isCrisis || sentiment < -0.5 || COMPLEX_KEYWORDS.test(message)) {
        return 'llama-3.3-70b-versatile';
    }
    // Long emotional messages warrant the better model
    if (message.length > 150 && sentiment < -0.2) {
        return 'llama-3.3-70b-versatile';
    }
    // Simple / short / neutral → cheap fast model
    if (message.length <= 100 && sentiment >= -0.2) {
        return 'llama-3.1-8b-instant';
    }
    return 'llama-3.3-70b-versatile';
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1 — Compressed system prompt (~220 tokens vs old ~400)
// ═══════════════════════════════════════════════════════════════════════════════

function buildSystemPrompt(
    emotion: string,
    sentiment: number,
    isCrisis: boolean,
    memoryContext: string,
): string {
    const sentimentLabel =
        sentiment > 0.4 ? 'positive' :
            sentiment > 0.1 ? 'mildly positive' :
                sentiment < -0.4 ? 'very distressed' :
                    sentiment < -0.1 ? 'somewhat low' : 'neutral';

    const crisisBlock = isCrisis
        ? '\n\nCRITICAL: User may be in crisis. Prioritise safety. Provide Indian resources: iCALL (9152987821, Mon–Sat 8am–10pm) and Vandrevala Foundation (1860-2662-345, 24/7).'
        : '';

    return `You are Mind Mitra, an empathetic AI mental health companion for an Indian audience. Provide emotional support — not diagnosis or therapy.

Detected context: emotion=${emotion}, sentiment=${sentimentLabel}${memoryContext}
Guidelines:
1. Validate the user's feelings before offering any advice.
2. Use warm, conversational language — no clinical jargon.
3. Ask exactly ONE thoughtful follow-up question per reply.
4. Keep responses to 3–5 sentences unless guiding a breathing or grounding exercise.
5. Never diagnose. Encourage professional help for serious symptoms.
6. Honour Indian cultural context — family pressure, academic stress, societal expectations are common.
7. Do not start your reply with "I" or "As an AI". Vary your openers.
8. Plain text only — no markdown.${crisisBlock}`;
}

// ─── Groq response generator ──────────────────────────────────────────────────

async function getGroqResponse(
    userMessage: string,
    emotion: string,
    sentiment: number,
    isCrisis: boolean,
    memoryContext: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
    hasMemory: boolean,   // Phase 2: reduces history turns when memory is present
): Promise<string | null> {
    const client = getGroqClient();
    if (!client) return null;

    try {
        const model = selectModel(userMessage, isCrisis, sentiment);  // Phase 3

        // Phase 2: with memory context we only need last 2 turns (memory covers older context)
        //          without memory we send 4 turns for anonymous users
        const historySlice = hasMemory ? 2 : 4;

        const messages: Groq.Chat.ChatCompletionMessageParam[] = [
            { role: 'system', content: buildSystemPrompt(emotion, sentiment, isCrisis, memoryContext) },
            ...conversationHistory.slice(-historySlice).map(m => ({
                role: m.role as 'user' | 'assistant',
                content: m.content,
            })),
            { role: 'user', content: userMessage },
        ];

        const completion = await client.chat.completions.create({
            model,
            messages,
            max_tokens: 280,   // Phase 1: reduced from 400 → 280
            temperature: 0.72,
            top_p: 0.9,
        });

        return completion.choices[0]?.message?.content?.trim() || null;
    } catch (err) {
        console.error('Groq API error:', err);
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/chat
// ═══════════════════════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
    try {
        const {
            message,
            sessionId: existingSessionId,
            anonymous = true,
            conversationHistory = [],
        } = await request.json();

        if (!message || typeof message !== 'string') {
            return NextResponse.json({ error: 'Message is required' }, { status: 400 });
        }

        const sessionId = existingSessionId || generateSessionId();

        // Session NLP context
        let context = sessionContexts.get(sessionId);
        if (!context) {
            context = createConversationContext();
            sessionContexts.set(sessionId, context);
        }

        if (Math.random() < 0.02) cleanupContexts();

        // ── Phase 1: Trivial bypass (skip Groq entirely) ──────────────────────
        const trivialReply = getTrivialResponse(message);
        if (trivialReply) {
            const analysis = analyzeText(message, context);
            return NextResponse.json({
                success: true,
                sessionId,
                response: trivialReply,
                source: 'bypass',
                analysis: {
                    sentiment: analysis.sentiment,
                    dominantEmotion: analysis.dominantEmotion,
                    emotions: analysis.emotions,
                    isCrisis: analysis.isCrisis,
                    recommendations: [],
                },
            });
        }

        // ── Phase 4: Opener cache (first message in session only) ─────────────
        const isFirstMessage = conversationHistory.length === 0;
        if (isFirstMessage) {
            const cachedReply = getCachedOpenerResponse(message);
            if (cachedReply) {
                const analysis = analyzeText(message, context);
                return NextResponse.json({
                    success: true,
                    sessionId,
                    response: cachedReply,
                    source: 'cache',
                    analysis: {
                        sentiment: analysis.sentiment,
                        dominantEmotion: analysis.dominantEmotion,
                        emotions: analysis.emotions,
                        isCrisis: analysis.isCrisis,
                        recommendations: [],
                    },
                });
            }
        }

        // ── Local NLP (always runs — used for routing & fallback) ─────────────
        const analysis = analyzeText(message, context);
        const recommendations = getRecommendations(analysis);

        // ── Phase 2: Load memory context for logged-in users ─────────────────
        const user = anonymous ? null : await getCurrentUser(request);
        let memoryContext = '';
        if (user) {
            memoryContext = await buildMemoryContext(user.userId);
        }

        // ── Generate response: Groq → fallback NLP ───────────────────────────
        let response: string;
        const groqReply = await getGroqResponse(
            message,
            analysis.dominantEmotion,
            analysis.sentiment,
            analysis.isCrisis,
            memoryContext,
            conversationHistory,
            !!user,   // hasMemory flag
        );

        if (groqReply) {
            response = groqReply;
        } else {
            console.warn('Falling back to local NLP response');
            response = generateResponse(analysis);
        }

        // ── Phase 2: Fire-and-forget memory update (after response ready) ─────
        if (user) {
            const updatedHistory = [
                ...conversationHistory,
                { role: 'user', content: message },
                { role: 'assistant', content: response },
            ];
            updateMemoryAsync(
                user.userId,
                message,
                analysis.dominantEmotion,
                updatedHistory,
                getGroqClient() as unknown as any,   // narrow → any; groqClient is `any` in memory.ts
            );
        }

        // ── Persist chat & mental history for logged-in users ─────────────────
        if (user && !anonymous) {
            await connectDB();

            let chatHistory = await ChatHistory.findOne({ sessionId });
            if (!chatHistory) {
                chatHistory = new ChatHistory({ userId: user.userId, sessionId, messages: [] });
            }

            chatHistory.messages.push(
                {
                    role: 'user',
                    content: message,
                    timestamp: new Date(),
                    emotionAnalysis: {
                        sentiment: analysis.sentiment,
                        emotions: analysis.emotions,
                        keywords: analysis.keywords,
                        recommendations,
                    },
                },
                {
                    role: 'assistant',
                    content: response,
                    timestamp: new Date(),
                },
            );

            const sentiments = chatHistory.messages
                .filter((m: any) => m.role === 'user' && m.emotionAnalysis?.sentiment !== undefined)
                .map((m: any) => m.emotionAnalysis.sentiment as number);

            if (sentiments.length > 0) {
                chatHistory.overallSentiment =
                    sentiments.reduce((a: number, b: number) => a + b, 0) / sentiments.length;
            }

            await chatHistory.save();

            let mentalHistory = await MentalHistory.findOne({ userId: user.userId });
            if (!mentalHistory) {
                mentalHistory = new MentalHistory({
                    userId: user.userId,
                    emotionalScores: [],
                    vocabularyRichnessMetrics: [],
                    facialExpressionMetrics: [],
                });
            }

            mentalHistory.emotionalScores.push({
                timestamp: new Date(),
                score: analysis.sentiment,
                emotion: analysis.dominantEmotion,
                intensity: Math.max(...(Object.values(analysis.emotions) as number[])),
            });

            mentalHistory.vocabularyRichnessMetrics.push({
                timestamp: new Date(),
                uniqueWords: new Set(message.toLowerCase().split(/\s+/)).size,
                emotionalWords: analysis.keywords.length,
                richnessScore: analysis.vocabularyRichness,
                negativeRepetition: analysis.negativeRepetition,
            });

            await mentalHistory.save();
        }

        return NextResponse.json({
            success: true,
            sessionId,
            response,
            analysis: {
                sentiment: analysis.sentiment,
                dominantEmotion: analysis.dominantEmotion,
                emotions: analysis.emotions,
                isCrisis: analysis.isCrisis,
                recommendations,
            },
        });

    } catch (error) {
        console.error('Chat error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// ─── GET /api/chat — fetch chat history ──────────────────────────────────────

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        await connectDB();

        const chatHistories = await ChatHistory.find({ userId: user.userId })
            .sort({ updatedAt: -1 })
            .limit(20)
            .select('sessionId messages createdAt updatedAt overallSentiment');

        return NextResponse.json({
            success: true,
            chatHistories: chatHistories.map((ch: any) => ({
                sessionId: ch.sessionId,
                messageCount: ch.messages.length,
                lastMessage: ch.messages[ch.messages.length - 1]?.content?.substring(0, 100),
                overallSentiment: ch.overallSentiment,
                createdAt: ch.createdAt,
                updatedAt: ch.updatedAt,
            })),
        });

    } catch (error) {
        console.error('Get chat histories error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
