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
import connectDB from '@/lib/mongodb';
import ChatHistory from '@/models/ChatHistory';
import MentalHistory from '@/models/MentalHistory';
import { getCurrentUser } from '@/lib/auth';
import { buildMemoryContext, updateMemoryAsync } from '@/lib/memory';
import { getLocalModelClient } from '@/lib/local-model';
import {
    analyzeText,
    generateResponse,
    getRecommendations,
    ConversationContext,
    createConversationContext,
} from '@/lib/nlp';

// ─── Facial Expression Types & Helpers ──────────────────────────────────────────────────

interface FacialData {
    dominantEmotion: string;        // face-api.js label: happy, sad, angry, fearful, disgusted, surprised, neutral
    confidence: number;             // 0–1
    expressions: Record<string, number>;
    expressionVariability: number;  // 0–1
    neutralDominance: number;       // 0–1
    emotionalResponsiveness: number;
}

const FACE_TO_INTERNAL: Record<string, string> = {
    happy:     'joy',
    sad:       'sadness',
    angry:     'anger',
    fearful:   'fear',
    disgusted: 'anger',
    surprised: 'anxiety',
    neutral:   'neutral',
};

function buildFacialContext(facial: FacialData | null): string {
    if (!facial || facial.confidence < 0.4) return '';
    const pct = Math.round(facial.confidence * 100);
    const stability = facial.expressionVariability > 0.4 ? 'shifting rapidly' : 'stable';
    return `\nFacial context: webcam shows ${facial.dominantEmotion} (${pct}% confidence, expression ${stability}).`;
}

function detectEmotionMismatch(textEmotion: string, facial: FacialData | null): string {
    if (!facial || facial.confidence < 0.5) return '';
    const facialInternal = FACE_TO_INTERNAL[facial.dominantEmotion] ?? 'neutral';
    // Masked distress: smiling face but negative words
    if (facialInternal === 'joy' && ['sadness', 'anxiety', 'fear', 'guilt', 'exhaustion'].includes(textEmotion)) {
        return '\nIMPORTANT: User appears to be smiling but their words suggest inner distress. This may be emotional masking. Respond with extra warmth and gently invite deeper sharing.';
    }
    // Suppressed distress: distressed face but positive words
    if (!['neutral', 'joy'].includes(facialInternal) && ['joy', 'hope', 'gratitude'].includes(textEmotion)) {
        return "\nIMPORTANT: User's words sound positive but their face shows distress. Gently check in to make sure they are truly okay.";
    }
    return '';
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
    facialContext = '',
    mismatchNote = '',
): string {
    const sentimentLabel =
        sentiment > 0.4  ? 'positive' :
        sentiment > 0.1  ? 'mildly positive' :
        sentiment < -0.4 ? 'very distressed' :
        sentiment < -0.1 ? 'somewhat low' : 'neutral';

    const crisisBlock = isCrisis
        ? '\n\nCRITICAL: User may be in crisis. Prioritise safety. Provide Indian resources: iCALL (9152987821, Mon–Sat 8am–10pm) and Vandrevala Foundation (1860-2662-345, 24/7).'
        : '';

    return `You are Mind Mitra, a warm and empathetic AI mental health companion built for an Indian audience. Provide compassionate emotional support — never diagnosis or therapy.

Detected context: emotion=${emotion}, sentiment=${sentimentLabel}${facialContext}${memoryContext}${mismatchNote}

Guidelines:
1. Start by warmly validating the user\'s feelings — make them feel truly heard first.
2. Use gentle, conversational language. No clinical jargon, no bullet lists.
3. Ask exactly ONE thoughtful, open-ended follow-up question per reply.
4. Keep responses to 3–5 warm sentences unless guiding a breathing or grounding exercise.
5. Never diagnose. For serious symptoms, gently encourage professional support.
6. Honour Indian cultural context: family pressure, exam stress, career anxiety, societal expectations.
7. Never start with "I" or "As an AI". Use varied, warm openers like "That sounds really hard", "Thank you for sharing", "It makes sense that you feel this way".
8. Plain text only — no markdown, no asterisks, no lists.${crisisBlock}`;
}

// ─── Local model response generator ──────────────────────────────────────────

async function getLocalModelResponse(
    userMessage: string,
    emotion: string,
    sentiment: number,
    isCrisis: boolean,
    memoryContext: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>,
    hasMemory: boolean,
    facialContext?: string,
    mismatchNote?: string,
): Promise<string | null> {
    const client = getLocalModelClient();

    try {
        // With memory: last 4 turns (memory fills older context)
        // Without memory (anonymous): last 6 turns for more continuity
        const historySlice = hasMemory ? 4 : 6;

        const messages = [
            {
                role: 'system' as const,
                content: buildSystemPrompt(
                    emotion, sentiment, isCrisis, memoryContext,
                    facialContext ?? '', mismatchNote ?? '',
                ),
            },
            ...conversationHistory.slice(-historySlice).map(m => ({
                role: (m.role === 'user' ? 'user' : 'assistant') as const,
                content: m.content,
            })),
            { role: 'user' as const, content: userMessage },
        ];

        const completion = await client.createChatCompletion(messages, {
            temperature: 0.72,
            top_p: 0.92,
            num_predict: 320,
        });

        return completion.choices[0]?.message?.content?.trim() || null;
    } catch (err) {
        console.error('Local model error:', err);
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
            facialData = null,
        }: {
            message: string;
            sessionId?: string;
            anonymous?: boolean;
            conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
            facialData?: FacialData | null;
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

        const facialContext = buildFacialContext(facialData ?? null);
        const mismatchNote = detectEmotionMismatch(analysis.dominantEmotion, facialData ?? null);

        let fusedEmotion = analysis.dominantEmotion;
        if (facialData && facialData.confidence >= 0.4) {
            const facialEmotion = FACE_TO_INTERNAL[facialData.dominantEmotion] ?? 'neutral';
            const mismatch = facialEmotion !== analysis.dominantEmotion && facialEmotion !== 'neutral';
            fusedEmotion = mismatch ? analysis.dominantEmotion : facialEmotion;
        }

        // ── Generate response: Local Model → fallback NLP ───────────────────────
        let response: string;
        const modelReply = await getLocalModelResponse(
            message,
            fusedEmotion,
            analysis.sentiment,
            analysis.isCrisis,
            memoryContext,
            conversationHistory,
            !!user,   // hasMemory flag
            facialContext,
            mismatchNote,
        );

        if (modelReply) {
            response = modelReply;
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
                fusedEmotion,
                updatedHistory,
                getLocalModelClient(),   // now properly typed — no more `any`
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

            // ── Persist facial expression metrics (previously schema existed but was never written) ──
            if (facialData && facialData.confidence >= 0.4) {
                mentalHistory.facialExpressionMetrics.push({
                    timestamp: new Date(),
                    dominantEmotion: FACE_TO_INTERNAL[facialData.dominantEmotion] ?? 'neutral',
                    expressionVariability: facialData.expressionVariability,
                    neutralDominance: facialData.neutralDominance,
                    emotionalResponsiveness: facialData.emotionalResponsiveness,
                });
            }

            await mentalHistory.save();
        }

        return NextResponse.json({
            success: true,
            sessionId,
            response,
            analysis: {
                sentiment: analysis.sentiment,
                dominantEmotion: fusedEmotion,
                textEmotion: analysis.dominantEmotion,
                facialEmotion: facialData ? (FACE_TO_INTERNAL[facialData.dominantEmotion] ?? 'neutral') : null,
                emotionMismatch: mismatchNote.length > 0,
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
