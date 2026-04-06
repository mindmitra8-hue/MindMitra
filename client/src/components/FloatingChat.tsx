'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import styles from './FloatingChat.module.css';
import SessionReport from './SessionReport';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

// Pages that ARE a chat interface — no need for the floating bubble
const HIDE_ON_PATHS = ['/express/chat', '/ghost-chat', '/express/voice', '/express/video'];

export default function FloatingChat() {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "Hi there 👋 I'm here to listen. This is a completely safe and anonymous space. Share whatever's on your mind.",
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showReport, setShowReport] = useState(false);
    const [sessionStartTime] = useState(() => new Date().toISOString());
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Must call all hooks before any conditional return (Rules of Hooks)
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Hide on pages that already have their own full chat interface
    if (HIDE_ON_PATHS.includes(pathname)) return null;


    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, {
            role: 'user',
            content: userMessage,
            timestamp: new Date(),
        }]);
        setIsLoading(true);

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMessage,
                    anonymous: true,
                }),
            });

            const data = await res.json();

            if (data.success) {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: data.response,
                    timestamp: new Date(),
                }]);
            } else {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: "I'm having trouble connecting right now. Please try again in a moment.",
                    timestamp: new Date(),
                }]);
            }
        } catch {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm having trouble connecting right now. Please try again in a moment.",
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

    return (
        <>
            {/* Floating Button */}
            <button
                className={`${styles.floatingButton} ${isOpen ? styles.open : ''}`}
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen ? 'Close chat' : 'Open chat'}
            >
                {isOpen ? (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ) : (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}
            </button>

            {/* Chat Window */}
            <div className={`${styles.chatWindow} ${isOpen ? styles.open : ''}`}>
                <div className={styles.chatHeader}>
                    <div className={styles.headerInfo}>
                        <div className={styles.statusDot} />
                        <div>
                            <h3>Anonymous Support</h3>
                            <p>End-to-end encrypted • No data stored</p>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                            onClick={() => setShowReport(true)}
                            title="Generate Session Report"
                            style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                width: '28px', height: '28px',
                                background: 'rgba(168,85,247,0.15)',
                                border: '1px solid rgba(168,85,247,0.3)',
                                borderRadius: '7px', color: '#c084fc', cursor: 'pointer',
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" strokeLinecap="round" strokeLinejoin="round"/>
                                <polyline points="14 2 14 8 20 8" strokeLinecap="round" strokeLinejoin="round"/>
                                <line x1="16" y1="13" x2="8" y2="13" strokeLinecap="round" strokeLinejoin="round"/>
                                <line x1="16" y1="17" x2="8" y2="17" strokeLinecap="round" strokeLinejoin="round"/>
                                <polyline points="10 9 9 9 8 9" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </button>
                        <button className={styles.closeBtn} onClick={() => setIsOpen(false)}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className={styles.chatMessages}>
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`${styles.message} ${msg.role === 'user' ? styles.user : styles.assistant}`}>
                            {msg.role === 'assistant' && (
                                <div className={styles.avatar}>
                                    <svg viewBox="0 0 64 64" fill="none">
                                        <defs>
                                            <linearGradient id={`avatar-grad-${idx}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                                                <stop stopColor="#a855f7" />
                                                <stop offset="1" stopColor="#ec4899" />
                                            </linearGradient>
                                        </defs>
                                        <circle cx="32" cy="32" r="28" fill={`url(#avatar-grad-${idx})`} />
                                        <circle cx="24" cy="26" r="3" fill="white" />
                                        <circle cx="40" cy="26" r="3" fill="white" />
                                        <path d="M22 36C26 42 38 42 42 36" stroke="white" strokeWidth="3" strokeLinecap="round" />
                                    </svg>
                                </div>
                            )}
                            <div className={styles.messageBubble}>
                                <p>{msg.content}</p>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className={`${styles.message} ${styles.assistant}`}>
                            <div className={styles.avatar}>
                                <svg viewBox="0 0 64 64" fill="none">
                                    <defs>
                                        <linearGradient id="avatar-grad-loading" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                                            <stop stopColor="#a855f7" />
                                            <stop offset="1" stopColor="#ec4899" />
                                        </linearGradient>
                                    </defs>
                                    <circle cx="32" cy="32" r="28" fill="url(#avatar-grad-loading)" />
                                    <circle cx="24" cy="26" r="3" fill="white" />
                                    <circle cx="40" cy="26" r="3" fill="white" />
                                    <path d="M22 36C26 42 38 42 42 36" stroke="white" strokeWidth="3" strokeLinecap="round" />
                                </svg>
                            </div>
                            <div className={styles.typingIndicator}>
                                <span /><span /><span />
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className={styles.chatInput}>
                    <textarea
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Share what's on your mind..."
                        rows={1}
                        disabled={isLoading}
                    />
                    <button
                        className={styles.sendBtn}
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </div>

                <div className={styles.privacyNote}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <span>Encrypted • Anonymous • Never stored</span>
                </div>
            </div>

            {/* Report Modal */}
            {showReport && (
                <SessionReport
                    messages={messages.map(m => ({ role: m.role, content: m.content }))}
                    sessionStartTime={sessionStartTime}
                    onClose={() => setShowReport(false)}
                />
            )}
        </>
    );
}
