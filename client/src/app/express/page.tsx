import Link from 'next/link';
import styles from './page.module.css';

export default function ExpressPage() {
    return (
        <main className={styles.main}>
            <div className={`bg-orb orb-purple ${styles.orb1}`} />
            <div className={`bg-orb orb-pink ${styles.orb2}`} />

            <div className={styles.container}>
                <header className={styles.header}>
                    <h1>Express <span className="gradient-text">yourself</span></h1>
                    <p>Choose how you want to share. Every method is analyzed to understand your emotional state.</p>
                </header>

                <div className={styles.optionsGrid}>
                    <Link href="/express/chat" className={`glass-card ${styles.optionCard}`}>
                        <div className={styles.cardIcon}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="url(#chat-grad)" strokeWidth="2">
                                <defs>
                                    <linearGradient id="chat-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#a855f7" />
                                        <stop offset="100%" stopColor="#ec4899" />
                                    </linearGradient>
                                </defs>
                                <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <h2>Express via Chat</h2>
                        <p>Type your thoughts freely. Our NLP analyzes emotional tone, vocabulary richness, and provides supportive feedback in real-time.</p>
                        <ul className={styles.features}>
                            <li>Real-time emotional analysis</li>
                            <li>Personalized recommendations</li>
                            <li>Conversation history saved</li>
                        </ul>
                        <div className={styles.cardCta}>
                            Start chatting
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12H19M19 12L13 6M19 12L13 18" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    </Link>

                    <Link href="/express/voice" className={`glass-card ${styles.optionCard}`}>
                        <div className={styles.cardIcon}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="url(#voice-grad)" strokeWidth="2">
                                <defs>
                                    <linearGradient id="voice-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#ec4899" />
                                        <stop offset="100%" stopColor="#f97316" />
                                    </linearGradient>
                                </defs>
                                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                        <h2>Express via Voice</h2>
                        <p>Speak your mind naturally. Your voice is converted to text for analysis—audio is never stored or recorded.</p>
                        <ul className={styles.features}>
                            <li>Speech-to-text conversion</li>
                            <li>NLP analysis on transcribed text</li>
                            <li>No audio storage (privacy-first)</li>
                        </ul>
                        <div className={styles.cardCta}>
                            Start speaking
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12H19M19 12L13 6M19 12L13 18" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    </Link>

                    <Link href="/express/video" className={`glass-card ${styles.optionCard}`}>
                        <div className={styles.cardIcon}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="url(#video-grad)" strokeWidth="2">
                                <defs>
                                    <linearGradient id="video-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#f97316" />
                                        <stop offset="100%" stopColor="#eab308" />
                                    </linearGradient>
                                </defs>
                                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round" />
                                <circle cx="12" cy="13" r="4" />
                            </svg>
                        </div>
                        <h2>Express via Video</h2>
                        <p>Live facial analysis detects expression patterns and emotional responsiveness. No video storage, no face ID—just insights.</p>
                        <ul className={styles.features}>
                            <li>Real-time facial expression analysis</li>
                            <li>Emotion detection without recognition</li>
                            <li>No video recording (privacy-first)</li>
                        </ul>
                        <div className={styles.cardCta}>
                            Start video
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12H19M19 12L13 6M19 12L13 18" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    </Link>
                </div>

                <div className={styles.privacyNote}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <div>
                        <strong>Your privacy is protected</strong>
                        <p>All expression modes are processed locally when possible. No raw audio or video is ever transmitted or stored.</p>
                    </div>
                </div>
            </div>
        </main>
    );
}
