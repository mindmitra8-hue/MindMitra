import styles from './page.module.css';

export default function AboutPage() {
    return (
        <main className={styles.main}>
            <div className={`bg-orb orb-purple ${styles.orb1}`} />
            <div className={`bg-orb orb-pink ${styles.orb2}`} />

            <div className={styles.container}>
                {/* Hero */}
                <header className={styles.hero}>
                    <h1>Our <span className="gradient-text">mission</span></h1>
                    <p className={styles.heroSubtitle}>
                        Creating a world where everyone has access to emotional support,
                        without barriers, without judgment, and without compromise on privacy.
                    </p>
                </header>

                {/* Story Section */}
                <section className={`glass-card ${styles.storySection}`}>
                    <h2>Why we built Mind Mitra</h2>
                    <div className={styles.storyContent}>
                        <p>
                            Mental health support shouldn&apos;t be a privilege. Yet for many, the barriers to seeking
                            help—cost, stigma, accessibility—remain overwhelming. We created Mind Mitra to bridge this gap.
                        </p>
                        <p>
                            Our platform uses advanced NLP and emotion analysis to provide immediate, meaningful
                            support. Whether you&apos;re processing a difficult day, working through anxiety, or simply
                            need someone to listen—Mind Mitra is here, 24/7.
                        </p>
                        <p>
                            We&apos;re not here to replace professional care. We&apos;re here to complement it, to be the
                            first step, the daily check-in, the safe space you can access anytime, anywhere.
                        </p>
                    </div>
                </section>

                {/* Values */}
                <section className={styles.valuesSection}>
                    <h2>What we stand for</h2>
                    <div className={styles.valuesGrid}>
                        <div className={`glass-card ${styles.valueCard}`}>
                            <div className={styles.valueIcon}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#grad1)" strokeWidth="2">
                                    <defs>
                                        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#a855f7" />
                                            <stop offset="100%" stopColor="#ec4899" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                </svg>
                            </div>
                            <h3>Privacy First</h3>
                            <p>
                                Your data is yours. We encrypt everything, store nothing without consent,
                                and never sell your information. Period.
                            </p>
                        </div>

                        <div className={`glass-card ${styles.valueCard}`}>
                            <div className={styles.valueIcon}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#grad2)" strokeWidth="2">
                                    <defs>
                                        <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#ec4899" />
                                            <stop offset="100%" stopColor="#f97316" />
                                        </linearGradient>
                                    </defs>
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" strokeLinecap="round" />
                                </svg>
                            </div>
                            <h3>No Judgment</h3>
                            <p>
                                Every thought, every feeling is valid here. Our AI is trained to understand
                                and support, never to criticize or dismiss.
                            </p>
                        </div>

                        <div className={`glass-card ${styles.valueCard}`}>
                            <div className={styles.valueIcon}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#grad3)" strokeWidth="2">
                                    <defs>
                                        <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#f97316" />
                                            <stop offset="100%" stopColor="#eab308" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
                                </svg>
                            </div>
                            <h3>Accessible to All</h3>
                            <p>
                                Ghost Chat is always free. No login required. Because support shouldn&apos;t
                                have a price tag or a waiting list.
                            </p>
                        </div>

                        <div className={`glass-card ${styles.valueCard}`}>
                            <div className={styles.valueIcon}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#grad4)" strokeWidth="2">
                                    <defs>
                                        <linearGradient id="grad4" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#10b981" />
                                            <stop offset="100%" stopColor="#3b82f6" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                                    <polyline points="22 4 12 14.01 9 11.01" />
                                </svg>
                            </div>
                            <h3>Evidence-Based</h3>
                            <p>
                                Built on validated psychological frameworks and continuously refined
                                with input from mental health professionals.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Disclaimer */}
                <section className={`glass-card ${styles.disclaimerSection}`}>
                    <div className={styles.disclaimerIcon}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                        </svg>
                    </div>
                    <div>
                        <h2>Important to understand</h2>
                        <ul>
                            <li>
                                <strong>We are not a replacement for professional help.</strong> Mind Mitra is designed
                                to complement, not substitute, professional mental health care.
                            </li>
                            <li>
                                <strong>We don&apos;t provide diagnosis.</strong> Our AI analyzes emotional patterns
                                but does not diagnose mental health conditions.
                            </li>
                            <li>
                                <strong>If you&apos;re in crisis, seek immediate help.</strong> Call 988 (Suicide
                                & Crisis Lifeline) or go to your nearest emergency room.
                            </li>
                            <li>
                                <strong>Results are not clinical assessments.</strong> Our emotional analysis
                                is meant for self-reflection, not medical decision-making.
                            </li>
                        </ul>
                    </div>
                </section>

                {/* Technology */}
                <section className={styles.techSection}>
                    <h2>Built with care</h2>
                    <p className={styles.techIntro}>
                        Our technology stack is designed with privacy and effectiveness at its core.
                    </p>
                    <div className={styles.techGrid}>
                        <div className={styles.techItem}>
                            <h4>NLP Engine</h4>
                            <p>Advanced natural language processing for emotional tone, sentiment, and vocabulary analysis</p>
                        </div>
                        <div className={styles.techItem}>
                            <h4>Voice Analysis</h4>
                            <p>Speech-to-text conversion with local processing—audio is never stored or transmitted</p>
                        </div>
                        <div className={styles.techItem}>
                            <h4>Facial Analysis</h4>
                            <p>Real-time emotion detection from facial expressions without facial recognition</p>
                        </div>
                        <div className={styles.techItem}>
                            <h4>End-to-End Encryption</h4>
                            <p>All communications encrypted in transit and at rest using industry-standard protocols</p>
                        </div>
                    </div>
                </section>

                {/* CTA */}
                <section className={styles.ctaSection}>
                    <h2>Ready to start your journey?</h2>
                    <p>Join thousands finding peace, one conversation at a time.</p>
                    <a href="/auth" className="btn-primary">
                        Get Started
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 12H19M19 12L13 6M19 12L13 18" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </a>
                </section>
            </div>
        </main>
    );
}
