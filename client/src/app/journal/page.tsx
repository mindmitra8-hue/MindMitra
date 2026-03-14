'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

// ── Types ─────────────────────────────────────────────────────────────────────
interface JournalEntry {
    id: string;
    title: string;
    snippet: string;
    content: string;
    mood: string;
    tags: string[];
    aiScanned: boolean;
    sentiment: number | null;
    createdAt: string;
    updatedAt: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const MOOD_META: Record<string, { emoji: string; label: string; color: string; bg: string }> = {
    great: { emoji: '😊', label: 'Great', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
    good: { emoji: '🙂', label: 'Good', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
    okay: { emoji: '😐', label: 'Okay', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
    low: { emoji: '😔', label: 'Low', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    struggling: { emoji: '😢', label: 'Struggling', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
    '': { emoji: '📝', label: 'No mood', color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
};

const MOOD_OPTIONS = ['great', 'good', 'okay', 'low', 'struggling'];

function formatDate(iso: string): string {
    const d = new Date(iso);
    const now = new Date();
    const days = Math.floor((now.getTime() - d.getTime()) / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return d.toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short',
        year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
}

// ── Delete Confirmation Modal ─────────────────────────────────────────────────
function DeleteModal({
    entry,
    onConfirm,
    onCancel,
    isDeleting,
}: {
    entry: JournalEntry;
    onConfirm: () => void;
    onCancel: () => void;
    isDeleting: boolean;
}) {
    return (
        <div className={styles.modalOverlay} onClick={onCancel}>
            <div className={styles.deleteModal} onClick={e => e.stopPropagation()}>
                <div className={styles.deleteIcon}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.8">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14H6L5 6" />
                        <path d="M10 11v6M14 11v6" />
                        <path d="M9 6V4h6v2" />
                    </svg>
                </div>
                <h3 className={styles.deleteTitle}>Delete this entry?</h3>
                <p className={styles.deleteBody}>
                    {entry.title
                        ? <><strong>&quot;{entry.title}&quot;</strong> will be permanently deleted.</>
                        : <>This entry will be permanently deleted.</>
                    }
                    {' '}This cannot be undone.
                </p>
                <div className={styles.deleteActions}>
                    <button className={styles.cancelBtn} onClick={onCancel} disabled={isDeleting}>
                        Keep it
                    </button>
                    <button className={styles.deleteConfirmBtn} onClick={onConfirm} disabled={isDeleting}>
                        {isDeleting
                            ? <><span className={styles.savingDot} /> Deleting…</>
                            : <>Delete</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── View Modal ────────────────────────────────────────────────────────────────
function ViewModal({
    entry,
    onClose,
    onEdit,
    onDeleteRequest,
}: {
    entry: JournalEntry;
    onClose: () => void;
    onEdit: () => void;
    onDeleteRequest: () => void;
}) {
    const meta = MOOD_META[entry.mood] ?? MOOD_META[''];
    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={`${styles.modal} ${styles.viewModal}`} onClick={e => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <div className={styles.viewMeta}>
                        <span className={styles.viewMoodBadge} style={{ background: meta.bg, color: meta.color }}>
                            {meta.emoji} {meta.label}
                        </span>
                        <span className={styles.viewDate}>{formatDate(entry.createdAt)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <button className={styles.iconBtn} onClick={onEdit} title="Edit">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                        </button>
                        <button className={`${styles.iconBtn} ${styles.iconBtnDanger}`} onClick={onDeleteRequest} title="Delete">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" />
                                <path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
                            </svg>
                        </button>
                        <button className={styles.modalClose} onClick={onClose} aria-label="Close">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    </div>
                </div>

                {entry.title && <h3 className={styles.viewTitle}>{entry.title}</h3>}
                <div className={styles.viewDivider} />
                <p className={styles.viewContent}>{entry.content}</p>

                {entry.aiScanned && entry.tags.length > 0 && (
                    <div className={styles.viewAiSection}>
                        <span className={styles.viewAiLabel}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
                            </svg>
                            AI noticed
                        </span>
                        <div className={styles.tagRow}>
                            {entry.tags.map(t => <span key={t} className={styles.tagPill}>#{t}</span>)}
                        </div>
                    </div>
                )}
                {!entry.aiScanned && (
                    <p className={styles.scanningBadge}>🔍 AI is reading your entry…</p>
                )}
            </div>
        </div>
    );
}

// ── Journal Card ──────────────────────────────────────────────────────────────
function JournalCard({ entry, onClick }: { entry: JournalEntry; onClick: () => void }) {
    const meta = MOOD_META[entry.mood] ?? MOOD_META[''];
    return (
        <button className={styles.card} onClick={onClick} type="button">
            <div className={styles.cardTop}>
                <span className={styles.cardMood} style={{ background: meta.bg, color: meta.color }}>
                    {meta.emoji}
                </span>
                <span className={styles.cardDate}>{formatDate(entry.createdAt)}</span>
            </div>
            {entry.title && <h3 className={styles.cardTitle}>{entry.title}</h3>}
            <p className={styles.cardSnippet}>{entry.snippet}</p>
            {entry.tags.length > 0 && (
                <div className={styles.cardTags}>
                    {entry.tags.slice(0, 3).map(t => (
                        <span key={t} className={styles.tagChip}>#{t}</span>
                    ))}
                </div>
            )}
            {!entry.aiScanned && (
                <span className={styles.cardScanningDot} title="AI is scanning…" />
            )}
        </button>
    );
}

// ── New Entry Card (the + tile) ───────────────────────────────────────────────
function NewCard() {
    return (
        <Link href="/journal/new" className={`${styles.card} ${styles.newCard}`} aria-label="Create new journal entry">
            <div className={styles.newCardIcon}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
            </div>
            <span className={styles.newCardLabel}>New Entry</span>
        </Link>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function JournalPage() {
    const router = useRouter();
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [viewTarget, setViewTarget] = useState<JournalEntry | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [filterMood, setFilterMood] = useState('');
    const [search, setSearch] = useState('');

    // Auth + load
    useEffect(() => {
        (async () => {
            const res = await fetch('/api/auth/me');
            if (!res.ok) { router.push('/auth'); return; }
            loadEntries();
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router]);

    // Poll for AI scan completion on un-scanned entries
    useEffect(() => {
        const unscanned = entries.filter(e => !e.aiScanned);
        if (unscanned.length === 0) return;
        const timer = setTimeout(() => loadEntries(), 5000);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entries]);

    async function loadEntries() {
        try {
            const res = await fetch('/api/journal');
            if (res.ok) {
                const data = await res.json();
                setEntries(data.entries ?? []);
            }
        } finally {
            setIsLoading(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/journal/${deleteTarget.id}`, { method: 'DELETE' });
            if (res.ok) {
                setEntries(prev => prev.filter(e => e.id !== deleteTarget.id));
                setViewTarget(null);
                setDeleteTarget(null);
            }
        } finally {
            setIsDeleting(false);
        }
    }

    // Filtered entries
    const filtered = entries.filter(e => {
        const moodOk = !filterMood || e.mood === filterMood;
        const searchOk = !search
            || e.title.toLowerCase().includes(search.toLowerCase())
            || e.content.toLowerCase().includes(search.toLowerCase());
        return moodOk && searchOk;
    });

    return (
        <main className={styles.main}>
            <div className={styles.container}>
                {/* ── Header ── */}
                <header className={styles.header}>
                    <div className={styles.headerLeft}>
                        <h1>
                            <span className={styles.headerIcon}>📔</span>
                            My <span className="gradient-text">Journal</span>
                        </h1>
                        <p className={styles.headerSub}>
                            Your private space — AI reads each entry to personalise your Mind Mitra experience.
                        </p>
                    </div>
                    <div className={styles.headerRight}>
                        <Link href="/journal/new" className={styles.newBtn}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                            New Entry
                        </Link>
                    </div>
                </header>

                {/* ── Filters ── */}
                <div className={styles.filtersRow}>
                    <div className={styles.searchBox}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search entries…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className={styles.searchInput}
                        />
                    </div>
                    <div className={styles.moodFilter}>
                        <button
                            className={`${styles.filterChip} ${filterMood === '' ? styles.filterChipActive : ''}`}
                            onClick={() => setFilterMood('')}
                        >All</button>
                        {MOOD_OPTIONS.map(m => {
                            const meta = MOOD_META[m];
                            return (
                                <button
                                    key={m}
                                    className={`${styles.filterChip} ${filterMood === m ? styles.filterChipActive : ''}`}
                                    style={filterMood === m ? { borderColor: meta.color, color: meta.color } as React.CSSProperties : {}}
                                    onClick={() => setFilterMood(prev => prev === m ? '' : m)}
                                >
                                    {meta.emoji}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── Grid ── */}
                {isLoading ? (
                    <div className={styles.loadingGrid}>
                        {[...Array(6)].map((_, i) => <div key={i} className={styles.skeletonCard} />)}
                    </div>
                ) : (
                    <div className={styles.grid}>
                        {/* Always show + card first — navigates to /journal/new */}
                        <NewCard />

                        {filtered.length === 0 && entries.length > 0 && (
                            <div className={styles.noResults}>No entries match your filter.</div>
                        )}

                        {filtered.map(entry => (
                            <JournalCard
                                key={entry.id}
                                entry={entry}
                                onClick={() => setViewTarget(entry)}
                            />
                        ))}

                        {entries.length === 0 && (
                            <div className={styles.emptyState}>
                                <div className={styles.emptyIcon}>🌱</div>
                                <h3>Start your first entry</h3>
                                <p>Write anything — your thoughts, feelings, or just what happened today. The AI will quietly learn from it to support you better.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ── View Modal ── */}
            {viewTarget && (
                <ViewModal
                    entry={viewTarget}
                    onClose={() => setViewTarget(null)}
                    onEdit={() => router.push(`/journal/${viewTarget.id}/edit`)}
                    onDeleteRequest={() => { setDeleteTarget(viewTarget); setViewTarget(null); }}
                />
            )}

            {/* ── Delete Confirmation Modal ── */}
            {deleteTarget && (
                <DeleteModal
                    entry={deleteTarget}
                    onConfirm={confirmDelete}
                    onCancel={() => setDeleteTarget(null)}
                    isDeleting={isDeleting}
                />
            )}
        </main>
    );
}
