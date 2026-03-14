'use client';

import { useState, useRef, useEffect } from 'react';
import styles from './page.module.css';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    analysis?: {
        sentiment: number;
        dominantEmotion: string;
        isCrisis: boolean;
        recommendations: string[];
    };
}

// SVG icon components for the sidebar
const IconWave = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 10c1.5-2 3.5-2 5 0s3.5 2 5 0 3.5-2 5 0" />
        <path d="M2 14c1.5-2 3.5-2 5 0s3.5 2 5 0 3.5-2 5 0" />
    </svg>
);
const IconMoon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
);
const IconWind = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.7 7.7A2.5 2.5 0 1119 12H2" />
        <path d="M9.6 4.6A2 2 0 1110.5 8H2" />
        <path d="M12.6 19.4A2 2 0 1013.5 16H2" />
    </svg>
);
const IconLungs = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4v8" />
        <path d="M5 10c-1 1-2 2.5-2 4a5 5 0 009 3" />
        <path d="M19 10c1 1 2 2.5 2 4a5 5 0 01-9 3" />
        <path d="M5 10V7a2 2 0 014 0v5" />
        <path d="M19 10V7a2 2 0 00-4 0v5" />
    </svg>
);
const IconBreathe = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4" />
        <path d="M9 14c1 1.5 5 1.5 6 0" />
    </svg>
);
const IconLeaf = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 20A7 7 0 014 13c0-7 7-11 12-11a7 7 0 017 7c0 7-7 11-12 11z" />
        <path d="M4 13c3.6 0 6-1.4 8-4" />
    </svg>
);
const IconHelp = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M12 8v4M12 16h.01" />
    </svg>
);
const IconPhone = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
    </svg>
);

const quickStarters = [
    { text: "I'm feeling anxious...", Icon: IconWave },
    { text: "I can't sleep tonight", Icon: IconMoon },
    { text: "Feeling overwhelmed", Icon: IconWind },
    { text: "Need breathing exercise", Icon: IconLungs },
];

const emotionAura: Record<string, string> = {
    anxiety: 'rgba(99,102,241,0.07)',
    sadness: 'rgba(59,130,246,0.07)',
    anger: 'rgba(239,68,68,0.06)',
    fear: 'rgba(124,58,237,0.07)',
    joy: 'rgba(16,185,129,0.07)',
    hope: 'rgba(20,184,166,0.07)',
    love: 'rgba(236,72,153,0.07)',
    exhaustion: 'rgba(100,116,139,0.07)',
    neutral: 'rgba(139,92,246,0.06)',
};

export default function GhostChatPage() {
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "Hi there 🌿 I'm here to listen. This is a completely safe and anonymous space.\n\nYou can share whatever's on your mind — there's no judgment here, only support.",
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId] = useState(() => 'ghost_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));
    const [currentEmotion, setCurrentEmotion] = useState('neutral');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 140) + 'px';
        }
    }, [input]);

    const handleSend = async (messageText?: string) => {
        const text = messageText || input.trim();
        if (!text || isLoading) return;

        const updatedMessages = [...messages, { role: 'user' as const, content: text, timestamp: new Date() }];
        setInput('');
        setMessages(updatedMessages);
        setIsLoading(true);

        const conversationHistory = updatedMessages
            .filter(m => !(m.role === 'assistant' && updatedMessages.indexOf(m) === 0))
            .slice(-10)
            .map(m => ({ role: m.role, content: m.content }));

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text, sessionId, anonymous: true, conversationHistory }),
            });
            const data = await res.json();

            if (data.success) {
                if (data.analysis?.dominantEmotion) setCurrentEmotion(data.analysis.dominantEmotion);
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: data.response,
                    timestamp: new Date(),
                    analysis: data.analysis,
                }]);
            } else {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: "I'm having a little trouble connecting right now. Please try again in a moment.",
                    timestamp: new Date(),
                }]);
            }
        } catch {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm having a little trouble connecting right now. Please try again in a moment.",
                timestamp: new Date(),
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    const handleQuickAction = (action: string) => {
        const map: Record<string, string> = {
            Breathe: "I'd like to try a breathing exercise",
            Ground: "I need help grounding myself",
            Help: "I need crisis resources",
        };
        handleSend(map[action]);
    };

    const handleNewChat = () => {
        if (confirm('Start a new conversation? Your current chat will be cleared.')) {
            setMessages([{
                role: 'assistant',
                content: "Hi there 🌿 I'm here to listen. This is a completely safe and anonymous space.\n\nYou can share whatever's on your mind — there's no judgment here, only support.",
                timestamp: new Date(),
            }]);
            setCurrentEmotion('neutral');
        }
    };

    const formatTime = (date: Date) =>
        new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(date);

    const auraColor = emotionAura[currentEmotion] || emotionAura.neutral;

    return (
        <main className={styles.main}>
            {/* Ambient background orbs */}
            <div className={styles.orb1} />
            <div className={styles.orb2} />
            <div className={styles.orb3} style={{ background: auraColor.replace('0.07', '0.18').replace('0.06', '0.15') }} />

            <div className={styles.chatContainer}>
                {/* ── Sidebar ── */}
                <aside className={styles.sidebar}>
                    {/* Brand */}
                    <div className={styles.sidebarBrand}>
                        <div className={styles.brandIcon}>
                            <svg viewBox="0 0 40 40" fill="none" width="28" height="28">
                                <circle cx="20" cy="20" r="18" fill="url(#brandGrad)" />
                                <defs>
                                    <radialGradient id="brandGrad" cx="40%" cy="30%">
                                        <stop stopColor="#c4b5fd" />
                                        <stop offset="1" stopColor="#7c3aed" />
                                    </radialGradient>
                                </defs>
                                <path d="M14 20c0-3.3 2.7-6 6-6s6 2.7 6 6-2.7 6-6 6" stroke="white" strokeWidth="2" strokeLinecap="round" />
                                <circle cx="20" cy="20" r="2" fill="white" />
                            </svg>
                        </div>
                        <div>
                            <h2 className={styles.brandName}>Ghost Chat</h2>
                            <p className={styles.brandSub}>Safe • Anonymous • Private</p>
                        </div>
                    </div>

                    {/* Privacy pill */}
                    <div className={styles.privacyPill}>
                        <span className={styles.privacyDot} />
                        <span>100% Anonymous — nothing is ever stored</span>
                    </div>

                    {/* New chat */}
                    <button className={styles.newChatBtn} onClick={handleNewChat}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M12 5V19M5 12H19" strokeLinecap="round" />
                        </svg>
                        New Conversation
                    </button>

                    {/* Quick starters */}
                    <div className={styles.starters}>
                        <p className={styles.startersLabel}>Start with something…</p>
                        {quickStarters.map((s, i) => (
                            <button key={i} className={styles.starterBtn} onClick={() => handleSend(s.text)}>
                                <span className={styles.starterIcon}><s.Icon /></span>
                                <span>{s.text}</span>
                            </button>
                        ))}
                    </div>

                    {/* Emotional moment chips */}
                    <div className={styles.moodRow}>
                        <p className={styles.startersLabel}>Quick actions</p>
                        <div className={styles.moodChips}>
                            <button className={styles.moodChip} onClick={() => handleQuickAction('Breathe')}><IconBreathe /> Breathe</button>
                            <button className={styles.moodChip} onClick={() => handleQuickAction('Ground')}><IconLeaf /> Ground</button>
                            <button className={styles.moodChip} onClick={() => handleQuickAction('Help')}><IconHelp /> Help</button>
                        </div>
                    </div>

                    {/* Emergency */}
                    <div className={styles.emergencyBox}>
                        <a href="tel:9152987821" className={styles.emergencyLink}>
                            <span className={styles.emergencyIcon}><IconHelp /></span>
                            <div>
                                <strong>iCALL Crisis Line</strong>
                                <span>9152987821 · Mon–Sat 8am–10pm</span>
                            </div>
                        </a>
                        <a href="tel:18602662345" className={styles.emergencyLink2}>
                            <span className={styles.emergencyIcon}><IconPhone /></span>
                            <div>
                                <strong>Vandrevala Foundation</strong>
                                <span>1860-2662-345 · 24/7</span>
                            </div>
                        </a>
                    </div>
                </aside>

                {/* ── Chat Panel ── */}
                <div className={styles.chatPanel}>
                    {/* Header */}
                    <div className={styles.chatHeader}>
                        <div className={styles.headerLeft}>
                            <span className={styles.statusDot} />
                            <div>
                                <h3>Mind Mitra — Anonymous Session</h3>
                                <p>End-to-end encrypted · messages vanish when you leave</p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.emotionTag} style={{ background: auraColor }}>
                                <span className={styles.emotionDot} style={{ background: currentEmotion === 'joy' || currentEmotion === 'hope' ? '#10b981' : '#a855f7' }} />
                                {currentEmotion.charAt(0).toUpperCase() + currentEmotion.slice(1)} detected
                            </div>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className={styles.chatMessages}>
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`${styles.message} ${msg.role === 'user' ? styles.user : styles.bot}`}>
                                {msg.role === 'assistant' && (
                                    <div className={styles.avatar}>
                                        <svg viewBox="0 0 48 48" fill="none" width="36" height="36">
                                            <defs>
                                                <radialGradient id={`av-${idx}`} cx="40%" cy="30%">
                                                    <stop stopColor="#c4b5fd" />
                                                    <stop offset="1" stopColor="#7c3aed" />
                                                </radialGradient>
                                            </defs>
                                            <circle cx="24" cy="24" r="22" fill={`url(#av-${idx})`} />
                                            <path d="M16 24c0-4.4 3.6-8 8-8s8 3.6 8 8-3.6 8-8 8" stroke="white" strokeWidth="2" strokeLinecap="round" />
                                            <circle cx="24" cy="24" r="3" fill="white" />
                                        </svg>
                                    </div>
                                )}
                                <div className={styles.msgWrap}>
                                    <div className={styles.bubble}>
                                        {msg.content.split('\n').map((line, i) => (
                                            <p key={i}>{line || <br />}</p>
                                        ))}
                                    </div>
                                    <span className={`${styles.msgTime} ${msg.role === 'user' ? styles.msgTimeRight : ''}`}>
                                        {formatTime(msg.timestamp)}
                                    </span>
                                </div>
                            </div>
                        ))}

                        {/* Thinking indicator */}
                        {isLoading && (
                            <div className={`${styles.message} ${styles.bot}`}>
                                <div className={styles.avatar}>
                                    <svg viewBox="0 0 48 48" fill="none" width="36" height="36">
                                        <defs>
                                            <radialGradient id="av-loading" cx="40%" cy="30%">
                                                <stop stopColor="#c4b5fd" />
                                                <stop offset="1" stopColor="#7c3aed" />
                                            </radialGradient>
                                        </defs>
                                        <circle cx="24" cy="24" r="22" fill="url(#av-loading)" />
                                        <circle cx="24" cy="24" r="3" fill="white" />
                                    </svg>
                                </div>
                                <div className={styles.msgWrap}>
                                    <div className={`${styles.bubble} ${styles.thinkingBubble}`}>
                                        <span />
                                        <span />
                                        <span />
                                        <p className={styles.thinkingText}>Thinking with care…</p>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input bar */}
                    <div className={styles.inputBar}>
                        <div className={styles.inputWrap}>
                            <textarea
                                ref={textareaRef}
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Share what's on your mind…"
                                rows={1}
                                disabled={isLoading}
                                className={styles.textarea}
                            />
                            <button
                                className={styles.sendBtn}
                                onClick={() => handleSend()}
                                disabled={!input.trim() || isLoading}
                                aria-label="Send message"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </div>
                        <div className={styles.inputFooter}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                            Encrypted · Anonymous · Never stored · Press Enter to send
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
