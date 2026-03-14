'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        username: '', email: '', password: '', confirmPassword: '',
    });
    const router = useRouter();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            if (!isLogin) {
                if (formData.password !== formData.confirmPassword) {
                    setError('Passwords do not match'); setIsLoading(false); return;
                }
                if (formData.password.length < 6) {
                    setError('Password must be at least 6 characters'); setIsLoading(false); return;
                }
                if (formData.username.length < 3) {
                    setError('Username must be at least 3 characters'); setIsLoading(false); return;
                }
            }
            const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
            const payload = isLogin
                ? { email: formData.email, password: formData.password }
                : { username: formData.username, email: formData.email, password: formData.password };

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Something went wrong'); setIsLoading(false); return; }
            if (!isLogin) {
                localStorage.removeItem('mindmitra_onboarding_complete');
                localStorage.setItem('mindmitra_new_user', 'true');
            }
            router.push('/dashboard');
        } catch {
            setError('Unable to connect. Please try again.');
            setIsLoading(false);
        }
    };

    return (
        <main className={styles.main}>

            {/* ══════════════ LEFT PANEL ══════════════ */}
            <div className={styles.leftPanel}>
                {/* Ambient blobs matching app's bg-orb style */}
                <div className={styles.blobPurple} />
                <div className={styles.blobPink} />

                {/* SVG Illustration */}
                <div className={styles.illustrationWrap}>
                    <svg viewBox="0 0 400 500" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.svg}>
                        <defs>
                            <radialGradient id="bodyGrad" cx="50%" cy="35%" r="55%">
                                <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.95" />
                                <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.4" />
                            </radialGradient>
                            <radialGradient id="orbA" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.5" />
                                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                            </radialGradient>
                            <radialGradient id="orbB" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ec4899" stopOpacity="0.45" />
                                <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
                            </radialGradient>
                            <radialGradient id="orbC" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                                <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
                            </radialGradient>
                            <filter id="glow"><feGaussianBlur stdDeviation="10" /></filter>
                            <filter id="glow4"><feGaussianBlur stdDeviation="5" /></filter>
                        </defs>

                        {/* ── Floating orbs ── */}
                        <g className={styles.floatA}>
                            <circle cx="72" cy="105" r="55" fill="url(#orbA)" filter="url(#glow)" />
                            <circle cx="72" cy="105" r="30" fill="rgba(139,92,246,0.22)" />
                            <circle cx="72" cy="105" r="13" fill="rgba(196,181,253,0.4)" />
                        </g>
                        <g className={styles.floatB}>
                            <circle cx="328" cy="78" r="40" fill="url(#orbB)" filter="url(#glow)" />
                            <circle cx="328" cy="78" r="22" fill="rgba(236,72,153,0.25)" />
                            <circle cx="328" cy="78" r="9" fill="rgba(249,168,212,0.45)" />
                        </g>
                        <g className={styles.floatC}>
                            <circle cx="50" cy="285" r="25" fill="url(#orbC)" filter="url(#glow4)" />
                            <circle cx="50" cy="285" r="12" fill="rgba(129,140,248,0.28)" />
                        </g>
                        <g className={styles.floatA}>
                            <circle cx="348" cy="355" r="18" fill="url(#orbB)" filter="url(#glow4)" />
                            <circle cx="348" cy="355" r="8" fill="rgba(236,72,153,0.35)" />
                        </g>
                        <g className={styles.floatB}>
                            <circle cx="215" cy="38" r="12" fill="rgba(139,92,246,0.35)" />
                            <circle cx="215" cy="38" r="5" fill="rgba(196,181,253,0.55)" />
                        </g>
                        <g className={styles.floatC}>
                            <circle cx="95" cy="425" r="30" fill="url(#orbA)" filter="url(#glow4)" />
                            <circle cx="95" cy="425" r="14" fill="rgba(139,92,246,0.22)" />
                        </g>

                        {/* ── Neural connecting lines ── */}
                        <line x1="155" y1="145" x2="72" y2="105" stroke="rgba(139,92,246,0.18)" strokeWidth="1" strokeDasharray="4 7" />
                        <line x1="245" y1="145" x2="328" y2="78" stroke="rgba(236,72,153,0.15)" strokeWidth="1" strokeDasharray="4 7" />
                        <line x1="155" y1="185" x2="50" y2="285" stroke="rgba(129,140,248,0.14)" strokeWidth="1" strokeDasharray="3 8" />

                        {/* ── Glow behind figure ── */}
                        <ellipse cx="200" cy="290" rx="88" ry="125" fill="url(#orbA)" filter="url(#glow)" opacity="0.55" />

                        {/* ── Body ── */}
                        <path d="M153 228 Q138 278 128 375 Q158 416 200 420 Q242 416 272 375 Q262 278 247 228 Q222 208 200 206 Q178 208 153 228Z"
                            fill="url(#bodyGrad)" opacity="0.78" />
                        <path d="M166 236 Q155 282 150 360 Q174 397 200 400 Q226 397 250 360 Q245 282 234 236 Q218 220 200 218 Q182 220 166 236Z"
                            fill="rgba(196,181,253,0.1)" />

                        {/* Neck */}
                        <rect x="191" y="176" width="18" height="36" rx="9" fill="url(#bodyGrad)" opacity="0.85" />

                        {/* Head */}
                        <ellipse cx="200" cy="150" rx="44" ry="50" fill="url(#bodyGrad)" opacity="0.88" />
                        <ellipse cx="192" cy="128" rx="22" ry="13" fill="rgba(196,181,253,0.25)" transform="rotate(-12,192,128)" />

                        {/* Shoulders */}
                        <ellipse cx="145" cy="226" rx="30" ry="14" fill="url(#bodyGrad)" opacity="0.72" transform="rotate(-20,145,226)" />
                        <ellipse cx="255" cy="226" rx="30" ry="14" fill="url(#bodyGrad)" opacity="0.72" transform="rotate(20,255,226)" />

                        {/* Arms */}
                        <path d="M145 226 Q112 268 105 316" stroke="url(#bodyGrad)" strokeWidth="20" strokeLinecap="round" fill="none" opacity="0.65" />
                        <path d="M255 226 Q288 268 295 316" stroke="url(#bodyGrad)" strokeWidth="20" strokeLinecap="round" fill="none" opacity="0.65" />
                    </svg>
                </div>

                {/* Minimal tagline only */}
                <p className={styles.leftTagline}>Talk. Reflect. Heal.</p>
            </div>

            {/* ══════════════ RIGHT PANEL ══════════════ */}
            <div className={styles.rightPanel}>
                <div className={`glass-card ${styles.authCard}`}>

                    {/* Header */}
                    <div className={styles.cardHeader}>
                        <h1>{isLogin ? 'Welcome back' : 'Create account'}</h1>
                        <p>{isLogin
                            ? 'Sign in to access your personalized dashboard'
                            : 'Start your mental wellness journey today'}
                        </p>
                    </div>

                    {/* Tabs */}
                    <div className={styles.tabs}>
                        <button
                            className={`${styles.tab} ${isLogin ? styles.active : ''}`}
                            onClick={() => { setIsLogin(true); setError(''); }}
                        >Sign In</button>
                        <button
                            className={`${styles.tab} ${!isLogin ? styles.active : ''}`}
                            onClick={() => { setIsLogin(false); setError(''); }}
                        >Sign Up</button>
                    </div>

                    {/* Form — uses global .form-group / .form-label / .form-input */}
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {!isLogin && (
                            <div className="form-group">
                                <label htmlFor="username" className="form-label">Username</label>
                                <input type="text" id="username" name="username"
                                    className="form-input" placeholder="Choose a username"
                                    value={formData.username} onChange={handleChange}
                                    required={!isLogin} autoComplete="username" />
                            </div>
                        )}
                        <div className="form-group">
                            <label htmlFor="email" className="form-label">Email</label>
                            <input type="email" id="email" name="email"
                                className="form-input" placeholder="Enter your email"
                                value={formData.email} onChange={handleChange}
                                required autoComplete="email" />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password" className="form-label">Password</label>
                            <input type="password" id="password" name="password"
                                className="form-input" placeholder="Enter your password"
                                value={formData.password} onChange={handleChange}
                                required autoComplete={isLogin ? 'current-password' : 'new-password'} />
                        </div>
                        {!isLogin && (
                            <div className="form-group">
                                <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                                <input type="password" id="confirmPassword" name="confirmPassword"
                                    className="form-input" placeholder="Confirm your password"
                                    value={formData.confirmPassword} onChange={handleChange}
                                    required={!isLogin} autoComplete="new-password" />
                            </div>
                        )}

                        {error && <p className="form-error">{error}</p>}

                        <button type="submit" className={`btn-primary ${styles.submitBtn}`} disabled={isLoading}>
                            {isLoading
                                ? <span className={styles.spinner} />
                                : isLogin ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>

                    <div className={styles.divider}><span>or</span></div>

                    <button className={`btn-secondary ${styles.ghostBtn}`} onClick={() => router.push('/ghost-chat')}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                        Continue Anonymously
                    </button>

                    <p className={styles.privacyNote}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                        Your data is encrypted and never sold to third parties.
                        <br /><strong>This platform does not provide medical diagnosis.</strong>
                    </p>
                </div>
            </div>
        </main>
    );
}
