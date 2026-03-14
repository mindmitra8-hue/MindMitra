'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

// ── Web Speech API types ──────────────────────────────────────────────────────
interface SpeechRecognitionEvent extends Event {
    readonly resultIndex: number;
    readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognitionResultList {
    readonly length: number;
    [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionResult {
    readonly isFinal: boolean;
    [index: number]: { readonly transcript: string };
}
interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: ((e: SpeechRecognitionEvent) => void) | null;
    onerror: ((e: Event) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
}
declare global {
    interface Window {
        SpeechRecognition: { new(): SpeechRecognition };
        webkitSpeechRecognition: { new(): SpeechRecognition };
    }
}

type CallState = 'idle' | 'listening' | 'thinking' | 'speaking';

function cleanForSpeech(text: string): string {
    return text
        .replace(/[\u{1F600}-\u{1FAFF}]/gu, '')
        .replace(/\*\*/g, '')
        .replace(/[#*_~`]/g, '')
        .replace(/\n+/g, ' ')
        .trim();
}

export default function VoiceExpressPage() {
    const router = useRouter();

    const [callState, setCallState] = useState<CallState>('idle');
    const [statusMsg, setStatus] = useState('Tap the mic to start');
    const [isSupported, setSupported] = useState(true);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [voiceIdx, setVoiceIdx] = useState(0);

    // Refs so callbacks never go stale
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const stoppedRef = useRef(false);
    const callStateRef = useRef<CallState>('idle');
    const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const historyRef = useRef<{ role: string; content: string }[]>([]);
    const voiceIdxRef = useRef(0);
    const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

    useEffect(() => { callStateRef.current = callState; }, [callState]);
    useEffect(() => { voiceIdxRef.current = voiceIdx; }, [voiceIdx]);
    useEffect(() => { voicesRef.current = voices; }, [voices]);

    // Auth
    useEffect(() => {
        fetch('/api/auth/me').then(r => { if (!r.ok) router.push('/auth'); });
    }, [router]);

    // Load & rank browser TTS voices
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { setSupported(false); return; }

        // ── Speech recognition ────────────────────────────────────────────────
        const rec = new SR();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-IN';

        let fullTranscript = '';

        rec.onresult = (event: SpeechRecognitionEvent) => {
            let interim = '';
            fullTranscript = '';
            for (let i = 0; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    fullTranscript += event.results[i][0].transcript;
                } else {
                    interim += event.results[i][0].transcript;
                }
            }
            const live = (fullTranscript || interim).trim();
            if (live) setStatus(live);

            // Send after 1.5s silence
            if (silenceTimer.current) clearTimeout(silenceTimer.current);
            silenceTimer.current = setTimeout(() => {
                const text = (fullTranscript + ' ' + interim).trim();
                if (text.length > 1) {
                    stopListening();
                    processUserSpeech(text);
                }
            }, 1500);
        };

        rec.onerror = (e) => {
            const err = (e as unknown as { error: string }).error;
            if (err !== 'no-speech') setState('idle', 'Tap the mic to start');
        };

        rec.onend = () => {
            if (callStateRef.current === 'listening') {
                try { rec.start(); } catch { /* already running */ }
            }
        };

        recognitionRef.current = rec;

        // ── Voice loading ─────────────────────────────────────────────────────
        function loadVoices() {
            const all = window.speechSynthesis.getVoices();
            if (!all.length) return;

            const ranked = [...all].sort((a, b) => {
                const score = (v: SpeechSynthesisVoice) => {
                    let s = 0;
                    const n = v.name.toLowerCase();
                    if (v.lang === 'en-IN') s += 200; // Indian first
                    if (v.lang.startsWith('en')) s += 100;
                    if (!v.localService) s += 50;
                    if (n.includes('google') && v.lang.startsWith('en')) s += 40;
                    if (n.includes('natural') || n.includes('neural')) s += 35;
                    if (n.includes('heera') || n.includes('prabhat')) s += 30;
                    if (n.includes('aria') || n.includes('jenny')) s += 25;
                    if (n.includes('samantha') || n.includes('karen')) s += 20;
                    if (n.includes('espeak') || n.includes('mbrola')) s -= 80;
                    return s;
                };
                return score(b) - score(a);
            });

            setVoices(ranked);
            voicesRef.current = ranked;
            setVoiceIdx(0);
            voiceIdxRef.current = 0;
        }

        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }
        setTimeout(loadVoices, 150);

        return () => { try { rec.stop(); } catch { /* ignore */ } };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── State helper ──────────────────────────────────────────────────────────
    function setState(s: CallState, msg?: string) {
        setCallState(s);
        callStateRef.current = s;
        if (msg !== undefined) setStatus(msg);
    }

    // ── TTS: speak one chunk and await completion ──────────────────────────────
    function speakChunk(text: string): Promise<void> {
        return new Promise(resolve => {
            if (stoppedRef.current) { resolve(); return; }
            const clean = cleanForSpeech(text);
            if (!clean) { resolve(); return; }

            // Cancel any running utterance before starting a new one
            window.speechSynthesis.cancel();

            const utt = new SpeechSynthesisUtterance(clean);
            const vList = voicesRef.current;
            if (vList[voiceIdxRef.current]) utt.voice = vList[voiceIdxRef.current];
            utt.rate = 1.0;
            utt.pitch = 1.0;
            utt.onend = () => resolve();
            utt.onerror = () => resolve();
            window.speechSynthesis.speak(utt);
        });
    }

    // ── Listen controls ───────────────────────────────────────────────────────
    function startListening() {
        if (!recognitionRef.current) return;
        stoppedRef.current = false;
        window.speechSynthesis.cancel();
        setState('listening', 'Listening…');
        try { recognitionRef.current.start(); } catch { /* already running */ }
    }

    function stopListening() {
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    }

    const handleStop = useCallback(() => {
        stoppedRef.current = true;
        window.speechSynthesis.cancel();
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        try { recognitionRef.current?.stop(); } catch { /* ignore */ }
        setState('idle', 'Tap the mic to start');
    }, []);

    function handleMicClick() {
        const s = callStateRef.current;
        if (s === 'speaking' || s === 'thinking') return;
        if (s === 'listening') {
            const cur = statusMsg;
            stopListening();
            if (cur && cur !== 'Listening…') processUserSpeech(cur);
            else setState('idle', 'Tap the mic to start');
        } else {
            startListening();
        }
    }

    // ── Core: send speech → AI → speak response ───────────────────────────────
    async function processUserSpeech(userText: string) {
        if (stoppedRef.current) return;
        setState('thinking', '…');

        historyRef.current.push({ role: 'user', content: userText });

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userText,
                    anonymous: false,
                    conversationHistory: historyRef.current.slice(-6),
                }),
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const reply: string = data.response || "I'm here with you. Tell me more.";
            historyRef.current.push({ role: 'assistant', content: reply });

            if (stoppedRef.current) return;
            setState('speaking', 'Speaking…');

            // Speak sentence by sentence so it starts sooner
            const sentences = reply.match(/[^.!?]+[.!?]+/g) ?? [reply];
            for (const s of sentences) {
                if (stoppedRef.current) break;
                await speakChunk(s.trim());
            }
            const tail = reply.slice(sentences.join('').length).trim();
            if (tail && !stoppedRef.current) await speakChunk(tail);

        } catch {
            if (!stoppedRef.current) await speakChunk("I had a hiccup. Could you say that again?");
        }

        if (!stoppedRef.current) startListening();
        else setState('idle', 'Tap the mic to start');
    }

    // ── Derived ───────────────────────────────────────────────────────────────
    const isListening = callState === 'listening';
    const isSpeaking = callState === 'speaking' || callState === 'thinking';
    const isActive = isListening || isSpeaking;

    if (!isSupported) {
        return (
            <main className={styles.main}>
                <div className={styles.unsupportedBox}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                    </svg>
                    <h2>Voice Not Supported</h2>
                    <p>Please use Chrome or Edge for voice support.</p>
                    <button className="btn-primary" onClick={() => router.push('/express/chat')}>
                        Try Text Chat Instead
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main
            className={`${styles.main}
                ${isListening ? styles.stateListening : ''}
                ${isSpeaking ? styles.stateSpeaking : ''}`}
        >
            <div className={styles.bgGlow} />

            {/* Status */}
            <p className={styles.status}>{statusMsg}</p>

            {/* Mic orb */}
            <div className={styles.micArea}>
                {[0, 1, 2].map(i => (
                    <div
                        key={i}
                        className={`${styles.ripple}
                            ${isActive ? styles.rippleActive : ''}
                            ${isSpeaking ? styles.rippleSpeaking : ''}`}
                        style={{ animationDelay: `${i * 0.5}s` }}
                    />
                ))}

                <button
                    className={`${styles.micBtn}
                        ${isListening ? styles.micListening : ''}
                        ${isSpeaking ? styles.micSpeaking : ''}`}
                    onClick={handleMicClick}
                    aria-label={isListening ? 'Stop listening' : 'Start talking'}
                >
                    {/* Mic icon — hidden when speaking */}
                    <svg
                        className={`${styles.micIcon} ${isSpeaking ? styles.hidden : ''}`}
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                    >
                        <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                        <path d="M19 10v2a7 7 0 01-14 0v-2" />
                        <line x1="12" y1="19" x2="12" y2="23" />
                        <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>

                    {/* Wave bars — when AI speaks */}
                    <div className={`${styles.waveVisualizer} ${isSpeaking ? styles.waveVisible : ''}`}>
                        {[...Array(7)].map((_, i) => (
                            <div
                                key={i}
                                className={styles.wavebar}
                                style={{ animationDelay: `${i * 0.1}s` }}
                            />
                        ))}
                    </div>
                </button>

                {/* Stop */}
                {isActive && (
                    <button className={styles.stopBtn} onClick={handleStop}>
                        <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
                            <rect x="4" y="4" width="16" height="16" rx="2" />
                        </svg>
                        Stop
                    </button>
                )}
            </div>

            {/* Branding */}
            <div className={styles.bottom}>
                <div className={styles.brandName}>Mind Mitra</div>
                <p className={`${styles.hint} ${isActive ? styles.hintHidden : ''}`}>
                    Tap to talk · AI will respond by voice
                </p>
            </div>

            {/* Voice picker */}
            {voices.length > 0 && (
                <div className={styles.voicePick}>
                    <span className={styles.voiceLabel}>🔊</span>
                    <select
                        className={styles.voiceSelect}
                        value={voiceIdx}
                        onChange={e => setVoiceIdx(Number(e.target.value))}
                        disabled={isActive}
                    >
                        {voices.map((v, i) => (
                            <option key={i} value={i}>{v.name} ({v.lang})</option>
                        ))}
                    </select>
                </div>
            )}
        </main>
    );
}
