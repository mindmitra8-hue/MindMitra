'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './page.module.css';
import SessionReport from '@/components/SessionReport';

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

const sideNavItems = [
    { icon: 'grid_view', label: 'Overview', href: '/dashboard' },
    { icon: 'wb_sunny', label: 'Mood', href: '/dashboard#mood' },
    { icon: 'mic', label: 'Voice', href: '/express/voice', active: true }, // The image showed Voice highlighted, but we are in chat sessions. We will highlight Sessions from the top bar instead. But let's follow the screenshot precisely for the left sidebar!
    { icon: 'videocam', label: 'Video', href: '/express/video' },
    { icon: 'insights', label: 'Insights', href: '/dashboard#insights' },
];

export default function ChatExpressPage() {
    const pathname = usePathname();
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "Hello! 👋 I'm here to listen and support you. This is a safe space where you can express yourself freely.",
            timestamp: new Date(),
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [user, setUser] = useState<{ username: string } | null>(null);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [showReport, setShowReport] = useState(false);
    const [sessionStartTime] = useState(() => new Date().toISOString());
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const res = await fetch('/api/auth/me');
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                    setMessages([
                        {
                            role: 'assistant',
                            content: `Hi ${data.user.username}, welcome back to MindMitra. I'm here to listen whenever you're ready. What's on your mind today?`,
                            timestamp: new Date(),
                        }
                    ]);
                }
            } catch {}
        };
        checkAuth();
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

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

        const conversationHistory = updatedMessages
            .filter((_, i) => i !== 0)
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
                if (!sessionId && data.sessionId) setSessionId(data.sessionId);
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
                content: "I'm having trouble connecting to the network.",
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

    const toggleReport = () => setShowReport(prev => !prev);

    return (
        <div className={styles.layout}>
            {/* ── LEFT SIDEBAR ── */}
            <aside className={styles.sidebar}>
                <div className={styles.sidebarBrand}>
                    <div className={styles.sidebarBrandIcon}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                        </svg>
                    </div>
                    <div>
                        <p className={styles.sidebarBrandName}>MindMitra</p>
                        <p className={styles.sidebarBrandSub}>Premium Care</p>
                    </div>
                </div>

                <nav className={styles.sidebarNav}>
                    {sideNavItems.map(item => (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={`${styles.sideNavItem} ${item.active ? styles.sideNavItemActive : ''}`}
                        >
                            <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>{item.icon}</span>
                            {item.label}
                        </Link>
                    ))}
                </nav>
            </aside>

            {/* ── MAIN CHAT AREA ── */}
            <main className={styles.mainChat}>
                {/* Download PDF floating button */}
                <div className={styles.chatHeaderActions}>
                    <button className={styles.downloadBtn} onClick={toggleReport}>
                        <span className="material-symbols-outlined">description</span>
                        Session Report
                    </button>
                </div>

                <div className={styles.chatFeed}>
                    {messages.map((msg, idx) => {
                        const isUser = msg.role === 'user';
                        return (
                            <div key={idx} className={styles.messageRow}>
                                <div className={`${styles.messageSender} ${isUser ? styles.userMessageSender : ''}`}>
                                    {isUser ? 'YOU' : 'AURA • AI COMPANION •'}
                                </div>
                                
                                <div className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleAgent}`}>
                                    <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br/>') }} />
                                    
                                    {!isUser && idx === 0 && (
                                        <div className={styles.agentAction}>EmpathyEngine Active</div>
                                    )}
                                </div>
                                
                                {/* If the message has analysis info from the actual backend response, render it here */}
                                {!isUser && msg.analysis && msg.analysis.isCrisis && (
                                    <div className={styles.agentAction} style={{ color: '#ef4444' }}>
                                        Crisis Protocol Triggered - Contacting Support
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    
                    {isLoading && (
                        <div className={styles.messageRow}>
                            <div className={styles.messageSender}>AURA • AI COMPANION</div>
                            <div className={`${styles.bubble} ${styles.bubbleAgent}`} style={{ padding: '1rem 1.5rem' }}>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <span style={{ 
                                        width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7', 
                                        animation: 'pulse 1.5s infinite ease-in-out' 
                                    }}/>
                                    <span style={{ 
                                        width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7', 
                                        animation: 'pulse 1.5s infinite ease-in-out 0.2s' 
                                    }}/>
                                    <span style={{ 
                                        width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7', 
                                        animation: 'pulse 1.5s infinite ease-in-out 0.4s' 
                                    }}/>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className={styles.inputContainer}>
                    <textarea
                        ref={textareaRef}
                        className={styles.chatInput}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Share what's on your mind..."
                        rows={1}
                        disabled={isLoading}
                    />
                    <div className={styles.inputActions}>
                        <button className={styles.iconBtn}>
                            <span className="material-symbols-outlined">mic</span>
                        </button>
                        <button className={styles.iconBtn}>
                            <span className="material-symbols-outlined">attachment</span>
                        </button>
                        <button className={styles.sendBtn} onClick={handleSend} disabled={!input.trim() || isLoading}>
                            <span className="material-symbols-outlined">send</span>
                        </button>
                    </div>
                </div>
            </main>

            {/* ── Session Report Modal ── */}
            {showReport && (
                <SessionReport
                    messages={messages.map(m => ({ role: m.role, content: m.content }))}
                    sessionStartTime={sessionStartTime}
                    onClose={() => setShowReport(false)}
                />
            )}
        </div>
    );
}
