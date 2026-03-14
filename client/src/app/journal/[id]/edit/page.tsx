'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import styles from '../../new/page.module.css';  // reuse same styles

const MOOD_META: Record<string, { emoji: string; label: string; color: string }> = {
    great: { emoji: '😊', label: 'Great', color: '#10b981' },
    good: { emoji: '🙂', label: 'Good', color: '#3b82f6' },
    okay: { emoji: '😐', label: 'Okay', color: '#8b5cf6' },
    low: { emoji: '😔', label: 'Low', color: '#f59e0b' },
    struggling: { emoji: '😢', label: 'Struggling', color: '#ef4444' },
};
const MOOD_OPTIONS = Object.keys(MOOD_META);

export default function EditJournalPage() {
    const router = useRouter();
    const params = useParams();
    const id = params?.id as string;

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [mood, setMood] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!id) return;
        (async () => {
            const authRes = await fetch('/api/auth/me');
            if (!authRes.ok) { router.push('/auth'); return; }

            const res = await fetch(`/api/journal/${id}`);
            if (!res.ok) { router.push('/journal'); return; }
            const data = await res.json();
            setTitle(data.entry.title ?? '');
            setContent(data.entry.content ?? '');
            setMood(data.entry.mood ?? '');
            setIsLoading(false);
        })();
    }, [id, router]);

    function autoGrow() {
        if (!textareaRef.current) return;
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }

    async function handleSave() {
        if (!content.trim()) { setError('Please write something before saving.'); return; }
        setIsSaving(true);
        setError('');
        try {
            const res = await fetch(`/api/journal/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, content: content.trim(), mood }),
            });
            if (res.ok) {
                router.push('/journal');
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to save. Please try again.');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setIsSaving(false);
        }
    }

    const remaining = 5000 - content.length;

    if (isLoading) {
        return (
            <main className={styles.main}>
                <div className={styles.editorContainer}>
                    <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Loading entry…
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className={styles.main}>
            <div className={styles.editorContainer}>
                {/* ── Top bar ── */}
                <div className={styles.editorTopBar}>
                    <Link href="/journal" className={styles.backBtn}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                        Back to Journal
                    </Link>
                    <div className={styles.editorTopActions}>
                        <span className={`${styles.charCount} ${remaining < 200 ? styles.charCountWarn : ''}`}>
                            {remaining} left
                        </span>
                        <Link href="/journal" className={styles.cancelBtn}>Cancel</Link>
                        <button
                            className={styles.saveBtn}
                            disabled={!content.trim() || isSaving}
                            onClick={handleSave}
                        >
                            {isSaving ? (
                                <><span className={styles.savingDot} /> Saving…</>
                            ) : (
                                <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg> Save</>
                            )}
                        </button>
                    </div>
                </div>

                {/* ── Mood selector ── */}
                <div className={styles.editorMoodRow}>
                    <span className={styles.editorMoodLabel}>How are you feeling?</span>
                    <div className={styles.editorMoodPills}>
                        {MOOD_OPTIONS.map(m => {
                            const meta = MOOD_META[m];
                            return (
                                <button
                                    key={m}
                                    type="button"
                                    className={`${styles.moodPill} ${mood === m ? styles.moodPillActive : ''}`}
                                    style={{ '--pill-color': meta.color } as React.CSSProperties}
                                    onClick={() => setMood(prev => prev === m ? '' : m)}
                                >
                                    {meta.emoji} {meta.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── Editor body ── */}
                <div className={styles.editorBody}>
                    <input
                        className={styles.editorTitle}
                        placeholder="Title (optional)"
                        value={title}
                        maxLength={120}
                        onChange={e => setTitle(e.target.value)}
                    />

                    <textarea
                        ref={textareaRef}
                        className={styles.editorTextarea}
                        placeholder="What's on your mind? Write freely — this is your safe space…"
                        value={content}
                        maxLength={5000}
                        onChange={e => { setContent(e.target.value); autoGrow(); }}
                        rows={16}
                    />

                    {error && (
                        <p className={styles.editorError}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                            {error}
                        </p>
                    )}
                </div>

                <p className={styles.editorHint}>
                    🤖 AI will re-read this entry after you save to update your profile.
                </p>
            </div>
        </main>
    );
}
