'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import Onboarding from '@/components/Onboarding';
import { FocusCards, type FocusCard } from '@/components/FocusCards';

interface User {
    id: string;
    username: string;
    email: string;
}

interface DayTrend {
    day: string;
    averageScore: number;
}

interface EmotionDist {
    emotion: string;
    percentage: number;
}

interface Trends {
    weeklyMoodTrend: DayTrend[];
    emotionDistribution: EmotionDist[];
    averageSentiment: number;
    totalSessions: number;
    streak: number;
    insights: string[];
}

// Greeting based on time of day
function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

// Mood options for daily check-in
// Mood options for daily check-in with interactive hover states
const moodOptions = [
    { value: 'great', label: 'Great', defaultEmoji: '😊', hoverEmoji: '🤩', color: '#10b981' },
    { value: 'good', label: 'Good', defaultEmoji: '🙂', hoverEmoji: '🥰', color: '#3b82f6' },
    { value: 'okay', label: 'Okay', defaultEmoji: '😐', hoverEmoji: '🤔', color: '#8b5cf6' },
    { value: 'low', label: 'Low', defaultEmoji: '😔', hoverEmoji: '🥺', color: '#f59e0b' },
    { value: 'struggling', label: 'Struggling', defaultEmoji: '😢', hoverEmoji: '😭', color: '#ef4444' },
];

// Focus Cards for Express section
const focusCards: FocusCard[] = [
    {
        href: '/express/chat',
        src: '/card_chat.jpg',
        title: 'Chat Express',
        description: 'Text-based AI companion that analyses your mood and responds with empathy.',
        tag: 'NLP',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
            </svg>
        ),
    },
    {
        href: '/express/voice',
        src: '/card_voice.jpg',
        title: 'Voice Express',
        description: 'Talk freely — AI listens, responds, and detects emotional tone in real-time.',
        tag: 'Live Voice',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
            </svg>
        ),
    },
    {
        href: '/express/video',
        src: '/card_video.jpg',
        title: 'Video Express',
        description: 'AI reads your facial expressions to detect and track emotional states.',
        tag: 'AI Vision',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <circle cx="12" cy="13" r="4" />
            </svg>
        ),
    },
    {
        href: '/ghost-chat',
        src: '/card_ghost.jpg',
        title: 'Ghost Chat',
        description: 'Completely anonymous — no account needed. Just a safe space to open up.',
        tag: 'Private',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 5L2 22l5-.3c1.5.8 3.2 1.3 5 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2z" />
                <path d="M8 12h.01M12 12h.01M16 12h.01" strokeLinecap="round" />
            </svg>
        ),
    },
];

// Mood-based suggested activities
function getSuggestedActivities(mood: string | null, sentiment: number) {
    if (mood === 'struggling' || mood === 'low' || sentiment < -0.2) {
        return [
            { emoji: '🌬️', title: 'Box Breathing', sub: '4 counts in, hold, out', href: '#breathe', color: '#3b82f6' },
            { emoji: '🎙️', title: 'Talk it Out', sub: 'Voice session with AI', href: '/express/voice', color: '#ec4899' },
            { emoji: '📓', title: 'Journal', sub: 'Write what you are feeling', href: '/journal/new', color: '#a855f7' },
        ];
    }
    if (mood === 'okay' || sentiment < 0.2) {
        return [
            { emoji: '🧘', title: 'Mindfulness', sub: '5 min breathing exercise', href: '#breathe', color: '#8b5cf6' },
            { emoji: '💬', title: 'Chat Express', sub: 'Share what is on your mind', href: '/express/chat', color: '#6d28d9' },
            { emoji: '📓', title: 'Gratitude Log', sub: 'Note 3 good things today', href: '/journal/new', color: '#10b981' },
        ];
    }
    return [
        { emoji: '📓', title: 'Journal Today', sub: 'Capture this positive energy', href: '/journal/new', color: '#10b981' },
        { emoji: '🎙️', title: 'Voice Check-in', sub: 'Keep the momentum going', href: '/express/voice', color: '#ec4899' },
        { emoji: '💬', title: 'AI Chat', sub: 'Explore what makes you feel great', href: '/express/chat', color: '#a855f7' },
    ];
}

// Emotion color mapping
const emotionColors: { [key: string]: string } = {
    happy: '#10b981',
    sad: '#3b82f6',
    angry: '#ef4444',
    fearful: '#f59e0b',
    disgusted: '#8b5cf6',
    surprised: '#ec4899',
    neutral: '#64748b',
    joy: '#10b981',
    anxiety: '#f59e0b',
    frustration: '#ef4444',
};

// ─── Pure SVG Line Chart (replaces the CSS bar chart) ────────────────────────
function MoodLineChart({ data }: { data: DayTrend[] }) {
    if (!data || data.length === 0) {
        return (
            <svg viewBox="0 0 560 160" style={{ width: '100%', height: 'auto' }} aria-label="No mood data yet">
                <text x="280" y="85" textAnchor="middle" fontSize="13" fill="rgba(148,163,184,0.4)">
                    No data yet — start a session to see your chart
                </text>
            </svg>
        );
    }

    const W = 560, H = 160, PAD = { top: 16, right: 16, bottom: 28, left: 36 };
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    // Y: score [-1, 1] → pixel
    const yScale = (v: number) => PAD.top + innerH - ((v + 1) / 2) * innerH;
    // X: evenly spaced — guard against division by zero when data has 0 or 1 items
    const xScale = (i: number) => PAD.left + (i / Math.max(1, data.length - 1)) * innerW;

    // SVG polyline points
    const points = data.map((d, i) => `${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`).join(' ');
    // Closed area path for gradient fill
    const areaPath = [
        `M${PAD.left},${PAD.top + innerH}`,
        ...data.map((d, i) => `L${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`),
        `L${xScale(data.length - 1).toFixed(1)},${PAD.top + innerH}`,
        'Z',
    ].join(' ');

    const scoreColor = (v: number) =>
        v > 0.3 ? '#10b981' : v > 0 ? '#3b82f6' : v > -0.3 ? '#a855f7' : '#ef4444';

    const yLabels = [{ v: 1, l: '+1' }, { v: 0, l: '0' }, { v: -1, l: '-1' }];

    return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }} aria-label="Weekly mood trend chart">
            <defs>
                <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="chart-line-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
            </defs>

            {/* Zero baseline */}
            <line x1={PAD.left} x2={W - PAD.right} y1={yScale(0)} y2={yScale(0)}
                stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="4 4" />

            {/* Y-axis gridlines + labels */}
            {yLabels.map(({ v, l }) => (
                <g key={v}>
                    <text x={PAD.left - 6} y={yScale(v) + 4} textAnchor="end"
                        fontSize="10" fill="rgba(148,163,184,0.7)">{l}</text>
                    <line x1={PAD.left} x2={W - PAD.right} y1={yScale(v)} y2={yScale(v)}
                        stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                </g>
            ))}

            {/* Gradient area fill */}
            <path d={areaPath} fill="url(#chart-area-grad)" />

            {/* Line */}
            <polyline points={points} fill="none"
                stroke="url(#chart-line-grad)" strokeWidth="2.5"
                strokeLinejoin="round" strokeLinecap="round" />

            {/* Data points + X labels + tooltips */}
            {data.map((d, i) => (
                <g key={i}>
                    {/* X-axis label */}
                    <text x={xScale(i)} y={H - 4} textAnchor="middle"
                        fontSize="10" fill="rgba(148,163,184,0.6)">{d.day}</text>

                    {/* Dot */}
                    <circle cx={xScale(i)} cy={yScale(d.averageScore)} r="4"
                        fill={scoreColor(d.averageScore)} stroke="#0a0a0f" strokeWidth="1.5" />

                    {/* Invisible larger hit area + tooltip */}
                    <g className="chartDotGroup">
                        <circle cx={xScale(i)} cy={yScale(d.averageScore)} r="10"
                            fill="transparent" />
                        {d.averageScore !== 0 && (
                            <g>
                                <rect
                                    x={xScale(i) - 18} y={yScale(d.averageScore) - 26}
                                    width="36" height="18" rx="4"
                                    fill="rgba(20,20,28,0.92)" stroke="rgba(168,85,247,0.35)" strokeWidth="1"
                                    className="chartTooltipBox"
                                />
                                <text x={xScale(i)} y={yScale(d.averageScore) - 13}
                                    textAnchor="middle" fontSize="10" fill="#e2e8f0"
                                    className="chartTooltipText">
                                    {d.averageScore > 0 ? '+' : ''}{d.averageScore.toFixed(2)}
                                </text>
                            </g>
                        )}
                    </g>
                </g>
            ))}
        </svg>
    );
}

// ─── 90-day Mood Heatmap (GitHub-style calendar) ───────────────────────────
interface HeatDay { date: string; score: number | null; }

function buildHeatmapDays(): HeatDay[] {
    const days: HeatDay[] = [];
    const today = new Date();
    for (let i = 89; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        days.push({ date: d.toISOString().slice(0, 10), score: null });
    }
    return days;
}

function heatColor(score: number | null): string {
    if (score === null) return 'rgba(255,255,255,0.05)';
    if (score > 0.5) return '#10b981';   // very positive
    if (score > 0.2) return '#3b82f6';   // positive
    if (score > -0.2) return '#8b5cf6';   // neutral
    if (score > -0.5) return '#f59e0b';   // slightly low
    return '#ef4444';                      // struggling
}

function MoodHeatmap({ weeklyData }: { weeklyData: DayTrend[] | undefined }) {
    // Build 90 empty days and fill in what we know from weeklyData
    const days = buildHeatmapDays();

    // Map from day-of-week name to score for the current week
    const dayNameMap: Record<string, number> = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    weeklyData?.forEach(d => { dayNameMap[d.day] = d.averageScore; });

    // Fill scores: last 7 days match weekly trend day names
    for (let i = 0; i < Math.min(7, days.length); i++) {
        const day = days[days.length - 7 + i];
        const dt = new Date(day.date + 'T00:00:00');
        const name = dayNames[dt.getDay()];
        if (dayNameMap[name] !== undefined) day.score = dayNameMap[name];
    }

    // Split into weeks (columns of 7)
    const weeks: HeatDay[][] = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

    const CELL = 13, GAP = 3;
    const totalW = weeks.length * (CELL + GAP);

    return (
        <section style={{
            padding: '1.5rem',
            gridColumn: '1 / -1',
            background: 'rgba(20, 25, 35, 0.4)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.03)',
            borderRadius: '1rem',
            boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>90-Day Mood Calendar</h3>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.72rem', color: 'rgba(148,163,184,0.7)' }}>
                    <span>Low</span>
                    {['#ef4444', '#f59e0b', '#8b5cf6', '#3b82f6', '#10b981'].map(c => (
                        <span key={c} style={{ width: 11, height: 11, background: c, borderRadius: 3, display: 'inline-block' }} />
                    ))}
                    <span>High</span>
                </div>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'flex-start', overflowX: 'auto' }}>
                {/* Day-of-week labels */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, paddingTop: 0 }}>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                        <div key={i} style={{ width: 12, height: CELL, fontSize: 9, color: 'rgba(148,163,184,0.5)', lineHeight: `${CELL}px`, textAlign: 'center' }}>{d}</div>
                    ))}
                </div>
                {/* Weeks */}
                {weeks.map((week, wi) => (
                    <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
                        {week.map((day, di) => (
                            <div
                                key={di}
                                title={`${day.date}: ${day.score !== null ? (day.score > 0 ? '+' : '') + day.score.toFixed(2) : 'no data'}`}
                                style={{
                                    width: CELL, height: CELL,
                                    background: heatColor(day.score),
                                    borderRadius: 3,
                                    cursor: day.score !== null ? 'pointer' : 'default',
                                    transition: 'opacity 0.15s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
                                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                            />
                        ))}
                    </div>
                ))}
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.72rem', color: 'rgba(100,116,139,0.6)' }}>
                Last 90 days · Only days with sessions are coloured
            </div>
        </section>
    );
}

// Score to sentiment label
function getSentimentLabel(score: number): { label: string; color: string; emoji: string } {
    if (score > 0.5) return { label: 'Very Positive', color: '#10b981', emoji: '😊' };
    if (score > 0.2) return { label: 'Positive', color: '#3b82f6', emoji: '🙂' };
    if (score > -0.2) return { label: 'Neutral', color: '#8b5cf6', emoji: '😐' };
    if (score > -0.5) return { label: 'Slightly Low', color: '#f59e0b', emoji: '😔' };
    return { label: 'Needs Attention', color: '#ef4444', emoji: '😢' };
}

export default function DashboardPage() {
    const [user, setUser] = useState<User | null>(null);
    const [trends, setTrends] = useState<Trends | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [insightsLoading, setInsightsLoading] = useState(false);
    const [selectedMood, setSelectedMood] = useState<string | null>(null);
    const [moodSaved, setMoodSaved] = useState(false);
    const [moodError, setMoodError] = useState(false);
    const [timerSeconds, setTimerSeconds] = useState(300);
    const [timerDuration, setTimerDuration] = useState(300);
    const [timerActive, setTimerActive] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'insights'>('overview');
    const [showOnboarding, setShowOnboarding] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fire auth + trends in parallel — eliminates the sequential waterfall
                const [authRes, trendsRes] = await Promise.all([
                    fetch('/api/auth/me'),
                    fetch('/api/trends'),
                ]);

                if (!authRes.ok) {
                    router.push('/auth');
                    return;
                }

                const [authData, trendsData] = await Promise.all([
                    authRes.json(),
                    trendsRes.ok ? trendsRes.json() : Promise.resolve(null),
                ]);

                setUser(authData.user);

                if (trendsData) {
                    setTrends(trendsData.trends);
                }

                // Show onboarding ONLY for brand-new signups
                const isNewUser = localStorage.getItem('mindmitra_new_user');
                if (isNewUser) {
                    localStorage.removeItem('mindmitra_new_user');
                    localStorage.setItem('mindmitra_onboarding_complete', 'false');
                    setShowOnboarding(true);
                }
            } catch {
                router.push('/auth');
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [router]);

    // Lazy-load AI insights AFTER the dashboard is visible (non-blocking)
    useEffect(() => {
        if (isLoading || !user) return; // wait until page is shown
        const fetchInsights = async () => {
            setInsightsLoading(true);
            try {
                const res = await fetch('/api/trends', { method: 'POST' });
                if (res.ok) {
                    const data = await res.json();
                    if (data.insights?.length) {
                        setTrends(prev => prev ? { ...prev, insights: data.insights } : prev);
                    }
                }
            } catch {
                // silently fail — static insights already shown
            } finally {
                setInsightsLoading(false);
            }
        };
        fetchInsights();
    }, [isLoading, user]);

    const handleOnboardingComplete = () => {
        localStorage.setItem('mindmitra_onboarding_complete', 'true');
        setShowOnboarding(false);
    };

    // Bug 2.2: reset timer to selected duration when it completes
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;

        if (timerActive && timerSeconds > 0) {
            interval = setInterval(() => {
                setTimerSeconds(prev => prev - 1);
            }, 1000);
        } else if (timerSeconds === 0) {
            setTimerActive(false);
            // Small delay so user sees 0:00 briefly before reset
            setTimeout(() => setTimerSeconds(timerDuration), 1500);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [timerActive, timerSeconds, timerDuration]);

    // Bug 2.1: actually persist the mood check-in to /api/mood
    const handleMoodSelect = async (mood: string) => {
        setSelectedMood(mood);
        setMoodError(false);
        try {
            const res = await fetch('/api/mood', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mood }),
            });
            if (res.ok) {
                setMoodSaved(true);
                setTimeout(() => setMoodSaved(false), 2500);
            } else {
                setMoodError(true);
                setTimeout(() => setMoodError(false), 3000);
            }
        } catch {
            setMoodError(true);
            setTimeout(() => setMoodError(false), 3000);
        }
    };

    const formatTimer = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const timerPresets = [
        { label: '3 min', seconds: 180 },
        { label: '5 min', seconds: 300 },
        { label: '10 min', seconds: 600 },
    ];

    // Bug 2.2: update both active timer and stored duration when picking a preset
    const handlePresetSelect = (seconds: number) => {
        setTimerSeconds(seconds);
        setTimerDuration(seconds);
    };

    // Chart data with defaults
    const chartData = trends?.weeklyMoodTrend?.length
        ? trends.weeklyMoodTrend
        : [
            { day: 'Mon', averageScore: 0 },
            { day: 'Tue', averageScore: 0 },
            { day: 'Wed', averageScore: 0 },
            { day: 'Thu', averageScore: 0 },
            { day: 'Fri', averageScore: 0 },
            { day: 'Sat', averageScore: 0 },
            { day: 'Sun', averageScore: 0 },
        ];

    const sentimentInfo = getSentimentLabel(trends?.averageSentiment ?? 0);

    if (isLoading) {
        return (
            <main className={styles.main}>
                <div className={styles.loading}>
                    <div className={styles.loadingSpinner} />
                    <p>Loading your dashboard...</p>
                </div>
            </main>
        );
    }

    return (
        <main className={styles.main}>
            {/* Onboarding Overlay */}
            {showOnboarding && user && (
                <Onboarding
                    username={user.username}
                    onComplete={handleOnboardingComplete}
                />
            )}

            <div className={styles.container}>
                {/* Ambient dynamic background gradient */}
                <div style={{
                    position: 'fixed', top: '-20%', left: '-10%', width: '120%', height: '120%', zIndex: -1,
                    background: 'radial-gradient(circle at 50% 10%, rgba(30, 36, 50, 1) 0%, rgba(10, 12, 16, 1) 70%)',
                    pointerEvents: 'none'
                }} />
                {/* ─── Header ─── */}
                <header className={styles.header}>
                    <div className={styles.headerLeft}>
                        <h1>{getGreeting()}, <span className="gradient-text">{user?.username || 'Friend'}</span></h1>
                        <p className={styles.headerSubtitle}>
                            {selectedMood === 'great' || selectedMood === 'good'
                                ? "You're doing well today — keep that energy going 🌟"
                                : selectedMood === 'struggling' || selectedMood === 'low'
                                    ? "It's okay to have tough days. I'm here with you 💙"
                                    : selectedMood === 'okay'
                                        ? 'A steady day — small steps forward count 🌿'
                                        : "How are you feeling today? Let's check in."}
                        </p>
                    </div>
                    <div className={styles.headerRight}>
                        {trends && trends.streak > 0 && (
                            <div className={styles.streakBadge}>
                                🔥 <span>{trends.streak} day streak</span>
                            </div>
                        )}
                        <div className={styles.dateLabel}>
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                        </div>
                    </div>
                </header>

                {/* ─── Quick Stats ─── */}
                <section className={styles.statsRow}>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                            </svg>
                        </div>
                        <div>
                            <span className={styles.statValue}>{trends?.totalSessions ?? 0}</span>
                            <span className={styles.statLabel}>Total Sessions</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: `${sentimentInfo.color}15`, color: sentimentInfo.color }}>
                            <span style={{ fontSize: '1.25rem' }}>{sentimentInfo.emoji}</span>
                        </div>
                        <div>
                            <span className={styles.statValue} style={{ color: sentimentInfo.color }}>{sentimentInfo.label}</span>
                            <span className={styles.statLabel}>Overall Mood</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                                <polyline points="17 6 23 6 23 12" />
                            </svg>
                        </div>
                        <div>
                            <span className={styles.statValue}>{trends?.emotionDistribution?.length ?? 0}</span>
                            <span className={styles.statLabel}>Emotions Tracked</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon} style={{ background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z" />
                            </svg>
                        </div>
                        <div>
                            <span className={styles.statValue}>{trends?.streak ?? 0}</span>
                            <span className={styles.statLabel}>Day Streak</span>
                        </div>
                    </div>
                </section>

                {/* ─── Mood Check-In ─── */}
                <section className={styles.moodCard} style={{
                    background: 'rgba(20, 25, 35, 0.4)',
                    backdropFilter: 'blur(24px)',
                    border: '1px solid rgba(255,255,255,0.03)',
                    borderRadius: '1rem',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                }}>
                    <div className={styles.moodCardHeader}>
                        <h2>How are you feeling right now?</h2>
                        {moodSaved && (
                            <span className={styles.moodSavedBadge}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                                Mood recorded
                            </span>
                        )}
                        {moodError && (
                            <span style={{ color: '#ef4444', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />
                                </svg>
                                Could not save — are you logged in?
                            </span>
                        )}
                    </div>
                    <div className={styles.moodSelector}>
                        {moodOptions.map(mood => (
                            <button
                                key={mood.value}
                                className={`${styles.moodBtn} ${selectedMood === mood.value ? styles.selected : ''}`}
                                onClick={() => handleMoodSelect(mood.value)}
                                style={{ '--mood-color': mood.color } as React.CSSProperties}
                            >
                                <span className={styles.moodEmojiContainer}>
                                    <span className={styles.moodEmojiDefault}>{mood.defaultEmoji}</span>
                                    <span className={styles.moodEmojiHover}>{mood.hoverEmoji}</span>
                                </span>
                                <span>{mood.label}</span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* ─── Tab Navigation ─── */}
                <div className={styles.tabNav}>
                    <button
                        className={`${styles.tab} ${activeTab === 'overview' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="7" height="7" />
                            <rect x="14" y="3" width="7" height="7" />
                            <rect x="14" y="14" width="7" height="7" />
                            <rect x="3" y="14" width="7" height="7" />
                        </svg>
                        Overview
                    </button>
                    <button
                        className={`${styles.tab} ${activeTab === 'insights' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('insights')}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="16" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        Insights
                    </button>
                </div>

                {/* ─── 90-day Heatmap (full width, above the grid) ─── */}
                {activeTab === 'overview' && (
                    <div style={{ marginBottom: '1.25rem' }}>
                        <MoodHeatmap weeklyData={trends?.weeklyMoodTrend} />
                    </div>
                )}

                {/* ─── Overview Tab ─── */}
                {activeTab === 'overview' && (
                    <div className={styles.grid}>
                        {/* Weekly Mood Chart — SVG line chart */}
                        <section
                            style={{
                                padding: '1.5rem',
                                background: 'rgba(20, 25, 35, 0.4)',
                                backdropFilter: 'blur(16px)',
                                border: '1px solid rgba(255,255,255,0.03)',
                                borderRadius: '1rem',
                                boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                            }}>
                            <div className={styles.cardHeader}>
                                <h3>Weekly Mood Trend</h3>
                                <span className={styles.cardBadge}>Last 7 days</span>
                            </div>
                            <div style={{ padding: '0.5rem 0.25rem 0' }}>
                                <MoodLineChart data={chartData} />
                            </div>
                            {!trends?.weeklyMoodTrend?.length && (
                                <p className={styles.chartEmpty}>
                                    Start a chat or video session to see your mood trends here
                                </p>
                            )}
                        </section>

                        {/* Emotion Distribution */}
                        <section style={{
                            padding: '1.5rem',
                            background: 'rgba(20, 25, 35, 0.4)',
                            backdropFilter: 'blur(16px)',
                            border: '1px solid rgba(255,255,255,0.03)',
                            borderRadius: '1rem',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                        }}>
                            <div className={styles.cardHeader}>
                                <h3>Emotion Distribution</h3>
                                <span className={styles.cardBadge}>This week</span>
                            </div>
                            {trends?.emotionDistribution && trends.emotionDistribution.length > 0 ? (
                                <div className={styles.distList}>
                                    {trends.emotionDistribution
                                        .sort((a, b) => b.percentage - a.percentage)
                                        .map((item, idx) => (
                                            <div key={idx} className={styles.distRow}>
                                                <span className={styles.distEmotionLabel}>
                                                    {item.emotion.charAt(0).toUpperCase() + item.emotion.slice(1)}
                                                </span>
                                                <div className={styles.distBarContainer}>
                                                    <div
                                                        className={styles.distBar}
                                                        style={{
                                                            width: `${item.percentage}%`,
                                                            background: emotionColors[item.emotion] || '#8b5cf6',
                                                        }}
                                                    />
                                                </div>
                                                <span className={styles.distPercent}>{Math.round(item.percentage)}%</span>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className={styles.emptyState}>
                                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#4b5563" strokeWidth="1.5">
                                        <circle cx="12" cy="12" r="10" />
                                        <path d="M8 15h8M9 9h.01M15 9h.01" strokeLinecap="round" />
                                    </svg>
                                    <p>No emotion data yet. Complete a session to see distribution.</p>
                                </div>
                            )}
                        </section>

                        {/* Express Yourself — Focus Cards (full-width) */}
                        <section className={`glass-card ${styles.focusSection}`}>
                            <div className={styles.cardHeader}>
                                <h3>Express Yourself</h3>
                                <span className={styles.cardBadge}>Hover to explore</span>
                            </div>
                            <FocusCards cards={focusCards} />
                        </section>

                        {/* Suggested for Today */}
                        <section style={{
                            padding: '1.5rem',
                            background: 'rgba(20, 25, 35, 0.4)',
                            backdropFilter: 'blur(16px)',
                            border: '1px solid rgba(255,255,255,0.03)',
                            borderRadius: '1rem',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                        }}>
                            <div className={styles.cardHeader}>
                                <h3>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                    </svg>
                                    Suggested for Today
                                </h3>
                                <span className={styles.cardBadge}>Based on your mood</span>
                            </div>
                            <div className={styles.suggestedRow}>
                                {getSuggestedActivities(selectedMood, trends?.averageSentiment ?? 0).map((act, i) => (
                                    <Link key={i} href={act.href} className={styles.suggestedItem}>
                                        <div className={styles.suggestedEmoji}
                                            style={{ background: `${act.color}18`, border: `1px solid ${act.color}33` }}>
                                            {act.emoji}
                                        </div>
                                        <div className={styles.suggestedText}>
                                            <strong>{act.title}</strong>
                                            <span>{act.sub}</span>
                                        </div>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={styles.suggestedArrow}>
                                            <path d="M9 18l6-6-6-6" />
                                        </svg>
                                    </Link>
                                ))}
                            </div>
                        </section>

                        {/* Quick Activities Row */}
                        <section
                            style={{
                                padding: '1.5rem',
                                background: 'rgba(20, 25, 35, 0.4)',
                                backdropFilter: 'blur(16px)',
                                border: '1px solid rgba(255,255,255,0.03)',
                                borderRadius: '1rem',
                                boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                            }}>
                            <div className={styles.cardHeader}>
                                <h3>Quick Activities</h3>
                            </div>
                            <div className={styles.activitiesRow}>
                                {[
                                    { emoji: '🌬️', label: 'Breathe', href: '#breathe', color: '#3b82f6' },
                                    { emoji: '🧘', label: 'Meditate', href: '#breathe', color: '#8b5cf6' },
                                    { emoji: '📓', label: 'Journal', href: '/journal/new', color: '#10b981' },
                                    { emoji: '🎙️', label: 'Voice', href: '/express/voice', color: '#ec4899' },
                                    { emoji: '💬', label: 'Chat', href: '/express/chat', color: '#a855f7' },
                                ].map(act => (
                                    <Link key={act.label} href={act.href}
                                        className={styles.activityPill}
                                        style={{ '--act-color': act.color } as React.CSSProperties}>
                                        <span className={styles.activityEmoji}>{act.emoji}</span>
                                        <span>{act.label}</span>
                                    </Link>
                                ))}
                            </div>
                        </section>



                    </div>
                )}

                {/* ─── Insights Tab ─── */}
                {activeTab === 'insights' && (
                    <div className={styles.insightsGrid}>
                        {/* AI Insights */}
                        <section style={{
                            padding: '1.5rem',
                            background: 'rgba(20, 25, 35, 0.4)',
                            backdropFilter: 'blur(16px)',
                            border: '1px solid rgba(255,255,255,0.03)',
                            borderRadius: '1rem',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                        }}>
                            <div className={styles.cardHeader}>
                                <h3>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                                        <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                        <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
                                    </svg>
                                    Personal Insights
                                </h3>
                                {insightsLoading && (
                                    <span style={{ fontSize: '0.72rem', color: 'rgba(168,85,247,0.7)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#a855f7', display: 'inline-block', animation: 'pulse 1.2s ease-in-out infinite' }} />
                                        AI generating…
                                    </span>
                                )}
                            </div>
                            <div className={styles.insightsList}>
                                {(trends?.insights || [
                                    '📊 Keep checking in to build your personalized insights over time.',
                                    '🌟 Regular sessions help us understand your patterns better.',
                                ]).map((insight, idx) => (
                                    <div key={idx} className={styles.insightItem}>
                                        <p>{insight}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Quick Tips */}
                        <section style={{
                            padding: '1.5rem',
                            background: 'rgba(20, 25, 35, 0.4)',
                            backdropFilter: 'blur(16px)',
                            border: '1px solid rgba(255,255,255,0.03)',
                            borderRadius: '1rem',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                        }}>
                            <div className={styles.cardHeader}>
                                <h3>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2">
                                        <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                    </svg>
                                    Wellness Tips
                                </h3>
                            </div>
                            <div className={styles.tipsList}>
                                <div className={styles.tipItem}>
                                    <span className={styles.tipIcon}>🧘</span>
                                    <div>
                                        <strong>Practice Mindfulness</strong>
                                        <p>Even 5 minutes of focused breathing can reduce stress and improve mood.</p>
                                    </div>
                                </div>
                                <div className={styles.tipItem}>
                                    <span className={styles.tipIcon}>🌙</span>
                                    <div>
                                        <strong>Sleep Hygiene</strong>
                                        <p>Consistent sleep schedules improve emotional resilience and clarity.</p>
                                    </div>
                                </div>
                                <div className={styles.tipItem}>
                                    <span className={styles.tipIcon}>💬</span>
                                    <div>
                                        <strong>Express Yourself</strong>
                                        <p>Regular emotional check-ins help identify patterns early.</p>
                                    </div>
                                </div>
                                <div className={styles.tipItem}>
                                    <span className={styles.tipIcon}>🏃</span>
                                    <div>
                                        <strong>Stay Active</strong>
                                        <p>Physical activity releases endorphins — even a short walk counts.</p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {/* ─── Support Banner ─── */}
                <section className={`glass-card ${styles.supportBanner}`}>
                    <div className={styles.supportContent}>
                        <div className={styles.supportIcon}>
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                            </svg>
                        </div>
                        <div>
                            <h3>Need immediate support?</h3>
                            <p>You&apos;re not alone. Professional help is available 24/7. India: iCALL 9152987821 | Vandrevala Foundation 1860-2662-345</p>
                        </div>
                    </div>
                    <a href="tel:9152987821" className={`btn-ghost ${styles.supportBtn}`}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                        </svg>
                        Get Help Now
                    </a>
                </section>
            </div>
        </main>
    );
}
