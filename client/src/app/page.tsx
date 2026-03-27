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

/* ─── Scroll Reveal Hook ─── */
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

      {/* ═══════════ HIGH FIDELITY TOOLS (Features) ═══════════ */}
      <section className={styles.featuresSection}>
        <div className={styles.featuresSectionInner}>
          <div className={`${styles.featuresSectionHeader} sr`}>
            <h2 className={styles.featuresSectionTitle}>High-Fidelity Tools</h2>
            <p className={styles.featuresSectionSub}>We provide rich yet emotionally-guided experiences with intelligent tools tailored for your personal emotional wellness journey.</p>
            <a href="#" className={styles.featuresViewAll}>VIEW ALL FEATURES →</a>
          </div>

          <div className={styles.featuresGrid2}>
            {/* Voice Analysis — tall left card */}
            <div className={`${styles.featureCardPrimary} sr`}>
              <div className={styles.fcIcon}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
                </svg>
              </div>
              <h3>Voice Analysis</h3>
              <p>Our neural networks analyze vocal frequencies and stress patterns in real-time to detect emotional states at a granular level that text alone can't.</p>
              <div className={styles.fcMeta}>
                <span className={styles.fcMetaBadge}>🎙 Real-time Analysis</span>
              </div>
              <div className={styles.fcWaveRow}>
                {[4,7,11,9,14,8,6,12,5,10,13,7,9,4,11].map((h, i) => (
                  <div key={i} className={styles.fcWaveBar} style={{ height: `${h * 2}px`, animationDelay: `${i * 0.08}s` }} />
                ))}
              </div>
            </div>

            {/* Right column stacked cards */}
            <div className={styles.featuresRightCol}>
              {/* Text Journal */}
              <div className={`${styles.featureCardSecondary} sr`} style={{ transitionDelay: '0.1s' }}>
                <div className={styles.fcSmallHeader}>
                  <div className={styles.fcIconSm}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                    </svg>
                  </div>
                  <h3>Text Journal</h3>
                </div>
                <p>Thoughtfully template your journal that remembers key themes throughout the conversation flow.</p>
                <div className={styles.fcBarChart}>
                  {[60, 80, 45, 90, 65, 75, 55].map((h, i) => (
                    <div key={i} className={styles.fcBarChartBar} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>

              {/* Ghost Mode */}
              <div className={`${styles.featureCardSecondary} sr`} style={{ transitionDelay: '0.2s' }}>
                <div className={styles.fcSmallHeader}>
                  <div className={styles.fcIconSm}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                  </div>
                  <h3>Ghost Mode</h3>
                </div>
                <p>When privacy means everything, Ghost Mode lets you share without leaving a trace. Fully anonymous, zero authentication required.</p>
                <div className={styles.fcToggleRow}>
                  <span className={styles.fcToggleLabel}>Ghost Mode</span>
                  <div className={styles.fcToggle}>
                    <div className={styles.fcToggleKnob} />
                  </div>
                </div>
              </div>

              {/* Predictive Analysis */}
              <div className={`${styles.featureCardSecondary} sr`} style={{ transitionDelay: '0.3s' }}>
                <div className={styles.fcSmallHeader}>
                  <div className={styles.fcIconSm}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                    </svg>
                  </div>
                  <h3>Predictive Analysis</h3>
                </div>
                <p>Anticipate emotional shifts before they peak — our algorithm reads micro-signals from habit tracking.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ THE SANCTUARY EXPERIENCE (Testimonials) ═══════════ */}
      <section className={styles.sanctuarySection}>
        <div className={styles.sanctuarySectionInner}>
          <div className={`${styles.sanctuaryHeader} sr`}>
            <h2 className={styles.sanctuaryTitle}>The Sanctuary Experience</h2>
            <p className={styles.sanctuarySub}>Hear from those who&apos;ve found real balance and wellness on our inner media.</p>
          </div>

          <div className={styles.testimonialRow}>
            <div className={`${styles.testimonialCardNew} sr`}>
              <div className={styles.tcStars}>★★★★★</div>
              <p className={styles.tcQuote}>&ldquo;The emotional analysis research scores is the only credible service I&apos;ve encountered that delivers actionable emotional insights based on real time data inputs.&rdquo;</p>
              <div className={styles.tcAuthor}>
                <div className={styles.tcAvatar} style={{ background: 'linear-gradient(135deg, #4c1d95, #7c3aed)' }}>S</div>
                <div>
                  <strong>Shreya K.</strong>
                  <span>Using Mind Mitra for 6 weeks</span>
                </div>
              </div>
            </div>

            {/* Center featured card */}
            <div className={`${styles.testimonialCardFeatured} sr`} style={{ transitionDelay: '0.1s' }}>
              <div className={styles.tcStars}>★★★★★</div>
              <p className={styles.tcQuoteFeatured}>&ldquo;Really, a mental well app that does not feel like a therapy tool.&rdquo;</p>
              <div className={styles.tcAuthorFeatured}>
                <div className={styles.tcAvatarFeatured} style={{ background: 'linear-gradient(135deg, #0e7490, #0891b2)' }}>R</div>
                <div>
                  <strong>Rohan M.</strong>
                  <span>Ghost mode · 2 months</span>
                </div>
              </div>
            </div>

            <div className={`${styles.testimonialCardNew} sr`} style={{ transitionDelay: '0.2s' }}>
              <div className={styles.tcStars}>★★★★★</div>
              <p className={styles.tcQuote}>&ldquo;The wellness dashboard made me realize how deeply sleep patterns affect my emotional state — the actionable data insights are genuinely eye-opening and effective.&rdquo;</p>
              <div className={styles.tcAuthor}>
                <div className={styles.tcAvatar} style={{ background: 'linear-gradient(135deg, #7c2d12, #c2410c)' }}>V</div>
                <div>
                  <strong>Vibha T.</strong>
                  <span>Using dashboard · 5 weeks</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ SANCTUARY ACCESS (Pricing) ═══════════ */}
      <section className={styles.pricingSection}>
        <div className={styles.pricingSectionInner}>
          <div className={`${styles.pricingHeader} sr`}>
            <h2 className={styles.pricingTitle}>Sanctuary Access</h2>
            <p className={styles.pricingSub}>Choose the depth of your journey.</p>
          </div>

          <div className={styles.pricingGrid}>
            {/* Free Plan */}
            <div className={`${styles.pricingCard} sr`}>
              <div className={styles.pricingPlanName}>In-it Mellow</div>
              <div className={styles.pricingAmount}>
                <span className={styles.pricingCurrency}>₹</span>
                <span className={styles.pricingNumber}>24</span>
                <span className={styles.pricingPeriod}>/month</span>
              </div>
              <ul className={styles.pricingFeatures}>
                <li><span className={styles.pfCheck}>✓</span> Basic Emotional Analysis</li>
                <li><span className={styles.pfCheck}>✓</span> Unlimited Text Journaling</li>
                <li><span className={styles.pfCheck}>✓</span> Community Access</li>
              </ul>
              <Link href="/auth" className={styles.pricingBtnSecondary}>Start Here</Link>
            </div>

            {/* Pro Plan */}
            <div className={`${styles.pricingCardPro} sr`} style={{ transitionDelay: '0.1s' }}>
              <div className={styles.pricingBestLabel}>⬡ Best Value</div>
              <div className={styles.pricingPlanName}>Co-deep</div>
              <div className={styles.pricingAmount}>
                <span className={styles.pricingCurrency}>₹</span>
                <span className={styles.pricingNumber}>89</span>
                <span className={styles.pricingPeriod}>/month</span>
              </div>
              <ul className={styles.pricingFeatures}>
                <li><span className={styles.pfCheck}>✓</span> Up to 5 Family Members</li>
                <li><span className={styles.pfCheck}>✓</span> 8 Therapeutic Workflows</li>
                <li><span className={styles.pfCheck}>✓</span> Daily Challenges &amp; Insights</li>
                <li><span className={styles.pfCheck}>✓</span> Group Facilitator Access</li>
              </ul>
              <Link href="/auth" className={styles.pricingBtnPrimary}>Upgrade to Co-deep</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════ FINAL CTA ═══════════ */}
      <section className={styles.finalCta}>
        <div className={`${styles.finalCtaInner} sr`}>
          <h2 className={styles.finalCtaTitle}>
            Ready to enter<br />the observatory?
          </h2>
          <p className={styles.finalCtaSub}>Your data is yours. Your voice is yours. The sanctuary awaits.</p>
          <Link href="/auth" className={styles.finalCtaBtn}>Access Now</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerTopBorder} />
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
      </footer>
    </main>
  );
}
