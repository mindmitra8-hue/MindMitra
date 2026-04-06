/**
 * /api/report
 *
 * POST — Accepts the full conversation history and returns a comprehensive
 *        mental-health report including depression, anxiety, stress, burnout,
 *        loneliness scores, a conversation summary, identified risk flags,
 *        personalised remedies and actionable next steps.
 *
 * The analysis is done in two passes:
 *  1. Local NLP (analyzeText from @/lib/nlp) — runs on every user turn.
 *  2. LLM synthesis — the local model (or fallback) produces a structured JSON
 *     report from the aggregated NLP data + the raw conversation.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getLocalModelClient } from '@/lib/local-model';
import { analyzeText, createConversationContext } from '@/lib/nlp';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConversationMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface EmotionScores {
    depression: number;   // 0-100
    anxiety: number;      // 0-100
    stress: number;       // 0-100
    burnout: number;      // 0-100
    loneliness: number;   // 0-100
    positivity: number;   // 0-100
    resilience: number;   // 0-100
}

interface MentalHealthReport {
    sessionDate: string;
    sessionDuration: string;
    messageCount: number;
    emotionScores: EmotionScores;
    overallWellbeingScore: number;   // 0-100 (higher = better)
    riskLevel: 'low' | 'moderate' | 'high' | 'crisis';
    dominantEmotions: string[];
    conversationSummary: string;
    keyThemes: string[];
    emotionalJourney: string;
    strengthsObserved: string[];
    riskFlags: string[];
    remedies: {
        immediate: string[];
        shortTerm: string[];
        longTerm: string[];
    };
    professionalSupportAdvice: string;
    selfCareActivities: string[];
    affirmations: string[];
    nextSteps: string[];
    disclaimer: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function computeBaseScores(messages: ConversationMessage[]): {
    avgSentiment: number;
    emotionTotals: Record<string, number>;
    isCrisis: boolean;
    keywords: string[];
} {
    const context = createConversationContext();
    const userMessages = messages.filter(m => m.role === 'user');

    let sentimentSum = 0;
    const emotionTotals: Record<string, number> = {};
    let isCrisis = false;
    const allKeywords: string[] = [];

    for (const msg of userMessages) {
        const analysis = analyzeText(msg.content, context);
        sentimentSum += analysis.sentiment;
        if (analysis.isCrisis) isCrisis = true;

        for (const [emotion, score] of Object.entries(analysis.emotions)) {
            emotionTotals[emotion] = (emotionTotals[emotion] ?? 0) + (score as number);
        }
        allKeywords.push(...analysis.keywords);
    }

    return {
        avgSentiment: userMessages.length ? sentimentSum / userMessages.length : 0,
        emotionTotals,
        isCrisis,
        keywords: [...new Set(allKeywords)],
    };
}

/**
 * Maps raw NLP scores → the report emotion scores (0-100).
 * Sentiment is in [-1, 1]. Emotion values are frequency counts.
 */
function deriveEmotionScores(
    avgSentiment: number,
    emotionTotals: Record<string, number>,
    totalUserMessages: number,
): EmotionScores {
    const n = Math.max(totalUserMessages, 1);

    const get = (key: string) => Math.min(100, Math.round(((emotionTotals[key] ?? 0) / n) * 100));

    // Sadness + guilt → depression proxy
    const depression = Math.min(100, Math.round(
        ((emotionTotals['sadness'] ?? 0) * 1.2 + (emotionTotals['guilt'] ?? 0) * 0.8) / n * 100
    ));

    // Anxiety + fear → anxiety proxy
    const anxiety = Math.min(100, Math.round(
        ((emotionTotals['anxiety'] ?? 0) * 1.3 + (emotionTotals['fear'] ?? 0) * 0.7) / n * 100
    ));

    // High negative sentiment + exhaustion → stress proxy
    const stress = Math.min(100, Math.round(
        (Math.max(0, -avgSentiment) * 50) + get('exhaustion') * 0.5
    ));

    // Burnout: exhaustion + hopelessness
    const burnout = Math.min(100, Math.round(
        (get('exhaustion') * 0.6 + (emotionTotals['hopelessness'] ?? 0) / n * 40)
    ));

    // Loneliness keyword proxy
    const loneliness = get('loneliness');

    // Joy + gratitude → positivity
    const positivity = Math.min(100, Math.round(
        ((emotionTotals['joy'] ?? 0) * 1.2 + (emotionTotals['gratitude'] ?? 0)) / n * 100
    ));

    // Resilience: positive sentiment + hope
    const resilience = Math.min(100, Math.round(
        Math.max(0, avgSentiment) * 50 + get('hope') * 0.5
    ));

    return { depression, anxiety, stress, burnout, loneliness, positivity, resilience };
}

function computeWellbeing(scores: EmotionScores): number {
    const negativeAvg = (scores.depression + scores.anxiety + scores.stress + scores.burnout + scores.loneliness) / 5;
    const positiveAvg = (scores.positivity + scores.resilience) / 2;
    return Math.max(0, Math.min(100, Math.round(50 + positiveAvg * 0.3 - negativeAvg * 0.5)));
}

function computeRiskLevel(scores: EmotionScores, isCrisis: boolean): 'low' | 'moderate' | 'high' | 'crisis' {
    if (isCrisis) return 'crisis';
    const avg = (scores.depression + scores.anxiety + scores.stress) / 3;
    if (avg >= 70) return 'high';
    if (avg >= 40) return 'moderate';
    return 'low';
}

// ─── LLM Report Synthesizer ───────────────────────────────────────────────────

const REPORT_PROMPT = (
    conversation: string,
    scores: EmotionScores,
    keywords: string[],
    riskLevel: string,
) => `You are MindMitra's clinical analytics engine. Analyse the following therapy session and return a JSON object (only JSON, no extra text) with exactly these keys:

{
  "conversationSummary": "<3-5 sentence empathetic summary of the session>",
  "keyThemes": ["<theme1>", "<theme2>", ...],
  "emotionalJourney": "<1-2 sentence arc of how the user's emotional state shifted through the session>",
  "strengthsObserved": ["<strength1>", "<strength2>", ...],
  "riskFlags": ["<flag1>", ...],
  "remedies": {
    "immediate": ["<action1>", ...],
    "shortTerm": ["<action1>", ...],
    "longTerm": ["<action1>", ...]
  },
  "professionalSupportAdvice": "<When and why should this person consider professional help>",
  "selfCareActivities": ["<activity1>", ...],
  "affirmations": ["<affirmation1>", "<affirmation2>", "<affirmation3>"],
  "nextSteps": ["<concrete next step1>", ...]
}

Context:
- Depression score: ${scores.depression}/100
- Anxiety score: ${scores.anxiety}/100
- Stress score: ${scores.stress}/100
- Burnout score: ${scores.burnout}/100
- Loneliness score: ${scores.loneliness}/100
- Positivity score: ${scores.positivity}/100
- Resilience score: ${scores.resilience}/100
- Risk level: ${riskLevel}
- Key emotional keywords: ${keywords.slice(0, 20).join(', ')}

Conversation:
${conversation}

IMPORTANT:
- Remedies and self-care must be culturally relevant (Indian context: family dynamics, career/exam pressure, societal expectations).
- Risk flags should only be included if genuinely present in the text.
- Affirmations must be warm, personal and not generic.
- Response must be valid JSON only — no markdown, no extra text.`;

async function synthesizeReport(
    messages: ConversationMessage[],
    scores: EmotionScores,
    keywords: string[],
    riskLevel: string,
): Promise<Partial<MentalHealthReport>> {
    const conversation = messages
        .map(m => `${m.role === 'user' ? 'User' : 'MindMitra'}: ${m.content}`)
        .join('\n');

    const prompt = REPORT_PROMPT(conversation, scores, keywords, riskLevel);

    try {
        const client = getLocalModelClient();
        const completion = await client.createChatCompletion(
            [
                { role: 'system', content: 'You are a clinical text analyser. Output only valid JSON.' },
                { role: 'user', content: prompt },
            ],
            { temperature: 0.3, top_p: 0.9, num_predict: 1200 },
        );

        const raw = completion.choices[0]?.message?.content?.trim() ?? '';
        // Extract JSON — handle model wrapping it in markdown code fences
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
    } catch (err) {
        console.error('Report LLM error:', err);
    }

    // Fallback static report if model fails
    return {
        conversationSummary: 'The user shared their feelings and received empathetic support during this session.',
        keyThemes: ['Emotional Expression', 'Mental Wellness'],
        emotionalJourney: 'The user opened up and engaged thoughtfully with the support offered.',
        strengthsObserved: ['Willingness to seek help', 'Self-awareness'],
        riskFlags: riskLevel === 'crisis' ? ['Crisis language detected — immediate support recommended'] : [],
        remedies: {
            immediate: ['Take 5 slow, deep breaths right now', 'Drink a glass of water and rest for 10 minutes'],
            shortTerm: ['Journal your feelings daily', 'Connect with a trusted friend or family member this week'],
            longTerm: ['Consider speaking with a licensed counsellor', 'Build a consistent sleep routine'],
        },
        professionalSupportAdvice: 'Based on this session, speaking with a mental health professional could be very beneficial.',
        selfCareActivities: ['Morning walk or light yoga', 'Listening to calming music', 'Spending time in nature'],
        affirmations: [
            'You are not alone — help is always available.',
            'Your feelings are valid and worth listening to.',
            'Small steps forward are still steps forward.',
        ],
        nextSteps: ['Book a follow-up session within 3 days', 'Share one small win with someone you trust today'],
    };
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/report
// ═══════════════════════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
    try {
        const {
            messages,
            sessionStartTime,
        }: {
            messages: ConversationMessage[];
            sessionStartTime?: string;
        } = await request.json();

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
        }

        const userMessages = messages.filter(m => m.role === 'user');

        // ── Step 1: Local NLP pass ────────────────────────────────────────────
        const { avgSentiment, emotionTotals, isCrisis, keywords } = computeBaseScores(messages);

        // ── Step 2: Derive structured scores ─────────────────────────────────
        const emotionScores = deriveEmotionScores(avgSentiment, emotionTotals, userMessages.length);
        const overallWellbeingScore = computeWellbeing(emotionScores);
        const riskLevel = computeRiskLevel(emotionScores, isCrisis);

        // ── Step 3: Dominant emotions ─────────────────────────────────────────
        const dominantEmotions = Object.entries(emotionTotals)
            .sort(([, a], [, b]) => (b as number) - (a as number))
            .slice(0, 4)
            .map(([e]) => e.charAt(0).toUpperCase() + e.slice(1));

        // ── Step 4: LLM synthesis ─────────────────────────────────────────────
        const llmInsights = await synthesizeReport(messages, emotionScores, keywords, riskLevel);

        // ── Step 5: Session metadata ──────────────────────────────────────────
        const sessionDate = new Date().toLocaleDateString('en-IN', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
        });

        let sessionDuration = 'Unknown';
        if (sessionStartTime) {
            const diffMs = Date.now() - new Date(sessionStartTime).getTime();
            const diffMins = Math.round(diffMs / 60000);
            sessionDuration = diffMins < 1 ? 'Less than a minute' : `${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
        }

        const report: MentalHealthReport = {
            sessionDate,
            sessionDuration,
            messageCount: userMessages.length,
            emotionScores,
            overallWellbeingScore,
            riskLevel,
            dominantEmotions,
            conversationSummary: llmInsights.conversationSummary ?? '',
            keyThemes: llmInsights.keyThemes ?? [],
            emotionalJourney: llmInsights.emotionalJourney ?? '',
            strengthsObserved: llmInsights.strengthsObserved ?? [],
            riskFlags: llmInsights.riskFlags ?? [],
            remedies: llmInsights.remedies ?? { immediate: [], shortTerm: [], longTerm: [] },
            professionalSupportAdvice: llmInsights.professionalSupportAdvice ?? '',
            selfCareActivities: llmInsights.selfCareActivities ?? [],
            affirmations: llmInsights.affirmations ?? [],
            nextSteps: llmInsights.nextSteps ?? [],
            disclaimer:
                'This report is generated by an AI companion and is NOT a clinical assessment. It does not constitute medical advice or diagnosis. If you are in crisis, please call iCALL at 9152987821 (Mon–Sat 8am–10pm) or Vandrevala Foundation at 1860-2662-345 (24/7).',
        };

        return NextResponse.json({ success: true, report });

    } catch (error) {
        console.error('Report generation error:', error);
        return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
    }
}
