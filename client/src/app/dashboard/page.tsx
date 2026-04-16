'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import Onboarding from '@/components/Onboarding';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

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
    monthlyMoodTrend?: DayTrend[];
    emotionDistribution: EmotionDist[];
    averageSentiment: number;
    totalSessions: number;
    streak: number;
    insights: string[];
}

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

function getSentimentLabel(score: number): { label: string; color: string; emoji: string } {
    if (score > 0.5) return { label: 'Very Positive', color: '#10b981', emoji: '😊' };
    if (score > 0.2) return { label: 'Positive', color: '#3b82f6', emoji: '🙂' };
    if (score > -0.2) return { label: 'Neutral', color: '#a855f7', emoji: '😐' };
    if (score > -0.5) return { label: 'Slightly Low', color: '#f59e0b', emoji: '😔' };
    return { label: 'Needs Attention', color: '#ef4444', emoji: '😢' };
}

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

const moodOptions = [
    { value: 'great', label: 'Great', defaultEmoji: '😊', hoverEmoji: '🤩', color: '#10b981' },
    { value: 'good', label: 'Good', defaultEmoji: '🙂', hoverEmoji: '🥰', color: '#3b82f6' },
    { value: 'okay', label: 'Okay', defaultEmoji: '😐', hoverEmoji: '🤔', color: '#8b5cf6' },
    { value: 'low', label: 'Low', defaultEmoji: '😔', hoverEmoji: '🥺', color: '#f59e0b' },
    { value: 'struggling', label: 'Struggling', defaultEmoji: '😢', hoverEmoji: '😭', color: '#ef4444' },
];

// ─── Activity Bar Chart ───────────────────────────────────────────────────────
function ActivityChart({ data }: { data: DayTrend[] }) {
    const maxVal = Math.max(...data.map(d => Math.abs(d.averageScore)), 0.01);
    const maxHeight = 192; // px — matches h-48 equivalent
    return (
        <div className={styles.chartBars}>
            {data.map((d, i) => {
                const heightPct = Math.max((Math.abs(d.averageScore) / maxVal) * 100, 4);
                const isHighest = Math.abs(d.averageScore) === maxVal;
                const hasData = d.averageScore !== 0;
                return (
                    <div key={i} className={styles.chartBarCol}>
                        <div className={styles.chartBarWrapper}>
                            <div
                                className={`${styles.chartBar} ${isHighest && hasData ? styles.chartBarPeak : ''} ${!hasData ? styles.chartBarEmpty : ''}`}
                                style={{ height: `${heightPct}%` }}
                                title={`${d.day}: ${d.averageScore > 0 ? '+' : ''}${d.averageScore.toFixed(2)}`}
                            />
                        </div>
                        <span className={`${styles.chartLabel} ${isHighest && hasData ? styles.chartLabelPeak : ''}`}>
                            {data.length > 7 ? (d.day.split(' ')[1] || d.day) : d.day.toUpperCase().slice(0, 3)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

// ─── Sidebar Nav ─────────────────────────────────────────────────────────────
const sideNavItems = [
    { icon: 'dashboard', label: 'Overview', href: '/dashboard', active: true },
    { icon: 'chat', label: 'Chat', href: '/express/chat' },
    { icon: 'mic', label: 'Voice', href: '/express/voice' },
    { icon: 'videocam', label: 'Video', href: '/express/video' },
    { icon: 'insights', label: 'Insights', href: '#insights' },
];

export default function DashboardPage() {
    const [user, setUser] = useState<User | null>(null);
    const [trends, setTrends] = useState<Trends | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [insightsLoading, setInsightsLoading] = useState(false);
    const [selectedMood, setSelectedMood] = useState<string | null>(null);
    const [moodSaved, setMoodSaved] = useState(false);
    const [moodError, setMoodError] = useState(false);
    const [timerSeconds, setTimerSeconds] = useState(1440); // 24 mins = 1440s
    const [timerDuration, setTimerDuration] = useState(1440);
    const [timerActive, setTimerActive] = useState(false);
    const [chartView, setChartView] = useState<'7' | '30'>('7');
    const [showOnboarding, setShowOnboarding] = useState(false);
    const [activeNav, setActiveNav] = useState<string>('Overview');
    const router = useRouter();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [authRes, trendsRes] = await Promise.all([
                    fetch('/api/auth/me'),
                    fetch('/api/trends'),
                ]);
                if (!authRes.ok) { router.push('/auth'); return; }
                const [authData, trendsData] = await Promise.all([
                    authRes.json(),
                    trendsRes.ok ? trendsRes.json() : Promise.resolve(null),
                ]);
                setUser(authData.user);
                if (trendsData) setTrends(trendsData.trends);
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

    useEffect(() => {
        if (isLoading || !user) return;
        const fetchInsights = async () => {
            setInsightsLoading(true);
            try {
                const res = await fetch('/api/trends', { method: 'POST' });
                if (res.ok) {
                    const data = await res.json();
                    if (data.insights?.length)
                        setTrends(prev => prev ? { ...prev, insights: data.insights } : prev);
                }
            } catch { /* silent */ } finally {
                setInsightsLoading(false);
            }
        };
        fetchInsights();
    }, [isLoading, user]);

    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (timerActive && timerSeconds > 0) {
            interval = setInterval(() => setTimerSeconds(prev => prev - 1), 1000);
        } else if (timerSeconds === 0) {
            setTimerActive(false);
            setTimeout(() => setTimerSeconds(timerDuration), 1500);
        }
        return () => { if (interval) clearInterval(interval); };
    }, [timerActive, timerSeconds, timerDuration]);

    const handleOnboardingComplete = () => {
        localStorage.setItem('mindmitra_onboarding_complete', 'true');
        setShowOnboarding(false);
    };

    const handleMoodSelect = async (mood: string) => {
        setSelectedMood(mood);
        setMoodError(false);
        try {
            const res = await fetch('/api/mood', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mood }),
            });
            if (res.ok) { setMoodSaved(true); setTimeout(() => setMoodSaved(false), 2500); }
            else { setMoodError(true); setTimeout(() => setMoodError(false), 3000); }
        } catch {
            setMoodError(true); setTimeout(() => setMoodError(false), 3000);
        }
    };

    const formatTimer = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleExportData = async () => {
        const element = document.querySelector(`.${styles.container}`) as HTMLElement;
        if (!element) return;
        
        try {
            const canvas = await html2canvas(element, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            let position = 0;
            const pageHeight = pdf.internal.pageSize.getHeight();
            
            // Handle multi-page PDF safely if the dashboard is very tall
            if (pdfHeight > pageHeight) {
                while (position < pdfHeight) {
                    pdf.addImage(imgData, 'PNG', 0, position === 0 ? 0 : -position, pdfWidth, pdfHeight);
                    position += pageHeight;
                    if (position < pdfHeight) pdf.addPage();
                }
            } else {
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            }
            
            pdf.save("mindmitra_report.pdf");
        } catch (error) {
            console.error("Error generating PDF:", error);
        }
    };

    const defaultChartData = [
        { day: 'Mon', averageScore: 0.2 },
        { day: 'Tue', averageScore: 0.45 },
        { day: 'Wed', averageScore: 0.8 },
        { day: 'Thu', averageScore: 0.5 },
        { day: 'Fri', averageScore: 0.3 },
        { day: 'Sat', averageScore: 0.1 },
        { day: 'Sun', averageScore: 0.15 },
    ];
    let chartData = defaultChartData;
    if (chartView === '7' && trends?.weeklyMoodTrend?.length) {
        // Find existing days, merge into default pattern so it always stays 7 bars
        const userDays = new Map(trends.weeklyMoodTrend.map(d => [d.day.substring(0,3).toLowerCase(), d.averageScore]));
        chartData = defaultChartData.map(d => ({
            day: d.day,
            averageScore: userDays.get(d.day.toLowerCase()) ?? 0
        }));
    } else if (chartView === '30' && trends?.monthlyMoodTrend?.length) {
        chartData = trends.monthlyMoodTrend;
    } else if (chartView === '30') {
        const now = new Date();
        chartData = Array.from({length: 30}).map((_, i) => {
            const d = new Date(now.getTime() - (29 - i) * 24 * 60 * 60 * 1000);
            return { day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), averageScore: 0 };
        });
    }

    const sentimentInfo = getSentimentLabel(trends?.averageSentiment ?? 0.2);
    const timerProgress = ((timerDuration - timerSeconds) / timerDuration) * 100;

    if (isLoading) {
        return (
            <div className={styles.loadingScreen}>
                <div className={styles.loadingSpinner} />
                <p className={styles.loadingText}>Loading your sanctuary…</p>
                <p className={styles.loadingSubtext}>Preparing your mindful space</p>
            </div>
        );
    }

    return (
        <div className={styles.layout}>
            {showOnboarding && user && (
                <Onboarding username={user.username} onComplete={handleOnboardingComplete} />
            )}

            {/* ── Ambient blobs ── */}
            <div className={styles.blobTopRight} aria-hidden="true" />
            <div className={styles.blobBottomLeft} aria-hidden="true" />

            {/* ══════════════ SIDEBAR ══════════════ */}
            <aside className={styles.sidebar}>
                <nav className={styles.sidebarNav}>
                    {sideNavItems.map(item => (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={`${styles.sideNavItem} ${activeNav === item.label ? styles.sideNavItemActive : ''}`}
                            onClick={() => setActiveNav(item.label)}
                        >
                            <span className="material-symbols-outlined">{item.icon}</span>
                            <span>{item.label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Sidebar bottom: user info */}
                {user && (
                    <div className={styles.sidebarUser}>
                        <div className={styles.sidebarUserAvatar}>
                            {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div className={styles.sidebarUserInfo}>
                            <p className={styles.sidebarUserName}>{user.username}</p>
                            <p className={styles.sidebarUserRole}>Premium Care</p>
                        </div>
                    </div>
                )}
            </aside>

            {/* ══════════════ MAIN CONTENT ══════════════ */}
            <main className={styles.main}>
                <div className={styles.container}>

                    {/* ─── HERO SECTION ─── */}
                    <section className={styles.heroSection} id="overview">
                        <div className={styles.heroLeft}>
                            <span className={styles.heroLabel}>Personal Observatory</span>
                            <h1 className={styles.heroTitle}>
                                Your Mindful <br />
                                <span className={styles.heroTitleGradient}>Reflections</span>
                            </h1>
                            <p className={styles.heroSubtitle}>
                                {selectedMood === 'great' || selectedMood === 'good'
                                    ? "You're doing wonderfully — keep that energy going ✨"
                                    : selectedMood === 'struggling' || selectedMood === 'low'
                                        ? "It's okay to have tough days. Your sanctuary is here 💙"
                                        : selectedMood === 'okay'
                                            ? 'A steady day — small steps forward count 🌿'
                                            : `${getGreeting()}, ${user?.username || 'Friend'}. How are you feeling?`}
                            </p>
                            <div className={styles.heroDate}>
                                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                            </div>
                        </div>

                        {/* Active Session Timer Card */}
                        <div className={styles.sessionCard}>
                            <div className={styles.sessionCardHeader}>
                                <div>
                                    <h3 className={styles.sessionCardTitle}>Peaceful Reflection</h3>
                                    <p className={styles.sessionCardSub}>Active Session</p>
                                </div>
                                <span className="material-symbols-outlined" style={{ color: '#A855F7', fontSize: '2rem' }}>timer</span>
                            </div>
                            <div className={styles.sessionTimerRow}>
                                <span className={styles.sessionTimerValue}>{formatTimer(timerSeconds)}</span>
                                <span className={styles.sessionTimerLabel}>mins left</span>
                            </div>
                            <div className={styles.sessionProgressTrack}>
                                <div className={styles.sessionProgressBar} style={{ width: `${timerProgress}%` }} />
                            </div>
                            <div className={styles.sessionTimerControls}>
                                {[{ label: '5 min', s: 300 }, { label: '15 min', s: 900 }, { label: '24 min', s: 1440 }].map(p => (
                                    <button
                                        key={p.s}
                                        className={`${styles.timerPresetBtn} ${timerDuration === p.s ? styles.timerPresetBtnActive : ''}`}
                                        onClick={() => { setTimerSeconds(p.s); setTimerDuration(p.s); setTimerActive(false); }}
                                    >{p.label}</button>
                                ))}
                                <button
                                    className={styles.timerToggleBtn}
                                    onClick={() => setTimerActive(a => !a)}
                                >
                                    {timerActive ? 'Pause' : 'Start'}
                                </button>
                            </div>
                        </div>
                    </section>

                    {/* ─── MONITORING GRID ─── */}
                    <section className={styles.monitoringGrid}>
                        {/* Card 1: State of Mind */}
                        <div className={styles.monitorCard} style={{ '--glow-color': 'rgba(168,85,247,0.1)' } as React.CSSProperties}>
                            <div className={styles.monitorCardGlow} />
                            <p className={styles.monitorCardLabel}>State of Mind</p>
                            <div className={styles.monitorCardMain}>
                                <h3 className={styles.monitorCardValue}>{sentimentInfo.label}</h3>
                                <span className="material-symbols-outlined" style={{ color: '#e9def4', fontSize: '2.5rem', fontVariationSettings: "'FILL' 1" }}>eco</span>
                            </div>
                            <div className={styles.monitorCardFooter}>
                                <span className={styles.pulseDot} />
                                <span className={styles.monitorCardFooterText}>Analyzed from your recent logs</span>
                            </div>
                        </div>

                        {/* Card 2: Assessment Accuracy */}
                        <div className={styles.monitorCard} style={{ '--glow-color': 'rgba(236,72,153,0.1)' } as React.CSSProperties}>
                            <div className={styles.monitorCardGlow} />
                            <p className={styles.monitorCardLabel}>Total Sessions</p>
                            <div className={styles.monitorCardMain}>
                                <h3 className={styles.monitorCardValue}>{trends?.totalSessions ?? 0}</h3>
                                <span className="material-symbols-outlined" style={{ color: '#ffafd3', fontSize: '2.5rem', fontVariationSettings: "'FILL' 1" }}>verified</span>
                            </div>
                            <div className={styles.monitorBarRow}>
                                <p className={styles.monitorBarLabel}>Current Streak</p>
                                <p className={styles.monitorBarLabel}>{trends?.streak ?? 0} days</p>
                            </div>
                            <div className={styles.monitorBarTrack}>
                                <div className={styles.monitorBarFill} style={{ width: `${Math.min((trends?.streak ?? 0) * 10, 100)}%`, background: 'linear-gradient(90deg, #ffafd3, #f472b6)', boxShadow: '0 0 8px rgba(255,175,211,0.6)' }} />
                            </div>
                        </div>
                    </section>

                    {/* ─── ACTIVITY + INSIGHT ROW ─── */}
                    <section className={styles.analysisRow} id="insights">
                        {/* Activity Chart */}
                        <div className={styles.chartCard}>
                            <div className={styles.chartCardHeader}>
                                <div>
                                    <h2 className={styles.chartCardTitle}>Activity Analysis</h2>
                                    <p className={styles.chartCardSub}>Weekly biometric variance</p>
                                </div>
                                <div className={styles.chartToggle}>
                                    <button
                                        className={`${styles.chartToggleBtn} ${chartView === '7' ? styles.chartToggleBtnActive : ''}`}
                                        onClick={() => setChartView('7')}
                                    >7 Days</button>
                                    <button
                                        className={`${styles.chartToggleBtn} ${chartView === '30' ? styles.chartToggleBtnActive : ''}`}
                                        onClick={() => setChartView('30')}
                                    >30 Days</button>
                                </div>
                            </div>
                            <ActivityChart data={chartData} />
                        </div>

                        {/* Insight of the Day */}
                        <div className={styles.insightCard}>
                            <span className="material-symbols-outlined" style={{ color: '#ec4899', fontSize: '2rem', marginBottom: '0.75rem', display: 'block' }}>psychology_alt</span>
                            <h3 className={styles.insightCardTitle}>Insight of the Day</h3>
                            {insightsLoading ? (
                                <div className={styles.insightLoading}>
                                    <span className={styles.insightDot} />
                                    AI generating insights…
                                </div>
                            ) : (
                                <p className={styles.insightCardBody}>
                                    {trends?.insights?.[0] ??
                                        'Your vocal resonance patterns show an 18% decrease in stress indicators compared to last Tuesday. Keep the same evening routine.'}
                                </p>
                            )}
                            {trends?.insights && trends.insights.length > 1 && (
                                <div className={styles.insightCardExtra}>
                                    {trends.insights.slice(1, 3).map((ins, i) => (
                                        <p key={i} className={styles.insightExtraItem}>{ins}</p>
                                    ))}
                                </div>
                            )}
                            <Link href="#insights" className={styles.insightViewBtn}>
                                <span>View Full Report</span>
                                <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>arrow_forward</span>
                            </Link>
                        </div>
                    </section>

                    {/* ─── SUGGESTED ACTIVITIES ─── */}
                    <section className={styles.suggestedSection}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2" style={{ display: 'inline', marginRight: '0.4rem' }}>
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                                Suggested for Today
                            </h2>
                        </div>
                        <div className={styles.suggestedGrid}>
                            {getSuggestedActivities(selectedMood, trends?.averageSentiment ?? 0).map((act, i) => (
                                <Link key={i} href={act.href} className={styles.suggestedItem}>
                                    <div className={styles.suggestedItemIcon} style={{ background: `${act.color}18`, border: `1px solid ${act.color}40` }}>
                                        <span style={{ fontSize: '1.3rem' }}>{act.emoji}</span>
                                    </div>
                                    <div className={styles.suggestedItemText}>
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

                    {/* ─── SECONDARY ACTIONS ─── */}
                    <section className={styles.actionsGrid}>
                        <Link href="/express/chat" className={styles.actionBtn}>
                            <div className={styles.actionBtnIcon} style={{ background: 'rgba(168,85,247,0.12)', color: '#A855F7' }}>
                                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>add_circle</span>
                            </div>
                            <span className={styles.actionBtnLabel}>New Session</span>
                        </Link>
                        <button className={styles.actionBtn}>
                            <div className={styles.actionBtnIcon} style={{ background: 'rgba(236,72,153,0.12)', color: '#ec4899' }}>
                                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>cloud_upload</span>
                            </div>
                            <span className={styles.actionBtnLabel}>Sync Biometrics</span>
                        </button>
                        <Link href="/dashboard/trends" className={styles.actionBtn}>
                            <div className={styles.actionBtnIcon} style={{ background: 'rgba(204,195,216,0.12)', color: '#ccc3d8' }}>
                                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>history</span>
                            </div>
                            <span className={styles.actionBtnLabel}>Session History</span>
                        </Link>
                        <button className={styles.actionBtn} onClick={handleExportData}>
                            <div className={styles.actionBtnIcon} style={{ background: 'rgba(148,163,184,0.1)', color: '#94a3b8' }}>
                                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>share</span>
                            </div>
                            <span className={styles.actionBtnLabel}>Export Data</span>
                        </button>
                    </section>

                    {/* ─── WELLNESS TIPS ─── */}
                    <section className={styles.tipsSection}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}>Wellness Tips</h2>
                        </div>
                        <div className={styles.tipsGrid}>
                            {[
                                { icon: '🧘', title: 'Practice Mindfulness', body: 'Even 5 minutes of focused breathing can reduce stress and improve mood.' },
                                { icon: '🌙', title: 'Sleep Hygiene', body: 'Consistent sleep schedules improve emotional resilience and clarity.' },
                                { icon: '💬', title: 'Express Yourself', body: 'Regular emotional check-ins help identify patterns early.' },
                                { icon: '🏃', title: 'Stay Active', body: 'Physical activity releases endorphins — even a short walk counts.' },
                            ].map((tip, i) => (
                                <div key={i} className={styles.tipCard}>
                                    <span className={styles.tipIcon}>{tip.icon}</span>
                                    <div>
                                        <strong className={styles.tipTitle}>{tip.title}</strong>
                                        <p className={styles.tipBody}>{tip.body}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* ─── SUPPORT BANNER ─── */}
                    <section className={styles.supportBanner} id="support">
                        <div className={styles.supportContent}>
                            <div className={styles.supportIcon}>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className={styles.supportTitle}>Need immediate support?</h3>
                                <p className={styles.supportBody}>
                                    You&apos;re not alone. Professional help is available 24/7.
                                    India: iCALL 9152987821 · Vandrevala Foundation 1860-2662-345
                                </p>
                            </div>
                        </div>
                        <a href="tel:9152987821" className={styles.supportBtn}>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                            </svg>
                            Get Help Now
                        </a>
                    </section>
                </div>

                {/* ─── FOOTER ─── */}
                <footer className={styles.footer}>
                    <p className={styles.footerCopy}>© 2024 Mind Mitra. All rights reserved.</p>
                    <div className={styles.footerLinks}>
                        <a href="#">Privacy Policy</a>
                        <a href="#">Terms of Service</a>
                        <a href="#support">Support</a>
                    </div>
                </footer>
            </main>
        </div>
    );
}
