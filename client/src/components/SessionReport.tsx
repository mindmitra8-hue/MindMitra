'use client';

import { useState, useRef } from 'react';
import styles from './SessionReport.module.css';

// ─── Types ────────────────────────────────────────────────────────────────────
interface EmotionScores {
    depression: number;
    anxiety: number;
    stress: number;
    burnout: number;
    loneliness: number;
    positivity: number;
    resilience: number;
}

interface MentalHealthReport {
    sessionDate: string;
    sessionDuration: string;
    messageCount: number;
    emotionScores: EmotionScores;
    overallWellbeingScore: number;
    riskLevel: 'low' | 'moderate' | 'high' | 'crisis';
    dominantEmotions: string[];
    conversationSummary: string;
    keyThemes: string[];
    emotionalJourney: string;
    strengthsObserved: string[];
    riskFlags: string[];
    remedies: {
        immediate: string[];
        shortTerm: string[];
        longTerm: string[];
    };
    professionalSupportAdvice: string;
    selfCareActivities: string[];
    affirmations: string[];
    nextSteps: string[];
    disclaimer: string;
}

interface SessionReportProps {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    sessionStartTime: string;
    onClose: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const riskColors = {
    low: { bg: '#10b981', label: 'Low Risk' },
    moderate: { bg: '#f59e0b', label: 'Moderate' },
    high: { bg: '#ef4444', label: 'High Risk' },
    crisis: { bg: '#7c3aed', label: 'Crisis Support Needed' },
};

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <div className={styles.scoreRow}>
            <div className={styles.scoreLabel}>{label}</div>
            <div className={styles.scoreBarWrap}>
                <div className={styles.scoreBarTrack}>
                    <div
                        className={styles.scoreBarFill}
                        style={{ width: `${value}%`, background: color }}
                    />
                </div>
                <span className={styles.scoreValue}>{value}%</span>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SessionReport({ messages, sessionStartTime, onClose }: SessionReportProps) {
    const [report, setReport] = useState<MentalHealthReport | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [pdfLoading, setPdfLoading] = useState(false);
    const reportRef = useRef<HTMLDivElement>(null);

    const generateReport = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages, sessionStartTime }),
            });
            const data = await res.json();
            if (data.success) {
                setReport(data.report);
            } else {
                setError('Failed to generate report. Please try again.');
            }
        } catch {
            setError('Network error. Please check your connection.');
        } finally {
            setLoading(false);
        }
    };

    const downloadPDF = async () => {
        if (!reportRef.current || !report) return;
        setPdfLoading(true);
        try {
            // Dynamically import to avoid SSR issues
            const { default: jsPDF } = await import('jspdf');
            const { default: html2canvas } = await import('html2canvas');

            const element = reportRef.current;
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#0f0a1e',
                logging: false,
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgWidth = canvas.width;
            const imgHeight = canvas.height;
            const ratio = pdfWidth / imgWidth;
            const scaledHeight = imgHeight * ratio;

            let yPosition = 0;
            while (yPosition < scaledHeight) {
                if (yPosition > 0) pdf.addPage();
                pdf.addImage(
                    imgData, 'PNG',
                    0, -yPosition,
                    pdfWidth, scaledHeight
                );
                yPosition += pdfHeight;
            }

            const safeName = report.sessionDate.replace(/[^a-zA-Z0-9]/g, '_');
            pdf.save(`MindMitra_Session_Report_${safeName}.pdf`);
        } catch (err) {
            console.error('PDF generation error:', err);
        } finally {
            setPdfLoading(false);
        }
    };

    const risk = report ? riskColors[report.riskLevel] : null;

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                {/* ── Header ── */}
                <div className={styles.modalHeader}>
                    <div className={styles.modalTitle}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Session Report
                    </div>
                    <div className={styles.headerActions}>
                        {report && (
                            <button className={styles.downloadBtn} onClick={downloadPDF} disabled={pdfLoading}>
                                {pdfLoading ? (
                                    <span className={styles.spinner} />
                                ) : (
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                )}
                                {pdfLoading ? 'Generating PDF...' : 'Download PDF'}
                            </button>
                        )}
                        <button className={styles.closeBtn} onClick={onClose}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <div className={styles.modalBody}>
                    {!report && !loading && (
                        <div className={styles.generatePrompt}>
                            <div className={styles.generateIcon}>
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            <h3>Generate Your Session Report</h3>
                            <p>
                                Get a detailed mental health analysis of your conversation including emotional scores,
                                personalised remedies, and actionable insights — all in a downloadable PDF.
                            </p>
                            {error && <div className={styles.errorMsg}>{error}</div>}
                            <button className={styles.generateBtn} onClick={generateReport} disabled={messages.filter(m => m.role === 'user').length === 0}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z" strokeLinecap="round" strokeLinejoin="round"/>
                                    <polyline points="13 2 13 9 20 9" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                Analyse Session
                            </button>
                            {messages.filter(m => m.role === 'user').length === 0 && (
                                <p className={styles.emptyNote}>Start a conversation first to generate a report.</p>
                            )}
                        </div>
                    )}

                    {loading && (
                        <div className={styles.loadingState}>
                            <div className={styles.loadingRing} />
                            <h3>Analysing your session&hellip;</h3>
                            <p>Our AI is reviewing your conversation to build a comprehensive mental health report.</p>
                        </div>
                    )}

                    {report && !loading && (
                        <div ref={reportRef} className={styles.reportContent}>
                            {/* ── Brand Header ── */}
                            <div className={styles.reportBrandHeader}>
                                <div className={styles.brandLogo}>
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                                    </svg>
                                </div>
                                <div>
                                    <div className={styles.brandName}>MindMitra</div>
                                    <div className={styles.brandTagline}>AI Mental Health Session Report</div>
                                </div>
                                <div className={styles.reportMeta}>
                                    <div className={styles.metaItem}>
                                        <span className={styles.metaIcon}>📅</span>
                                        {report.sessionDate}
                                    </div>
                                    <div className={styles.metaItem}>
                                        <span className={styles.metaIcon}>⏱</span>
                                        {report.sessionDuration} • {report.messageCount} messages
                                    </div>
                                </div>
                            </div>

                            {/* ── Wellbeing Ring + Risk ── */}
                            <div className={styles.wellbeingSection}>
                                <div className={styles.wellbeingCard}>
                                    <div className={styles.wellbeingRingWrap}>
                                        <svg viewBox="0 0 120 120" className={styles.wellbeingRing}>
                                            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12"/>
                                            <circle
                                                cx="60" cy="60" r="52" fill="none"
                                                stroke="url(#wellGrad)" strokeWidth="12"
                                                strokeLinecap="round"
                                                strokeDasharray={`${(report.overallWellbeingScore / 100) * 327} 327`}
                                                strokeDashoffset="81.75"
                                                transform="rotate(-90 60 60)"
                                            />
                                            <defs>
                                                <linearGradient id="wellGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                                    <stop offset="0%" stopColor="#a855f7"/>
                                                    <stop offset="100%" stopColor="#ec4899"/>
                                                </linearGradient>
                                            </defs>
                                            <text x="60" y="55" textAnchor="middle" fill="white" fontSize="22" fontWeight="700">{report.overallWellbeingScore}</text>
                                            <text x="60" y="72" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="10">/100</text>
                                        </svg>
                                    </div>
                                    <div className={styles.wellbeingInfo}>
                                        <div className={styles.wellbeingLabel}>Overall Wellbeing Score</div>
                                        <div className={styles.wellbeingNote}>
                                            {report.overallWellbeingScore >= 70
                                                ? 'You appear to be managing well. Keep building on these positive patterns.'
                                                : report.overallWellbeingScore >= 45
                                                ? 'There\'s room to grow. The recommendations below can help.'
                                                : 'This session highlights some areas that need attention and care.'}
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.riskCard} style={{ borderColor: risk!.bg + '55' }}>
                                    <div className={styles.riskBadge} style={{ background: risk!.bg + '22', color: risk!.bg, borderColor: risk!.bg + '44' }}>
                                        <span className={styles.riskDot} style={{ background: risk!.bg }} />
                                        {risk!.label}
                                    </div>
                                    <div className={styles.riskTitle}>Risk Assessment</div>
                                    {report.riskFlags.length > 0 && (
                                        <ul className={styles.riskList}>
                                            {report.riskFlags.map((f, i) => (
                                                <li key={i} className={styles.riskItem}>⚠ {f}</li>
                                            ))}
                                        </ul>
                                    )}
                                    {report.riskFlags.length === 0 && (
                                        <p className={styles.riskNone}>No significant risk flags detected in this session.</p>
                                    )}
                                    <div className={styles.dominantEmotions}>
                                        <span className={styles.deLabel}>Dominant emotions:</span>
                                        <div className={styles.emotionTags}>
                                            {report.dominantEmotions.map((e, i) => (
                                                <span key={i} className={styles.emotionTag}>{e}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* ── Emotional Score Bars ── */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>
                                    <span className={styles.sectionIcon}>📊</span>Emotional Health Metrics
                                </h3>
                                <div className={styles.scoreGrid}>
                                    <div className={styles.scoreCol}>
                                        <ScoreBar label="Depression Indicators" value={report.emotionScores.depression} color="#ef4444"/>
                                        <ScoreBar label="Anxiety Indicators" value={report.emotionScores.anxiety} color="#f59e0b"/>
                                        <ScoreBar label="Stress Level" value={report.emotionScores.stress} color="#f97316"/>
                                        <ScoreBar label="Burnout Indicators" value={report.emotionScores.burnout} color="#8b5cf6"/>
                                    </div>
                                    <div className={styles.scoreCol}>
                                        <ScoreBar label="Loneliness Indicators" value={report.emotionScores.loneliness} color="#6366f1"/>
                                        <ScoreBar label="Positivity Level" value={report.emotionScores.positivity} color="#10b981"/>
                                        <ScoreBar label="Resilience Indicators" value={report.emotionScores.resilience} color="#06b6d4"/>
                                    </div>
                                </div>
                                <div className={styles.scoreDisclaimer}>
                                    * Scores are derived from language analysis of your messages and are for self-reflection only — not clinical measures.
                                </div>
                            </div>

                            {/* ── Conversation Summary ── */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>
                                    <span className={styles.sectionIcon}>💬</span>Session Summary
                                </h3>
                                <p className={styles.summaryText}>{report.conversationSummary}</p>
                                <div className={styles.journeyBox}>
                                    <div className={styles.journeyLabel}>Emotional Journey</div>
                                    <div className={styles.journeyText}>{report.emotionalJourney}</div>
                                </div>
                                {report.keyThemes.length > 0 && (
                                    <div className={styles.themesRow}>
                                        <span className={styles.themesLabel}>Key Themes:</span>
                                        <div className={styles.themeTags}>
                                            {report.keyThemes.map((t, i) => <span key={i} className={styles.themeTag}>{t}</span>)}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ── Strengths ── */}
                            {report.strengthsObserved.length > 0 && (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>
                                        <span className={styles.sectionIcon}>💪</span>Strengths Observed
                                    </h3>
                                    <div className={styles.pillGrid}>
                                        {report.strengthsObserved.map((s, i) => (
                                            <div key={i} className={styles.strengthPill}>{s}</div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Remedies ── */}
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>
                                    <span className={styles.sectionIcon}>🌿</span>Personalised Remedies
                                </h3>
                                <div className={styles.remediesGrid}>
                                    <div className={styles.remedyCard}>
                                        <div className={styles.remedyCardHeader} style={{ color: '#ef4444' }}>
                                            <span>⚡</span> Immediate Actions
                                        </div>
                                        <ul className={styles.remedyList}>
                                            {report.remedies.immediate.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                    <div className={styles.remedyCard}>
                                        <div className={styles.remedyCardHeader} style={{ color: '#f59e0b' }}>
                                            <span>🗓</span> This Week
                                        </div>
                                        <ul className={styles.remedyList}>
                                            {report.remedies.shortTerm.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                    <div className={styles.remedyCard}>
                                        <div className={styles.remedyCardHeader} style={{ color: '#10b981' }}>
                                            <span>🌱</span> Long-Term Growth
                                        </div>
                                        <ul className={styles.remedyList}>
                                            {report.remedies.longTerm.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* ── Self-Care Activities ── */}
                            {report.selfCareActivities.length > 0 && (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>
                                        <span className={styles.sectionIcon}>🧘</span>Self-Care Activities
                                    </h3>
                                    <div className={styles.pillGrid}>
                                        {report.selfCareActivities.map((a, i) => (
                                            <div key={i} className={styles.selfCarePill}>{a}</div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Affirmations ── */}
                            {report.affirmations.length > 0 && (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>
                                        <span className={styles.sectionIcon}>✨</span>Affirmations For You
                                    </h3>
                                    <div className={styles.affirmationsGrid}>
                                        {report.affirmations.map((a, i) => (
                                            <div key={i} className={styles.affirmationCard}>
                                                <span className={styles.quoteIcon}>&ldquo;</span>
                                                {a}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Professional Support ── */}
                            {report.professionalSupportAdvice && (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>
                                        <span className={styles.sectionIcon}>🏥</span>Professional Support Advice
                                    </h3>
                                    <div className={styles.supportAdviceBox}>
                                        <p>{report.professionalSupportAdvice}</p>
                                        <div className={styles.helplineGrid}>
                                            <div className={styles.helplineCard}>
                                                <div className={styles.hlName}>iCALL</div>
                                                <div className={styles.hlNumber}>9152987821</div>
                                                <div className={styles.hlHours}>Mon–Sat, 8am–10pm</div>
                                            </div>
                                            <div className={styles.helplineCard}>
                                                <div className={styles.hlName}>Vandrevala Foundation</div>
                                                <div className={styles.hlNumber}>1860-2662-345</div>
                                                <div className={styles.hlHours}>24/7 Support</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ── Next Steps ── */}
                            {report.nextSteps.length > 0 && (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>
                                        <span className={styles.sectionIcon}>🎯</span>Your Next Steps
                                    </h3>
                                    <div className={styles.nextStepsList}>
                                        {report.nextSteps.map((step, i) => (
                                            <div key={i} className={styles.nextStep}>
                                                <span className={styles.stepNumber}>{i + 1}</span>
                                                <span>{step}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ── Disclaimer ── */}
                            <div className={styles.disclaimer}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                                </svg>
                                {report.disclaimer}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
