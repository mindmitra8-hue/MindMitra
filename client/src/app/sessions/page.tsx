'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import styles from './page.module.css';
import SessionReport from '@/components/SessionReport';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface Session {
    date: string;
    summary: string;
    dominantEmotion: string;
    keyTopics: string[];
    messageCount: number;
    messages?: Message[];
}

export default function SessionsPage() {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedSession, setSelectedSession] = useState<Session | null>(null);

    useEffect(() => {
        const fetchSessions = async () => {
            try {
                const res = await fetch('/api/sessions');
                if (res.ok) {
                    const data = await res.json();
                    if (data.success) {
                        setSessions(data.sessions);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch sessions:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchSessions();
    }, []);

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        }).format(d);
    };

    return (
        <div className={styles.layout}>
            <div className={styles.container}>
                <div className={styles.header}>
                    <div>
                        <h1 className={styles.title}>Your Sessions</h1>
                        <p className={styles.subtitle}>Review the insights and crux of your past conversations.</p>
                    </div>
                    <Link href="/express/chat" className={styles.startBtn}>
                        <span className="material-symbols-outlined">chat_bubble</span>
                        Start New Session
                    </Link>
                </div>

                {isLoading ? (
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', padding: '4rem' }}>
                        <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#a855f7', animation: 'pulse 1.5s infinite ease-in-out' }}/>
                        <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#a855f7', animation: 'pulse 1.5s infinite ease-in-out 0.2s' }}/>
                        <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#a855f7', animation: 'pulse 1.5s infinite ease-in-out 0.4s' }}/>
                    </div>
                ) : sessions.length > 0 ? (
                    <div className={styles.grid}>
                        {sessions.map((session, i) => (
                            <div 
                                key={i} 
                                className={styles.sessionCard}
                                onClick={() => {
                                    if (session.messages && session.messages.length > 0) {
                                        setSelectedSession(session);
                                    } else {
                                        alert("Full session messages unavailable for this legacy session.");
                                    }
                                }}
                            >
                                <div className={styles.cardHeader}>
                                    <div className={styles.date}>
                                        <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>calendar_today</span>
                                        {formatDate(session.date)}
                                    </div>
                                    {session.dominantEmotion && (
                                        <span className={styles.emotionBadge}>
                                            {session.dominantEmotion}
                                        </span>
                                    )}
                                </div>
                                
                                <p className={styles.crux}>{session.summary || "No summary captured for this session yet."}</p>
                                
                                {(session.keyTopics && session.keyTopics.length > 0) && (
                                    <div className={styles.topics}>
                                        {session.keyTopics.map((topic, j) => (
                                            <span key={j} className={styles.topicTag}>#{topic}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.noSessions}>
                        <span className="material-symbols-outlined" style={{ fontSize: '4rem', color: '#475569', marginBottom: '1rem' }}>forum</span>
                        <h3>No past sessions found</h3>
                        <p>When you complete conversations with Aura, the crux and insights will appear here.</p>
                        <Link href="/express/chat" className={styles.startBtn} style={{ display: 'inline-flex', marginTop: '1rem' }}>
                            Start Your First Session
                        </Link>
                    </div>
                )}
            </div>

            {selectedSession && (
                <SessionReport
                    messages={selectedSession.messages!}
                    sessionStartTime={selectedSession.date}
                    onClose={() => setSelectedSession(null)}
                />
            )}
        </div>
    );
}
