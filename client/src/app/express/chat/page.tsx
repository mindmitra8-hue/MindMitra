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

export default function ChatExpressPage() {
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "Hello! 👋 I'm here to listen and support you. This is a safe space where you can express yourself freely.\n\nHow are you feeling today?",
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [user, setUser] = useState<{ username: string } | null>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        // Check authentication
        const checkAuth = async () => {
            try {
                const res = await fetch('/api/auth/me');
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                }
            } catch {
                // User not authenticated
            }
        };
        checkAuth();
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        // Auto-resize textarea
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
        }
    }, [input]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');

        const updatedMessages = [...messages, {
            role: 'user' as const,
            content: userMessage,
            timestamp: new Date(),
        }];
        setMessages(updatedMessages);
        setIsLoading(true);

        // Bug 3.2 fix: build conversation history so Groq has session context
        const conversationHistory = updatedMessages
            .filter((_, i) => i !== 0)   // skip the initial greeting message
            .slice(-6)
            .map(m => ({ role: m.role, content: m.content }));

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMessage,
                    sessionId,
                    anonymous: !user,
                    conversationHistory,
                }),
            });

            const data = await res.json();

            if (data.success) {
                if (!sessionId && data.sessionId) {
                    setSessionId(data.sessionId);
                }

                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: data.response,
                    timestamp: new Date(),
                    analysis: data.analysis,
                }]);
            } else {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: "I'm having trouble right now. Please try again.",
                    timestamp: new Date(),
                }]);
            }
        } catch {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm having trouble connecting. Please check your connection and try again.",
                timestamp: new Date(),
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const formatTime = (date: Date) => {
        return new Intl.DateTimeFormat('en-US', {
            hour: 'numeric',
            minute: '2-digit',
        }).format(date);
    };



    return (
        <main className={styles.main}>
            <div className={styles.container}>
                <div className={`glass-card ${styles.chatCard}`}>
                    {/* Header */}
                    <div className={styles.chatHeader}>
                        <div className={styles.headerInfo}>
                            <div className={styles.statusDot} />
                            <div>
                                <h1>Chat Expression</h1>
                                <p>{user ? `Logged in as ${user.username}` : 'Anonymous session'}</p>
                            </div>
                        </div>
                        <div className={styles.headerBadges}>
                            <span className={styles.badge}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                </svg>
                                Encrypted
                            </span>

                        </div>
                    </div>

                    {/* Messages */}
                    <div className={styles.chatMessages}>
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`${styles.message} ${msg.role === 'user' ? styles.user : styles.assistant}`}>
                                {msg.role === 'assistant' && (
                                    <div className={styles.avatar}>
                                        <svg viewBox="0 0 64 64" fill="none">
                                            <defs>
                                                <linearGradient id={`chat-msg-${idx}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                                                    <stop stopColor="#a855f7" />
                                                    <stop offset="1" stopColor="#ec4899" />
                                                </linearGradient>
                                            </defs>
                                            <circle cx="32" cy="32" r="28" fill={`url(#chat-msg-${idx})`} />
                                            <circle cx="24" cy="26" r="3" fill="white" />
                                            <circle cx="40" cy="26" r="3" fill="white" />
                                            <path d="M22 36C26 42 38 42 42 36" stroke="white" strokeWidth="3" strokeLinecap="round" />
                                        </svg>
                                    </div>
                                )}
                                <div className={styles.messageContent}>
                                    <div className={styles.messageBubble}>
                                        {msg.content.split('\n').map((line, i) => (
                                            <p key={i}>{line || <br />}</p>
                                        ))}
                                    </div>
                                    <span className={styles.messageTime}>{formatTime(msg.timestamp)}</span>



                                    {/* Crisis Alert */}
                                    {msg.analysis?.isCrisis && (
                                        <div className={styles.crisisAlert}>
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <circle cx="12" cy="12" r="10" />
                                                <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                                            </svg>
                                            <div>
                                                <strong>Need immediate support?</strong>
                                                <p>
                                                    <a href="tel:9152987821">iCALL: 9152987821</a> (Mon–Sat 8am–10pm)
                                                    &nbsp;•&nbsp;
                                                    <a href="tel:18602662345">Vandrevala Foundation: 1860-2662-345</a> (24/7)
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}

                        {isLoading && (
                            <div className={`${styles.message} ${styles.assistant}`}>
                                <div className={styles.avatar}>
                                    <svg viewBox="0 0 64 64" fill="none">
                                        <defs>
                                            <linearGradient id="loading" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                                                <stop stopColor="#a855f7" />
                                                <stop offset="1" stopColor="#ec4899" />
                                            </linearGradient>
                                        </defs>
                                        <circle cx="32" cy="32" r="28" fill="url(#loading)" />
                                        <circle cx="24" cy="26" r="3" fill="white" />
                                        <circle cx="40" cy="26" r="3" fill="white" />
                                        <path d="M22 36C26 42 38 42 42 36" stroke="white" strokeWidth="3" strokeLinecap="round" />
                                    </svg>
                                </div>
                                <div className={styles.typingIndicator}>
                                    <span></span><span></span><span></span>
                                    <span className={styles.typingText}>Analyzing your message...</span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className={styles.inputArea}>
                        <textarea
                            ref={textareaRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Express yourself... (Press Enter to send)"
                            rows={1}
                            disabled={isLoading}
                        />
                        <button
                            className={styles.sendBtn}
                            onClick={handleSend}
                            disabled={!input.trim() || isLoading}
                        >
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
}
