/**
 * lib/memory.ts
 *
 * Smart memory layer for Mind Mitra chat.
 * - buildMemoryContext : reads DB → compact ~150-token string injected into system prompt
 * - updateMemoryAsync  : fire-and-forget background update (never blocks response)
 *
 * Zero extra Groq calls for fact extraction (pure rule-based NLP).
 * One cheap 8B-model call every 10 messages for session summarisation.
 */

import connectDB from './mongodb';
import UserMemory, { IMemoryFact } from '@/models/UserMemory';

// ─── Tuning constants ────────────────────────────────────────────────────────
const MAX_FACTS = 10;  // evict oldest/least-mentioned beyond this
const MAX_SUMMARIES = 5;   // keep last 5 session summaries
const SUMMARY_THRESHOLD = 10;  // generate a summary every N messages

// ─── Rule-based fact-extraction patterns (no API cost) ───────────────────────

interface FactPattern {
    regex: RegExp;
    category: IMemoryFact['category'];
}

const SELF_PATTERNS: FactPattern[] = [
    { regex: /i (?:always|often|usually|keep|tend to) (?:feel|get|become|struggle with) (.{8,60})/i, category: 'personal' },
    { regex: /i (?:have been|am) (?:dealing with|going through|struggling with) (.{8,60})/i, category: 'personal' },
    { regex: /my (?:dad|mom|mother|father|parents?|family|sibling|friend|partner|boss|teacher) (.{8,60})/i, category: 'context' },
    { regex: /every time (.{8,50})/i, category: 'trigger' },
    { regex: /whenever (.{8,50})/i, category: 'trigger' },
];

const TRIGGER_STEMS = [
    'exam', 'studi', 'deadline', 'assignment', 'family', 'parents',
    'sleep', 'work', 'relationship', 'money', 'college', 'job',
    'boss', 'heartbreak', 'loneli', 'pressure', 'anxiet', 'panic',
    'overwhelm', 'rejection', 'failure', 'career', 'future',
];

// Normalize a stem back to a readable word
const STEM_TO_WORD: Record<string, string> = {
    studi: 'studies', anxiet: 'anxiety', loneli: 'loneliness',
};
function stemToWord(stem: string): string {
    return STEM_TO_WORD[stem] ?? stem;
}

const COPING_SIGNALS: { regex: RegExp; preference: string }[] = [
    { regex: /(?:that helped|that worked|feel (?:a bit )?better now)/i, preference: 'positive reinforcement' },
    { regex: /breath(?:ing)? (?:helped|works?|calms?|exercise)/i, preference: 'breathing exercises' },
    { regex: /(?:i(?:'ll| will) try|going to try) (?:journal|writ)/i, preference: 'journaling' },
    { regex: /(?:meditation|mindfulness) (?:helps?|works?|calms?)/i, preference: 'meditation' },
    { regex: /(?:walk(?:ing)?|exercise|run(?:ning)?) (?:helps?|makes? me feel)/i, preference: 'physical activity' },
    { regex: /talking (?:about it )?(?:helps?|made me feel)/i, preference: 'talking it out' },
    { regex: /grounding (?:helped|works?)/i, preference: 'grounding techniques' },
];

// ─── Build compact memory context (injected into system prompt) ───────────────

export async function buildMemoryContext(userId: string): Promise<string> {
    try {
        await connectDB();
        const memory = await UserMemory.findOne({ userId }).lean();
        if (!memory) return '';

        const hasFacts = memory.facts.length > 0;
        const hasTriggers = memory.emotionalProfile.triggers.length > 0;
        const hasCoping = memory.emotionalProfile.copingPreferences.length > 0;
        const hasSummary = memory.sessionSummaries.length > 0;

        if (!hasFacts && !hasTriggers && !hasCoping && !hasSummary) return '';

        const lines: string[] = ['\n--- USER MEMORY ---'];

        if (hasFacts) {
            lines.push('Known about this user:');
            memory.facts
                .sort((a, b) => b.count - a.count)   // most-mentioned first
                .slice(0, 6)
                .forEach(f => lines.push(`• ${f.text}`));
        }

        if (hasTriggers) {
            lines.push(`Common stressors: ${memory.emotionalProfile.triggers.slice(0, 5).join(', ')}`);
        }

        if (hasCoping) {
            lines.push(`What helps them: ${memory.emotionalProfile.copingPreferences.slice(0, 3).join(', ')}`);
        }

        if (hasSummary) {
            lines.push('Recent session history:');
            memory.sessionSummaries.slice(-3).forEach(s => {
                const dateStr = new Date(s.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                lines.push(`• [${dateStr}] ${s.summary}`);
            });
        }

        lines.push('-------------------');
        return lines.join('\n') + '\n';
    } catch {
        return '';   // fail silently — memory must never block a chat response
    }
}

// ─── Fire-and-forget background memory update ─────────────────────────────────

export function updateMemoryAsync(
    userId: string,
    message: string,
    dominantEmotion: string,
    conversationHistory: Array<{ role: string; content: string }>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    groqClient: any,                // intentionally `any` — avoids tight coupling to groq-sdk types
): void {
    // Intentionally NOT awaited — runs entirely in the background
    (async () => {
        try {
            await connectDB();

            let memory = await UserMemory.findOne({ userId });
            if (!memory) {
                memory = new UserMemory({ userId });
            }

            // ── 1. Extract facts, triggers, coping signals ────────────────────
            const lowerMsg = message.toLowerCase();

            // Self-pattern facts
            for (const { regex, category } of SELF_PATTERNS) {
                const match = message.match(regex);
                if (match) {
                    const text = match[0].slice(0, 100).trim();
                    const existing = memory.facts.find(
                        f => f.text.toLowerCase() === text.toLowerCase()
                    );
                    if (existing) {
                        existing.count += 1;
                        existing.lastSeen = new Date();
                    } else {
                        memory.facts.push({ text, count: 1, category, lastSeen: new Date() });
                    }
                }
            }

            // Trim to max facts (keep most-mentioned and most-recent)
            if (memory.facts.length > MAX_FACTS) {
                memory.facts = memory.facts
                    .sort((a, b) => b.count - a.count || b.lastSeen.getTime() - a.lastSeen.getTime())
                    .slice(0, MAX_FACTS);
            }

            // Triggers from keyword stems
            const newTriggers: string[] = [];
            for (const stem of TRIGGER_STEMS) {
                if (lowerMsg.includes(stem)) {
                    const readable = stemToWord(stem);
                    if (!memory.emotionalProfile.triggers.includes(readable)) {
                        newTriggers.push(readable);
                    }
                }
            }
            memory.emotionalProfile.triggers = [
                ...memory.emotionalProfile.triggers,
                ...newTriggers,
            ].slice(0, 8);

            // Coping preferences
            for (const { regex, preference } of COPING_SIGNALS) {
                if (regex.test(message) && !memory.emotionalProfile.copingPreferences.includes(preference)) {
                    memory.emotionalProfile.copingPreferences.push(preference);
                }
            }
            memory.emotionalProfile.copingPreferences = memory.emotionalProfile.copingPreferences.slice(0, 5);

            // Rolling dominant emotions (last 3 non-neutral)
            if (dominantEmotion && dominantEmotion !== 'neutral') {
                const emo = memory.emotionalProfile.dominantEmotions;
                if (!emo.includes(dominantEmotion)) emo.push(dominantEmotion);
                memory.emotionalProfile.dominantEmotions = emo.slice(-3);
            }

            // ── 2. Increment counters ─────────────────────────────────────────
            memory.totalMessages += 1;
            memory.pendingMessages += 1;
            memory.lastActive = new Date();

            // ── 3. Generate session summary and extract facts every SUMMARY_THRESHOLD messages ──
            if (
                memory.pendingMessages >= SUMMARY_THRESHOLD &&
                groqClient !== null &&
                conversationHistory.length >= 4
            ) {
                try {
                    const excerpt = conversationHistory
                        .slice(-SUMMARY_THRESHOLD)
                        .map(m => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content.slice(0, 200)}`)
                        .join('\n');

                    // Extract BOTH summary and long-term facts in one single pass using JSON mode
                    const resp = await groqClient.chat.completions.create({
                        model: 'llama-3.1-8b-instant',
                        messages: [
                            {
                                role: 'system',
                                content: `Analyze this therapy conversation excerpt. Go deep to find long-term context that a therapist should remember. Extract:
1. "summary": ONE sentence summary (≤ 25 words) of emotional state, concern, progress. No filler.
2. "facts": array of string facts (max 15 words each). Focus heavily on ongoing worries, recurring themes, long-term conditions (e.g. "struggles with sleep due to exams", "worried about upcoming project").
Return ONLY valid JSON with keys: "summary" and "facts".`,
                            },
                            { role: 'user', content: excerpt },
                        ],
                        response_format: { type: 'json_object' },
                        max_tokens: 250,
                        temperature: 0.1,
                    });

                    const jsonStr = resp.choices[0]?.message?.content?.trim();
                    if (jsonStr) {
                        const parsed = JSON.parse(jsonStr);

                        // 1. Process Summary
                        if (parsed.summary) {
                            memory.sessionSummaries.push({
                                date: new Date(),
                                summary: parsed.summary,
                                dominantEmotion,
                                keyTopics: newTriggers,
                                messageCount: memory.pendingMessages,
                            });
                            // Keep only most recent MAX_SUMMARIES
                            if (memory.sessionSummaries.length > MAX_SUMMARIES) {
                                memory.sessionSummaries = memory.sessionSummaries.slice(-MAX_SUMMARIES);
                            }
                        }

                        // 2. Process Facts
                        if (Array.isArray(parsed.facts)) {
                            parsed.facts.forEach((factText: string) => {
                                const cleanFact = factText.trim();
                                if (cleanFact.length > 5 && cleanFact.length < 150) {
                                    const existing = memory.facts.find(
                                        f => f.text.toLowerCase() === cleanFact.toLowerCase()
                                    );
                                    if (existing) {
                                        existing.count += 1;
                                        existing.lastSeen = new Date();
                                    } else {
                                        memory.facts.push({
                                            text: cleanFact,
                                            count: 1,
                                            category: 'context',
                                            lastSeen: new Date(),
                                        });
                                    }
                                }
                            });
                            // Re-trim facts just in case
                            if (memory.facts.length > MAX_FACTS) {
                                memory.facts = memory.facts
                                    .sort((a, b) => b.count - a.count || b.lastSeen.getTime() - a.lastSeen.getTime())
                                    .slice(0, MAX_FACTS);
                            }
                        }

                        memory.pendingMessages = 0;   // reset countdown
                    }
                } catch {
                    // Summary generation or JSON parse failed silently — not critical
                }
            }

            await memory.save();
        } catch {
            // Memory update errors must never surface to the user
        }
    })();
}
