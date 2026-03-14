'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import styles from './page.module.css';
import { ThreeDCard } from '@/components/ThreeDCard';

/* ─── Typewriter Hook ─── */
function useTypewriter(texts: string[], speed = 55, pause = 1800) {
  const [displayed, setDisplayed] = useState('');
  const [textIdx, setTextIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = texts[textIdx];
    const timeout = setTimeout(() => {
      if (!deleting) {
        setDisplayed(current.slice(0, charIdx + 1));
        if (charIdx + 1 === current.length) {
          setTimeout(() => setDeleting(true), pause);
        } else {
          setCharIdx((c) => c + 1);
        }
      } else {
        setDisplayed(current.slice(0, charIdx - 1));
        if (charIdx - 1 === 0) {
          setDeleting(false);
          setTextIdx((i) => (i + 1) % texts.length);
          setCharIdx(0);
        } else {
          setCharIdx((c) => c - 1);
        }
      }
    }, deleting ? speed / 2 : speed);
    return () => clearTimeout(timeout);
  }, [charIdx, deleting, textIdx, texts, speed, pause]);

  return displayed;
}

/* ─── Particle Component ─── */
interface Particle {
  id: number; x: number; y: number;
  size: number; opacity: number;
  duration: number; delay: number; drift: number;
}

function FloatingParticles() {
  const [particles, setParticles] = useState<Particle[]>([]);
  useEffect(() => {
    setParticles(
      Array.from({ length: 38 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 3 + 1,
        opacity: Math.random() * 0.3 + 0.05,
        duration: Math.random() * 18 + 12,
        delay: Math.random() * 10,
        drift: (Math.random() - 0.5) * 80,
      }))
    );
  }, []);

  return (
    <div className={styles.particlesCanvas} aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={styles.particle}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: p.opacity,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            '--drift': `${p.drift}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/* ─── Scroll Reveal Hook (safe, no display:contents) ─── */
function useScrollReveal(selector: string, visibleClass: string) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(selector));
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).classList.add(visibleClass);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -48px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [selector, visibleClass]);
}

/* ─── Main Page ─── */
export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  const typewriterPhrases = [
    'peace and clarity',
    'calm and balance',
    'strength and growth',
    'healing and hope',
  ];
  const typewritten = useTypewriter(typewriterPhrases, 55, 2000);

  // Scroll reveal — adds .sr-visible to elements with .sr class
  useScrollReveal('.sr', styles.srVisible);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <main className={styles.main}>
      {/* Background */}
      <div className={styles.bgGradient} />
      <div className={styles.bgGrid} />
      <FloatingParticles />

      {/* Decorative Shapes */}
      <div className={styles.decorShapes}>
        <div className={styles.shape1} />
        <div className={styles.shape2} />
        <div className={styles.shape3} />
      </div>

      {/* Header */}
      <header className={`${styles.header} ${scrollY > 50 ? styles.scrolled : ''}`}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.logo}>
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="logo-grad" x1="20" y1="20" x2="80" y2="80">
                  <stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <path d="M50 85C50 85 20 75 20 45C20 25 35 15 50 15C65 15 80 25 80 45C80 75 50 85 50 85Z" stroke="url(#logo-grad)" strokeWidth="4" strokeLinejoin="round" fill="none" />
              <path d="M50 25V75M35 35C35 35 40 45 50 45C60 45 65 35 65 35" stroke="url(#logo-grad)" strokeWidth="4" strokeLinecap="round" fill="none" />
            </svg>
            <span>Mind Mitra</span>
          </Link>
          <div className={styles.headerActions}>
            <Link href="/ghost-chat" className={styles.ghostBtn}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
              </svg>
              <span>Ghost Chat</span>
            </Link>
            <Link href="/auth" className={styles.primaryBtn}>Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={`${styles.heroContent} ${mounted ? styles.visible : ''}`}>


            <h1 className={styles.title}>
              Your mind deserves
              <br />
              <span className={styles.highlight}>
                {typewritten}
                <span className={styles.cursor} aria-hidden="true">|</span>
              </span>
            </h1>

            <p className={styles.description}>
              A private sanctuary to express your emotions, track your mental wellness,
              and discover patterns that help you thrive. No judgment, complete privacy.
            </p>

            <div className={styles.ctaButtons}>
              <Link href="/auth" className={styles.ctaPrimary}>
                Start Your Journey
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link href="/ghost-chat" className={styles.ctaSecondary}>Try Anonymously</Link>
            </div>

            <div className={styles.trust}>
              <div className={styles.trustItem}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                <span>End-to-end encrypted</span>
              </div>
              <div className={styles.trustItem}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
                <span>No data selling</span>
              </div>
              <div className={styles.trustItem}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M8 12l2 2 4-4" /></svg>
                <span>100% free forever</span>
              </div>
            </div>
          </div>

          <div className={`${styles.heroVisual} ${mounted ? styles.visible : ''}`}>
            <div className={styles.chatWrapper}>
              <div className={styles.chatUI}>

                {/* Header */}
                <div className={styles.chatUIHeader}>
                  <div className={styles.chatUIHeaderLeft}>
                    <div className={styles.chatUIOnlineDot} />
                    <div className={styles.chatUIHeaderInfo}>
                      <span className={styles.chatUIHeaderName}>Mitra AI</span>
                      <span className={styles.chatUIHeaderSub}>Always here &middot; End-to-end encrypted</span>
                    </div>
                  </div>
                  <div className={styles.chatUIGhostBadge}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 00-7 7v6l-2 2v1h18v-1l-2-2V9a7 7 0 00-7-7zm0 18c-1.1 0-2-.9-2-2h4c0 1.1-.9 2-2 2z" /></svg>
                    Ghost Mode
                  </div>
                </div>

                {/* Messages */}
                <div className={styles.chatUIMessages}>
                  <div className={styles.chatUIMsgsInner}>

                    <div className={`${styles.chatUIMsgUser} ${styles.cm1}`}>
                      I&apos;ve been feeling really anxious lately and I can&apos;t sleep...
                    </div>

                    <div className={`${styles.chatUIMsgAI} ${styles.cm2}`}>
                      <div className={styles.chatUIAiAvatar}>M</div>
                      <div className={styles.chatUIBubble}>
                        I hear you. That mix of anxiety and sleeplessness is exhausting. You&apos;re not alone 💜
                      </div>
                    </div>

                    <div className={`${styles.chatUIMsgUser} ${styles.cm3}`}>
                      I don&apos;t even know what&apos;s triggering it
                    </div>

                    <div className={`${styles.chatUIMsgAI} ${styles.cm4}`}>
                      <div className={styles.chatUIAiAvatar}>M</div>
                      <div className={styles.chatUIBubble}>
                        That&apos;s really common. Let&apos;s explore what your days feel like together 🌿
                      </div>
                    </div>

                    <div className={`${styles.chatUIMsgUser} ${styles.cm5}`}>
                      I actually feel better just talking about it
                    </div>

                    <div className={`${styles.chatUIMsgAI} ${styles.cm6}`}>
                      <div className={styles.chatUIAiAvatar}>M</div>
                      <div className={styles.chatUIBubble}>
                        That&apos;s the first step ✨ You&apos;re doing great by showing up. I&apos;m always here.
                      </div>
                    </div>

                    <div className={`${styles.chatUITyping} ${styles.cm7}`}>
                      <div className={styles.chatUIAiAvatar}>M</div>
                      <div className={styles.chatUITypingDots}>
                        <span /><span /><span />
                      </div>
                    </div>

                  </div>
                </div>

                {/* Input bar */}
                <div className={styles.chatUIInputBar}>
                  <div className={styles.chatUIInputBox}>
                    <span>Share what&apos;s on your mind…</span>
                  </div>
                  <button className={styles.chatUISendBtn}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
                  </button>
                </div>

              </div>
            </div>
          </div>
          <div className={styles.scrollHint}>
            <span>Scroll to explore</span>
            <div className={styles.scrollLine}><div className={styles.scrollDot} /></div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className={styles.features}>
        <div className={styles.featuresGrid}>

          <div className="sr">
            <ThreeDCard className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" /></svg>
              </div>
              <h3>Express via Chat</h3>
              <p>Type your thoughts freely. Our AI understands context, emotion, and nuance without judgment.</p>
            </ThreeDCard>
          </div>

          <div className="sr" style={{ transitionDelay: '0.1s' }}>
            <ThreeDCard className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" /><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8" /></svg>
              </div>
              <h3>Voice Analysis</h3>
              <p>Speak naturally. We analyze tone and emotion in real-time, then delete the audio forever.</p>
            </ThreeDCard>
          </div>

          <div className="sr" style={{ transitionDelay: '0.2s' }}>
            <ThreeDCard className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              </div>
              <h3>Pattern Tracking</h3>
              <p>Understand your emotional patterns over time. Discover triggers and celebrate progress.</p>
            </ThreeDCard>
          </div>

          <div className="sr" style={{ transitionDelay: '0.3s' }}>
            <ThreeDCard className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
              </div>
              <h3>Complete Privacy</h3>
              <p>Your data is encrypted and never shared. Use Ghost mode for complete anonymity.</p>
            </ThreeDCard>
          </div>

        </div>
      </section >

      {/* How It Works */}
      < section className={styles.howItWorks} >
        <div className={styles.sectionInner}>
          <div className={`${styles.sectionLabel} sr`}>How It Works</div>
          <h2 className={`${styles.sectionTitle} sr`}>
            Three simple steps to<br />
            <span className={styles.highlight}>better mental wellness</span>
          </h2>
          <div className={styles.steps}>
            <div className={`${styles.step} sr`} style={{ '--hl-delay': '0.5s' } as React.CSSProperties}>
              <div className={styles.stepNumber}>01</div>
              <div className={styles.stepContent}>
                <h3>Express yourself</h3>
                <p>Share your thoughts through text, voice, or video. Choose whatever feels natural to you.</p>
              </div>
            </div>
            <div className={`${styles.stepConnector} sr`} style={{ transitionDelay: '0.1s', '--comet-delay': '1.8s' } as React.CSSProperties} />
            <div className={`${styles.step} sr`} style={{ transitionDelay: '0.15s', '--hl-delay': '2.8s' } as React.CSSProperties}>
              <div className={styles.stepNumber}>02</div>
              <div className={styles.stepContent}>
                <h3>Gain insights</h3>
                <p>Our AI analyzes emotional patterns and provides compassionate, personalized feedback.</p>
              </div>
            </div>
            <div className={`${styles.stepConnector} sr`} style={{ transitionDelay: '0.25s', '--comet-delay': '4.1s' } as React.CSSProperties} />
            <div className={`${styles.step} sr`} style={{ transitionDelay: '0.3s', '--hl-delay': '5.1s' } as React.CSSProperties}>
              <div className={styles.stepNumber}>03</div>
              <div className={styles.stepContent}>
                <h3>Track progress</h3>
                <p>Monitor your journey over time. Celebrate wins and identify areas for growth.</p>
              </div>
            </div>
          </div>
        </div>
      </section >

      {/* Privacy Trust Banner */}
      < section className={styles.stats} >
        <div className={styles.statsInner}>
          {/* Left trust badge */}
          <div className={`${styles.trustBadge} sr`}>
            <div className={styles.trustBadgeIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div className={styles.trustBadgeText}>
              <span className={styles.trustBadgeTitle}>End-to-End Encrypted</span>
              <span className={styles.trustBadgeDesc}>Your data is always protected</span>
            </div>
          </div>

          <div className={styles.statDivider} />

          {/* Centre hero stat */}
          <div className={`${styles.stat} ${styles.statHero} sr`} style={{ transitionDelay: '0.15s' }}>
            <span className={styles.statValueHero}>0</span>
            <span className={styles.statLabelHero}>Data Breaches. Ever.</span>
            <span className={styles.statFootnote}>Your trust is our foundation</span>
          </div>

          <div className={styles.statDivider} />

          {/* Right trust badge */}
          <div className={`${styles.trustBadge} sr`} style={{ transitionDelay: '0.3s' }}>
            <div className={styles.trustBadgeIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            </div>
            <div className={styles.trustBadgeText}>
              <span className={styles.trustBadgeTitle}>Zero Data Sold</span>
              <span className={styles.trustBadgeDesc}>We never profit from your privacy</span>
            </div>
          </div>
        </div>
      </section >

      {/* Privacy */}
      < section className={styles.privacy} >
        <div className={styles.privacyInner}>
          <div className={`${styles.privacyContent} sr`}>
            <div className={styles.sectionLabel}>Your Safety</div>
            <h2 className={styles.sectionTitle}>
              Privacy is not a feature.<br />
              <span className={styles.highlight}>It&apos;s our foundation.</span>
            </h2>
            <ul className={styles.privacyList}>
              {[
                ['Zero data collection', "We don't track, profile, or sell your information"],
                ['End-to-end encryption', 'Your conversations are encrypted before leaving your device'],
                ['Ghost mode', 'Use the app with zero personal information required'],
                ['Auto-delete options', 'Set your data to vanish after 24 hours, 7 days, or instantly'],
              ].map(([title, desc]) => (
                <li key={title}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
                  <div><strong>{title}</strong><span>{desc}</span></div>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${styles.privacyVisual} sr`} style={{ transitionDelay: '0.2s' }}>
            <div className={styles.shieldContainer}>
              {/* Ambient glow backdrop */}
              <div className={styles.shieldGlow} />
              <div className={styles.shieldGlow2} />

              {/* Concentric halo rings */}
              <div className={styles.shieldRing1} />
              <div className={styles.shieldRing2} />
              <div className={styles.shieldRing3} />

              {/* Orbiting lock particle */}
              <div className={styles.shieldOrbit}>
                <div className={styles.shieldOrbitDot}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
              </div>

              {/* Shield body */}
              <div className={styles.shieldBody}>
                <svg className={styles.shieldSvg} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="shBg" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="rgba(139,92,246,0.28)" />
                      <stop offset="100%" stopColor="rgba(168,85,247,0.12)" />
                    </linearGradient>
                    <linearGradient id="shStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="50%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                    <filter id="shGlow">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                  </defs>
                  {/* Filled body */}
                  <path
                    d="M50 5 L90 20 L90 55 C90 80 70 100 50 110 C30 100 10 80 10 55 L10 20 Z"
                    fill="url(#shBg)"
                    stroke="url(#shStroke)"
                    strokeWidth="2"
                    filter="url(#shGlow)"
                  />
                  {/* Inner highlight edge */}
                  <path
                    d="M50 14 L82 27 L82 55 C82 76 64 94 50 102 C36 94 18 76 18 55 L18 27 Z"
                    fill="none"
                    stroke="rgba(192,132,252,0.18)"
                    strokeWidth="1"
                  />
                  {/* Checkmark */}
                  <polyline
                    points="34,57 45,68 66,46"
                    stroke="url(#shStroke)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#shGlow)"
                  />
                </svg>

                {/* Zero breaches chip */}
                <div className={styles.shieldChip}>
                  <span className={styles.shieldChipVal}>0</span>
                  <span className={styles.shieldChipLabel}>Breaches</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section >

      {/* Testimonials */}
      < section className={styles.testimonials} >
        <div className={styles.sectionInner}>
          <div className={`${styles.sectionLabel} sr`}>Real Stories</div>
          <h2 className={`${styles.sectionTitle} sr`}>
            People finding their
            <br />
            <span className={styles.highlight}>calm and clarity</span>
          </h2>
          <div className={styles.testimonialGrid}>

            {/* Card 1 */}
            <div className={`${styles.testimonialCard} sr`}>
              <div className={styles.testimonialStars}>★★★★★</div>
              <p>&ldquo;Mind Mitra helped me identify my anxiety triggers over 3 weeks. I finally feel like I understand myself better.&rdquo;</p>
              <div className={styles.testimonialFooter}>
                <div className={styles.testimonialAuthor}>
                  <div className={`${styles.authorAvatar} ${styles.avatarTeal}`}>🌊</div>
                  <div>
                    <strong>Anonymous User</strong>
                    <span>Using Mind Mitra for 3 weeks</span>
                  </div>
                </div>
                <div className={styles.testimonialMoodBadge}>
                  <span className={styles.moodUp}>↑ 40%</span>
                  <span>mood score</span>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className={`${styles.testimonialCard} sr`} style={{ transitionDelay: '0.1s' }}>
              <div className={styles.testimonialStars}>★★★★★</div>
              <p>&ldquo;The Ghost Chat feature was perfect when I wasn&apos;t ready to share my name. It felt safe and judgment-free.&rdquo;</p>
              <div className={styles.testimonialFooter}>
                <div className={styles.testimonialAuthor}>
                  <div className={`${styles.authorAvatar} ${styles.avatarRose}`}>🌸</div>
                  <div>
                    <strong>Anonymous User</strong>
                    <span>Ghost mode · 2 months</span>
                  </div>
                </div>
                <div className={styles.testimonialMoodBadge}>
                  <span className={styles.moodUp}>↑ 28%</span>
                  <span>mood score</span>
                </div>
              </div>
            </div>

            {/* Card 3 */}
            <div className={`${styles.testimonialCard} sr`} style={{ transitionDelay: '0.2s' }}>
              <div className={styles.testimonialStars}>★★★★★</div>
              <p>&ldquo;Seeing my mood heatmap made me realize how much sleep affects my mental state. The insights are genuinely eye-opening.&rdquo;</p>
              <div className={styles.testimonialFooter}>
                <div className={styles.testimonialAuthor}>
                  <div className={`${styles.authorAvatar} ${styles.avatarAmber}`}>🌻</div>
                  <div>
                    <strong>Anonymous User</strong>
                    <span>Using dashboard · 5 weeks</span>
                  </div>
                </div>
                <div className={styles.testimonialMoodBadge}>
                  <span className={styles.moodUp}>↑ 55%</span>
                  <span>mood score</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section >

      {/* Final CTA */}
      < section className={styles.finalCta} >
        <div className={`${styles.ctaContainer} sr`}>
          <h2>Ready to start your journey to clarity?</h2>
          <p>No credit card required. No commitment. Just a safe space for your mind.</p>
          <div className={styles.ctaButtons}>
            <Link href="/auth" className={styles.ctaPrimary}>
              Get Started Free
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
            <Link href="/ghost-chat" className={styles.ctaSecondary}>Try Ghost Chat</Link>
          </div>
        </div>
      </section >

      {/* Footer */}
      < footer className={styles.footer} >
        {/* Top gradient border */}
        < div className={styles.footerTopBorder} />
        <div className={styles.footerInner}>

          {/* Brand Column */}
          <div className={styles.footerBrand}>
            <Link href="/" className={styles.footerLogo}>
              <svg width="28" height="28" viewBox="0 0 100 100" fill="none">
                <path d="M50 85C50 85 20 75 20 45C20 25 35 15 50 15C65 15 80 25 80 45C80 75 50 85 50 85Z" stroke="#8b5cf6" strokeWidth="4" strokeLinejoin="round" />
              </svg>
              <span>Mind Mitra</span>
            </Link>
            <p>A safe space for your mental wellness journey. Built with care in India 💜</p>
            {/* Social Icons */}
            <div className={styles.footerSocials}>
              <a href="#" aria-label="Instagram" className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="5" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
              </a>
              <a href="#" aria-label="Twitter" className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4l16 16M4 20L20 4" /></svg>
              </a>
              <a href="#" aria-label="GitHub" className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.66-.22.66-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0112 6.8c.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.16.58.67.48A10.01 10.01 0 0022 12c0-5.52-4.48-10-10-10z" /></svg>
              </a>
              <a href="#" aria-label="Discord" className={styles.socialIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" /><path d="M8.5 17s1 1 3.5 1 3.5-1 3.5-1M20.32 4.37A19.8 19.8 0 0015.9 3c-.18.33-.4.77-.54 1.12a18.3 18.3 0 00-6.72 0A12.1 12.1 0 008.1 3a19.7 19.7 0 00-4.43 1.37C1.24 8.36.62 12.24 1.28 16.06a20.1 20.1 0 006.07 3.06c.49-.66.93-1.36 1.3-2.1a12.9 12.9 0 01-2.05-.98c.17-.12.34-.25.5-.38a14.3 14.3 0 0012.2 0c.16.13.33.26.5.38-.65.38-1.34.7-2.06.98.37.74.81 1.44 1.3 2.1a20 20 0 006.08-3.06c.77-4.38-.67-8.22-3.8-11.69z" /></svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className={styles.footerCol}>
            <h4 className={styles.footerColTitle}>Quick Links</h4>
            <div className={styles.footerLinks}>
              <Link href="/">Home</Link>
              <Link href="/auth">Sign Up</Link>
              <Link href="/ghost-chat">Ghost Chat</Link>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/about">About Us</Link>
            </div>
          </div>

          {/* Features */}
          <div className={styles.footerCol}>
            <h4 className={styles.footerColTitle}>Features</h4>
            <div className={styles.footerLinks}>
              <Link href="/express/chat">AI Chat</Link>
              <Link href="/express/voice">Voice Analysis</Link>
              <Link href="/express/video">Video Sessions</Link>
              <Link href="/journal">Journal</Link>
              <Link href="/ghost-chat">Anonymous Mode</Link>
            </div>
          </div>

          {/* Support */}
          <div className={styles.footerCol}>
            <h4 className={styles.footerColTitle}>Support</h4>
            <div className={styles.footerLinks}>
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Service</a>
              <a href="tel:+918888817666">iCall: 9152987821</a>
              <a href="tel:+914166620303">Vandrevala: 1860-2662-345</a>
              <a href="tel:+911800599-0019">NIMHANS: 080-46110007</a>
            </div>
          </div>

        </div>
        <div className={styles.footerBottom}>
          <p className={styles.disclaimer}>
            <strong>Important:</strong> Mind Mitra is an emotional support platform, not a medical service.
            If you are in crisis, please contact the nearest hospital or a mental health professional.
          </p>
          <p className={styles.copyright}>© 2026 Mind Mitra. Built with 💜 for mental wellness in India.</p>
        </div>
      </footer >
    </main >
  );
}
