'use client';

import { useState } from 'react';
import styles from './Onboarding.module.css';

interface OnboardingProps {
    username: string;
    onComplete: () => void;
}

const STEPS = [
    {
        id: 'welcome',
        title: 'Welcome to Mind Mitra',
        subtitle: 'Your personal sanctuary for mental wellness',
    },
    {
        id: 'features',
        title: 'Express Yourself, Your Way',
        subtitle: 'Multiple channels to explore your emotions',
    },
    {
        id: 'privacy',
        title: 'Your Privacy, Our Promise',
        subtitle: 'Everything stays safe and private',
    },
    {
        id: 'ready',
        title: "You're All Set!",
        subtitle: 'Let\'s begin your wellness journey',
    },
];

const FEATURES = [
    {
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
            </svg>
        ),
        title: 'Chat Express',
        desc: 'Type freely and receive empathetic, AI-powered responses that understand your emotions.',
        accent: '#a855f7',
    },
    {
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" />
            </svg>
        ),
        title: 'Voice Express',
        desc: 'Speak from the heart. Our speech analysis captures tone and emotion in real-time.',
        accent: '#ec4899',
    },
    {
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                <circle cx="12" cy="13" r="4" />
            </svg>
        ),
        title: 'Video Express',
        desc: 'AI-powered facial emotion detection identifies how you feel — all processed locally.',
        accent: '#f97316',
    },
    {
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 5L2 22l5-.3c1.5.8 3.2 1.3 5 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2z" />
                <path d="M8 12h.01M12 12h.01M16 12h.01" strokeLinecap="round" />
            </svg>
        ),
        title: 'Ghost Chat',
        desc: 'Completely anonymous. No login required. Say anything without judgment.',
        accent: '#06b6d4',
    },
];

const PRIVACY_POINTS = [
    {
        icon: '🔒',
        title: 'End-to-End Privacy',
        desc: 'Video and voice analysis runs entirely in your browser. Nothing leaves your device.',
    },
    {
        icon: '👻',
        title: 'Anonymous Mode',
        desc: 'Ghost Chat leaves no trace. No data stored, no history, no identity.',
    },
    {
        icon: '🛡️',
        title: 'Your Data, Your Control',
        desc: 'We only save what you choose. You can delete your history anytime.',
    },
    {
        icon: '🧠',
        title: 'AI That Cares',
        desc: 'Our system is designed to support, never judge. Your wellbeing comes first.',
    },
];

export default function Onboarding({ username, onComplete }: OnboardingProps) {
    const [currentStep, setCurrentStep] = useState(0);
    const [animating, setAnimating] = useState(false);

    const step = STEPS[currentStep];
    const isLast = currentStep === STEPS.length - 1;
    const isFirst = currentStep === 0;

    const goNext = () => {
        if (isLast) {
            onComplete();
            return;
        }
        setAnimating(true);
        setTimeout(() => {
            setCurrentStep(prev => prev + 1);
            setAnimating(false);
        }, 300);
    };

    const goBack = () => {
        if (isFirst) return;
        setAnimating(true);
        setTimeout(() => {
            setCurrentStep(prev => prev - 1);
            setAnimating(false);
        }, 300);
    };

    const handleSkip = () => {
        onComplete();
    };

    return (
        <div className={styles.overlay}>
            {/* Ambient Background */}
            <div className={styles.ambientOrb1} />
            <div className={styles.ambientOrb2} />
            <div className={styles.ambientOrb3} />

            <div className={styles.container}>
                {/* Skip Button */}
                <button className={styles.skipBtn} onClick={handleSkip}>
                    Skip
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="13 17 18 12 13 7" />
                        <polyline points="6 17 11 12 6 7" />
                    </svg>
                </button>

                {/* Progress Indicators */}
                <div className={styles.progress}>
                    {STEPS.map((_, idx) => (
                        <div
                            key={idx}
                            className={`${styles.progressDot} ${idx === currentStep ? styles.active : ''} ${idx < currentStep ? styles.done : ''}`}
                        />
                    ))}
                </div>

                {/* Content */}
                <div className={`${styles.content} ${animating ? styles.fadeOut : styles.fadeIn}`}>

                    {/* ─── Step 1: Welcome ─── */}
                    {step.id === 'welcome' && (
                        <div className={styles.welcomeStep}>
                            <div className={styles.welcomeIcon}>
                                <svg viewBox="0 0 120 120" fill="none">
                                    <defs>
                                        <linearGradient id="onb-grad" x1="20" y1="20" x2="100" y2="100">
                                            <stop stopColor="#8b5cf6" />
                                            <stop offset="1" stopColor="#ec4899" />
                                        </linearGradient>
                                    </defs>
                                    <circle cx="60" cy="60" r="50" stroke="url(#onb-grad)" strokeWidth="2" opacity="0.3" />
                                    <circle cx="60" cy="60" r="38" stroke="url(#onb-grad)" strokeWidth="2" opacity="0.5" />
                                    <path
                                        d="M60 85C60 85 35 77 35 52C35 35 47 27 60 27C73 27 85 35 85 52C85 77 60 85 60 85Z"
                                        stroke="url(#onb-grad)" strokeWidth="2.5" strokeLinejoin="round" fill="none"
                                    />
                                    <path
                                        d="M60 35V75M48 43C48 43 52 52 60 52C68 52 72 43 72 43"
                                        stroke="url(#onb-grad)" strokeWidth="2.5" strokeLinecap="round" fill="none"
                                    />
                                </svg>
                            </div>
                            <h1 className={styles.welcomeTitle}>
                                Welcome, <span className={styles.gradientName}>{username}</span>
                            </h1>
                            <p className={styles.welcomeSubtitle}>{step.subtitle}</p>
                            <div className={styles.welcomeTagline}>
                                <span className={styles.taglineDot} />
                                <span>A judgment-free space to explore your emotions</span>
                            </div>
                        </div>
                    )}

                    {/* ─── Step 2: Features ─── */}
                    {step.id === 'features' && (
                        <div className={styles.featuresStep}>
                            <h2 className={styles.stepTitle}>{step.title}</h2>
                            <p className={styles.stepSubtitle}>{step.subtitle}</p>
                            <div className={styles.featuresGrid}>
                                {FEATURES.map((feature, idx) => (
                                    <div
                                        key={idx}
                                        className={styles.featureCard}
                                        style={{ '--delay': `${idx * 0.1}s`, '--accent': feature.accent } as React.CSSProperties}
                                    >
                                        <div className={styles.featureIconWrap}>
                                            {feature.icon}
                                        </div>
                                        <div className={styles.featureInfo}>
                                            <h4>{feature.title}</h4>
                                            <p>{feature.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ─── Step 3: Privacy ─── */}
                    {step.id === 'privacy' && (
                        <div className={styles.privacyStep}>
                            <div className={styles.shieldIcon}>
                                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="url(#shield-grad)" strokeWidth="1.5">
                                    <defs>
                                        <linearGradient id="shield-grad" x1="2" y1="2" x2="22" y2="22">
                                            <stop stopColor="#10b981" />
                                            <stop offset="1" stopColor="#06b6d4" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    <polyline points="9 12 11 14 15 10" />
                                </svg>
                            </div>
                            <h2 className={styles.stepTitle}>{step.title}</h2>
                            <p className={styles.stepSubtitle}>{step.subtitle}</p>
                            <div className={styles.privacyGrid}>
                                {PRIVACY_POINTS.map((point, idx) => (
                                    <div
                                        key={idx}
                                        className={styles.privacyCard}
                                        style={{ '--delay': `${idx * 0.1}s` } as React.CSSProperties}
                                    >
                                        <span className={styles.privacyEmoji}>{point.icon}</span>
                                        <div>
                                            <h4>{point.title}</h4>
                                            <p>{point.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ─── Step 4: Ready ─── */}
                    {step.id === 'ready' && (
                        <div className={styles.readyStep}>
                            <div className={styles.readyEmoji}>🚀</div>
                            <h2 className={styles.stepTitle}>{step.title}</h2>
                            <p className={styles.stepSubtitle}>{step.subtitle}</p>
                            <div className={styles.readyChecklist}>
                                <div className={styles.checkItem}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Chat, Voice & Video analysis ready</span>
                                </div>
                                <div className={styles.checkItem}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Mood tracking & insights enabled</span>
                                </div>
                                <div className={styles.checkItem}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Your data is private & secure</span>
                                </div>
                                <div className={styles.checkItem}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Personalized recommendations active</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation */}
                <div className={styles.nav}>
                    {!isFirst ? (
                        <button className={styles.backBtn} onClick={goBack}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="15 18 9 12 15 6" />
                            </svg>
                            Back
                        </button>
                    ) : (
                        <div />
                    )}
                    <button className={styles.nextBtn} onClick={goNext}>
                        {isLast ? (
                            <>
                                Get Started
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                </svg>
                            </>
                        ) : (
                            <>
                                Continue
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <polyline points="9 18 15 12 9 6" />
                                </svg>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
