'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

interface User { id: string; username: string; email: string; }
interface Trends {
    weeklyMoodTrend: { day: string; averageScore: number }[];
    emotionDistribution: { emotion: string; percentage: number }[];
    averageSentiment: number;
    totalSessions: number;
    streak: number;
    insights: string[];
}

// ── Milestone definitions ──────────────────────────────────────────────────
interface Milestone {
    id: string;
    icon: string;
    title: string;
    description: string;
    check: (data: { sessions: number; streak: number; journals: number; emotions: number }) => boolean;
    progress: (data: { sessions: number; streak: number; journals: number; emotions: number }) => { current: number; target: number };
}

const MILESTONES: Milestone[] = [
    {
        id: 'first_session',
        icon: '🌱',
        title: 'First Step',
        description: 'Complete your first session',
        check: ({ sessions }) => sessions >= 1,
        progress: ({ sessions }) => ({ current: Math.min(sessions, 1), target: 1 }),
    },
    {
        id: 'consistent_3',
        icon: '🔥',
        title: 'Consistent',
        description: '3-day streak',
        check: ({ streak }) => streak >= 3,
        progress: ({ streak }) => ({ current: Math.min(streak, 3), target: 3 }),
    },
    {
        id: 'streak_7',
        icon: '⚡',
        title: 'Weekly Warrior',
        description: '7-day check-in streak',
        check: ({ streak }) => streak >= 7,
        progress: ({ streak }) => ({ current: Math.min(streak, 7), target: 7 }),
    },
    {
        id: 'sessions_5',
        icon: '💬',
        title: 'Getting Comfortable',
        description: 'Complete 5 sessions',
        check: ({ sessions }) => sessions >= 5,
        progress: ({ sessions }) => ({ current: Math.min(sessions, 5), target: 5 }),
    },
    {
        id: 'sessions_20',
        icon: '🎯',
        title: 'Deep Diver',
        description: 'Complete 20 sessions',
        check: ({ sessions }) => sessions >= 20,
        progress: ({ sessions }) => ({ current: Math.min(sessions, 20), target: 20 }),
    },
    {
        id: 'journal_1',
        icon: '📓',
        title: 'First Journal',
        description: 'Write your first journal entry',
        check: ({ journals }) => journals >= 1,
        progress: ({ journals }) => ({ current: Math.min(journals, 1), target: 1 }),
    },
    {
        id: 'journal_5',
        icon: '✍️',
        title: 'Storyteller',
        description: 'Write 5 journal entries',
        check: ({ journals }) => journals >= 5,
        progress: ({ journals }) => ({ current: Math.min(journals, 5), target: 5 }),
    },
    {
        id: 'emotions_3',
        icon: '🌈',
        title: 'Emotionally Aware',
        description: 'Track 3+ different emotions',
        check: ({ emotions }) => emotions >= 3,
        progress: ({ emotions }) => ({ current: Math.min(emotions, 3), target: 3 }),
    },
];

// ── Sentiment helpers ──────────────────────────────────────────────────────
function getSentimentLabel(score: number) {
    if (score > 0.5) return { label: 'Very Positive', color: '#10b981', bar: 90 };
    if (score > 0.2) return { label: 'Positive', color: '#3b82f6', bar: 70 };
    if (score > -0.2) return { label: 'Neutral', color: '#8b5cf6', bar: 50 };
    if (score > -0.5) return { label: 'Slightly Low', color: '#f59e0b', bar: 30 };
    return { label: 'Needs Care', color: '#ef4444', bar: 15 };
}

// ── Initials avatar ────────────────────────────────────────────────────────
function Avatar({ username }: { username: string }) {
    const initials = username.slice(0, 2).toUpperCase();
    return (
        <div className={styles.avatar}>
            <span>{initials}</span>
        </div>
    );
}

export default function ProfilePage() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [trends, setTrends] = useState<Trends | null>(null);
    const [journalCount, setJournalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const authRes = await fetch('/api/auth/me');
                if (!authRes.ok) { router.push('/auth'); return; }
                const { user: u } = await authRes.json();
                setUser(u);

                const [trendsRes, journalRes] = await Promise.all([
                    fetch('/api/trends'),
                    fetch('/api/journal'),
                ]);
                if (trendsRes.ok) setTrends((await trendsRes.json()).trends);
                if (journalRes.ok) {
                    const j = await journalRes.json();
                    setJournalCount(Array.isArray(j.entries) ? j.entries.length : 0);
                }
            } catch { router.push('/auth'); }
            finally { setIsLoading(false); }
        })();
    }, [router]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/');
    };

    if (isLoading) {
        return (
            <main className={styles.main}>
                <div className={styles.loading}>
                    <div className={styles.spinner} />
                    <p>Loading profile…</p>
                </div>
            </main>
        );
    }

    const sessions = trends?.totalSessions ?? 0;
    const streak = trends?.streak ?? 0;
    const emotions = trends?.emotionDistribution?.length ?? 0;
    const sentiment = trends?.averageSentiment ?? 0;
    const sentInfo = getSentimentLabel(sentiment);
    const data = { sessions, streak, journals: journalCount, emotions };

    const earned = MILESTONES.filter(m => m.check(data));
    const pending = MILESTONES.filter(m => !m.check(data));

    const memberSince = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    return (
        <main className={styles.main}>
            <div className={styles.container}>

                {/* ── Hero / Identity ── */}
                <section className={`glass-card ${styles.heroCard}`}>
                    <div className={styles.heroBg} />
                    <div className={styles.heroContent}>
                        <Avatar username={user?.username ?? 'U'} />
                        <div className={styles.heroInfo}>
                            <h1>{user?.username}</h1>
                            <p className={styles.heroEmail}>{user?.email}</p>
                            <span className={styles.heroBadge}>Member since {memberSince}</span>
                        </div>
                        <button className={`btn-ghost ${styles.logoutBtn}`} onClick={handleLogout}>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                            </svg>
                            Logout
                        </button>
                    </div>
                </section>

                <div className={styles.grid}>

                    {/* ── Overall Progress ── */}
                    <section className={`glass-card ${styles.progressCard}`}>
                        <h2 className={styles.sectionTitle}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
                            </svg>
                            Overall Progress
                        </h2>

                        <div className={styles.statsGrid}>
                            <div className={styles.statBox}>
                                <span className={styles.statNum}>{sessions}</span>
                                <span className={styles.statLbl}>Total Sessions</span>
                            </div>
                            <div className={styles.statBox}>
                                <span className={styles.statNum}>{streak}</span>
                                <span className={styles.statLbl}>Day Streak 🔥</span>
                            </div>
                            <div className={styles.statBox}>
                                <span className={styles.statNum}>{journalCount}</span>
                                <span className={styles.statLbl}>Journals Written</span>
                            </div>
                            <div className={styles.statBox}>
                                <span className={styles.statNum}>{emotions}</span>
                                <span className={styles.statLbl}>Emotions Tracked</span>
                            </div>
                        </div>

                        {/* Wellness score bar */}
                        <div className={styles.wellnessWrap}>
                            <div className={styles.wellnessHeader}>
                                <span className={styles.wellnessLabel}>Overall Wellness</span>
                                <span className={styles.wellnessValue} style={{ color: sentInfo.color }}>{sentInfo.label}</span>
                            </div>
                            <div className={styles.wellnessTrack}>
                                <div
                                    className={styles.wellnessBar}
                                    style={{ width: `${sentInfo.bar}%`, background: sentInfo.color }}
                                />
                            </div>
                        </div>

                        {/* Milestone count */}
                        <div className={styles.milestoneCount}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                            <span><strong>{earned.length}</strong> / {MILESTONES.length} milestones earned</span>
                        </div>
                    </section>

                    {/* ── Earned Milestones ── */}
                    <section className={`glass-card ${styles.milestonesCard}`}>
                        <h2 className={styles.sectionTitle}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                                <circle cx="12" cy="8" r="6" /><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
                            </svg>
                            Achievements
                        </h2>

                        {earned.length === 0 ? (
                            <div className={styles.emptyAchievements}>
                                <span className={styles.emptyIcon}>🌱</span>
                                <p>Complete sessions and journals to earn your first badge!</p>
                            </div>
                        ) : (
                            <div className={styles.badgesGrid}>
                                {earned.map(m => (
                                    <div key={m.id} className={styles.badge}>
                                        <div className={styles.badgeIcon}>{m.icon}</div>
                                        <div className={styles.badgeInfo}>
                                            <strong>{m.title}</strong>
                                            <span>{m.description}</span>
                                        </div>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* ── In Progress Milestones ── */}
                    {pending.length > 0 && (
                        <section className={`glass-card ${styles.pendingCard}`}>
                            <h2 className={styles.sectionTitle}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                                </svg>
                                In Progress
                            </h2>
                            <div className={styles.pendingList}>
                                {pending.slice(0, 5).map(m => {
                                    const { current, target } = m.progress(data);
                                    const pct = Math.round((current / target) * 100);
                                    return (
                                        <div key={m.id} className={styles.pendingItem}>
                                            <span className={styles.pendingEmoji}>{m.icon}</span>
                                            <div className={styles.pendingInfo}>
                                                <div className={styles.pendingTop}>
                                                    <strong>{m.title}</strong>
                                                    <span className={styles.pendingFrac}>{current}/{target}</span>
                                                </div>
                                                <p className={styles.pendingDesc}>{m.description}</p>
                                                <div className={styles.pendingTrack}>
                                                    <div className={styles.pendingBar} style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* ── Quick Links ── */}
                    <section className={`glass-card ${styles.quickCard}`}>
                        <h2 className={styles.sectionTitle}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2">
                                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                            </svg>
                            Quick Access
                        </h2>
                        <div className={styles.quickGrid}>
                            {[
                                { href: '/dashboard', icon: '🏠', label: 'Dashboard', sub: 'Your home base' },
                                { href: '/journal', icon: '📓', label: 'Journal', sub: `${journalCount} entries` },
                                { href: '/express/chat', icon: '💬', label: 'Chat AI', sub: 'Text session' },
                                { href: '/express/voice', icon: '🎙️', label: 'Voice', sub: 'Talk to AI' },
                                { href: '/express/video', icon: '📷', label: 'Video', sub: 'Face analysis' },
                                { href: '/journal/new', icon: '✏️', label: 'New Entry', sub: 'Write now' },
                            ].map(item => (
                                <Link key={item.href} href={item.href} className={styles.quickItem}>
                                    <span className={styles.quickEmoji}>{item.icon}</span>
                                    <div>
                                        <strong>{item.label}</strong>
                                        <span>{item.sub}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>

                    {/* ── Account Info ── */}
                    <section className={`glass-card ${styles.accountCard}`}>
                        <h2 className={styles.sectionTitle}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                                <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.58-7 8-7s8 3 8 7" />
                            </svg>
                            Account
                        </h2>
                        <div className={styles.accountRows}>
                            <div className={styles.accountRow}>
                                <span className={styles.accountLabel}>Username</span>
                                <span className={styles.accountValue}>{user?.username}</span>
                            </div>
                            <div className={styles.accountRow}>
                                <span className={styles.accountLabel}>Email</span>
                                <span className={styles.accountValue}>{user?.email}</span>
                            </div>
                            <div className={styles.accountRow}>
                                <span className={styles.accountLabel}>Member since</span>
                                <span className={styles.accountValue}>{memberSince}</span>
                            </div>
                            <div className={styles.accountRow}>
                                <span className={styles.accountLabel}>Privacy</span>
                                <span className={styles.accountPrivacy}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    </svg>
                                    End-to-end encrypted
                                </span>
                            </div>
                        </div>
                        <button className={styles.dangerBtn} onClick={handleLogout}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                            </svg>
                            Sign out
                        </button>
                    </section>

                </div>
            </div>
        </main>
    );
}
