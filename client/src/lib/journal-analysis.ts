

import connectDB from './mongodb';
import { analyzeText, createConversationContext } from './nlp';
import UserMemory from '@/models/UserMemory';
import JournalEntry from '@/models/JournalEntry';

type GroqClient = any;

interface JournalAnalysisResult {
    facts: string[];
    triggers: string[];
    coping: string[];
    tags: string[];
}

const EXTRACTION_SYSTEM = `You are a JSON-only extractor for a mental-health journaling app.
Given a journal entry, extract:
- facts      : personal statements about the user (e.g. "feels overwhelmed by college workload")
- triggers   : topics causing stress (e.g. "exams", "family", "rejection")
- coping     : coping strategies mentioned (e.g. "journaling", "walking")
- tags       : 2-4 short emotion/topic labels for display (e.g. "anxiety", "hopeful", "studies")

Rules:
• Return ONLY valid JSON — no markdown, no prose.
• Max 3 items per array. Empty array if nothing found.
• Each fact ≤ 80 chars. Each tag ≤ 20 chars (lowercase).
• Only include what is clearly stated; do NOT invent.

Format: { "facts": [], "triggers": [], "coping": [], "tags": [] }`;


export function analyzeJournalAsync(
    userId: string,
    entryId: string,
    content: string,
    mood: string,
    groqClient: GroqClient | null,
): void {

    (async () => {
        try {
            await connectDB();

            // ── 1. Local NLP (instant, free) ──────────────────────────────────
            const ctx = createConversationContext();
            const nlp = analyzeText(content, ctx);
            const sentiment = nlp.sentiment;
            const dominantEmotion = nlp.dominantEmotion;
            const nlpKeywords = nlp.keywords ?? [];

            // ── 2. Groq extraction (8B model, ~100 tokens) ────────────────────
            let extracted: JournalAnalysisResult = { facts: [], triggers: [], coping: [], tags: [] };

            if (groqClient) {
                try {
                    const resp = await groqClient.chat.completions.create({
                        model: 'llama-3.1-8b-instant',
                        messages: [
                            { role: 'system', content: EXTRACTION_SYSTEM },
                            { role: 'user', content: content.slice(0, 1500) }, // cap tokens
                        ],
                        max_tokens: 150,
                        temperature: 0.15,
                        response_format: { type: 'json_object' },
                    });

                    const raw = resp.choices[0]?.message?.content?.trim();
                    if (raw) {
                        try {
                            const parsed = JSON.parse(raw);
                            extracted = {
                                facts: Array.isArray(parsed.facts) ? parsed.facts.slice(0, 3) : [],
                                triggers: Array.isArray(parsed.triggers) ? parsed.triggers.slice(0, 3) : [],
                                coping: Array.isArray(parsed.coping) ? parsed.coping.slice(0, 3) : [],
                                tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 4) : [],
                            };
                        } catch { /* JSON parse error — keep empty defaults */ }
                    }
                } catch { /* Groq error — continue with NLP-only results */ }
            }

            // Fallback tags from NLP keywords if Groq returned nothing
            const finalTags = extracted.tags.length > 0
                ? extracted.tags
                : nlpKeywords.slice(0, 3);

            // Add mood as a tag if not already present
            if (mood && !finalTags.includes(mood)) {
                finalTags.push(mood);
            }

            // ── 3. Update UserMemory (reuse existing memory infrastructure) ───
            try {
                let memory = await UserMemory.findOne({ userId });
                if (!memory) {
                    memory = new UserMemory({ userId });
                }

                // Merge extracted facts
                for (const factText of extracted.facts) {
                    if (!factText || factText.length < 8) continue;
                    const existing = memory.facts.find(
                        (f: { text: string }) => f.text.toLowerCase() === factText.toLowerCase()
                    );
                    if (existing) {
                        existing.count += 1;
                        existing.lastSeen = new Date();
                    } else {
                        memory.facts.push({
                            text: factText.slice(0, 100),
                            count: 1,
                            category: 'personal',
                            lastSeen: new Date(),
                        });
                    }
                }
                // Trim facts
                if (memory.facts.length > 10) {
                    memory.facts = memory.facts
                        .sort((a: { count: number; lastSeen: Date }, b: { count: number; lastSeen: Date }) =>
                            b.count - a.count || b.lastSeen.getTime() - a.lastSeen.getTime()
                        )
                        .slice(0, 10);
                }

                // Merge triggers
                for (const t of extracted.triggers) {
                    if (t && !memory.emotionalProfile.triggers.includes(t)) {
                        memory.emotionalProfile.triggers.push(t);
                    }
                }
                memory.emotionalProfile.triggers = memory.emotionalProfile.triggers.slice(0, 8);

                // Merge coping preferences
                for (const c of extracted.coping) {
                    if (c && !memory.emotionalProfile.copingPreferences.includes(c)) {
                        memory.emotionalProfile.copingPreferences.push(c);
                    }
                }
                memory.emotionalProfile.copingPreferences =
                    memory.emotionalProfile.copingPreferences.slice(0, 5);

                // Update dominant emotions
                if (dominantEmotion && dominantEmotion !== 'neutral') {
                    if (!memory.emotionalProfile.dominantEmotions.includes(dominantEmotion)) {
                        memory.emotionalProfile.dominantEmotions.push(dominantEmotion);
                    }
                    memory.emotionalProfile.dominantEmotions =
                        memory.emotionalProfile.dominantEmotions.slice(-3);
                }

                memory.lastActive = new Date();
                await memory.save();
            } catch { /* Memory update failed — not critical */ }

            // ── 4. Patch the JournalEntry with scan results ───────────────────
            await JournalEntry.findByIdAndUpdate(entryId, {
                aiScanned: true,
                sentiment,
                dominantEmotion,
                tags: finalTags,
            });

        } catch {
            // Top-level catch: analysis errors must never surface to the user
        }
    })();
}
