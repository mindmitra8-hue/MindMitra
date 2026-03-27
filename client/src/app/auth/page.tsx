'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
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
                {/* Ambient orbs */}
                <div className={styles.orb1} />
                <div className={styles.orb2} />
                <div className={styles.orb3} />

                {/* Grid overlay */}
                <div className={styles.leftGrid} />

                {/* Top — logo */}
                <Link href="/" className={styles.leftLogo}>
                    <svg width="32" height="32" viewBox="0 0 100 100" fill="none">
                        <defs>
                            <linearGradient id="lp-grad" x1="20" y1="20" x2="80" y2="80">
                                <stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#c084fc" />
                            </linearGradient>
                        </defs>
                        <path d="M50 85C50 85 20 75 20 45C20 25 35 15 50 15C65 15 80 25 80 45C80 75 50 85 50 85Z"
                            stroke="url(#lp-grad)" strokeWidth="4" strokeLinejoin="round" fill="none" />
                        <path d="M50 25V75M35 35C35 35 40 45 50 45C60 45 65 35 65 35"
                            stroke="url(#lp-grad)" strokeWidth="4" strokeLinecap="round" fill="none" />
                    </svg>
                    <span>Mind Mitra</span>
                </Link>

                {/* Centre — illustration */}
                <div className={styles.leftCenter}>
                    {/* Concentric glow rings */}
                    <div className={styles.glowRings}>
                        <div className={styles.ring1} />
                        <div className={styles.ring2} />
                        <div className={styles.ring3} />
                        {/* Centre icon */}
                        <div className={styles.ringCenter}>
                            <svg width="48" height="48" viewBox="0 0 100 100" fill="none">
                                <defs>
                                    <linearGradient id="ic-grad" x1="20" y1="20" x2="80" y2="80">
                                        <stop stopColor="#a78bfa" /><stop offset="1" stopColor="#c084fc" />
                                    </linearGradient>
                                </defs>
                                <path d="M50 85C50 85 20 75 20 45C20 25 35 15 50 15C65 15 80 25 80 45C80 75 50 85 50 85Z"
                                    stroke="url(#ic-grad)" strokeWidth="4" strokeLinejoin="round" fill="rgba(139,92,246,0.15)" />
                                <path d="M50 25V75M35 35C35 35 40 45 50 45C60 45 65 35 65 35"
                                    stroke="url(#ic-grad)" strokeWidth="4" strokeLinecap="round" fill="none" />
                            </svg>
                        </div>
                    </div>

                    {/* Headline */}
                    <div className={styles.leftHero}>
                        <h2>Your private<br /><span>mental sanctuary</span></h2>
                        <p>A safe, encrypted space to express, reflect, and grow. No judgment — only understanding.</p>
                    </div>

                    {/* Feature pills */}
                    <div className={styles.leftPills}>
                        <div className={styles.pill}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                            End-to-end encrypted
                        </div>
                        <div className={styles.pill}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                            No data selling
                        </div>
                        <div className={styles.pill}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><path d="M8 12l2 2 4-4" /></svg>
                            100% anonymous option
                        </div>
                    </div>
                </div>

                {/* Bottom tagline */}
                <p className={styles.leftTagline}>Talk. Reflect. Heal.</p>
            </div>

            {/* ══════════════ RIGHT PANEL ══════════════ */}
            <div className={styles.rightPanel}>
                <div className={styles.authCard}>

                    {/* Heading */}
                    <div className={styles.cardHeading}>
                        <h1>{isLogin ? 'Welcome back' : 'Create account'}</h1>
                        <p>{isLogin
                            ? 'Sign in to access your personal sanctuary'
                            : 'Start your mental wellness journey today'
                        }</p>
                    </div>

                    {/* Tab Switch */}
                    <div className={styles.tabSwitch}>
                        <button
                            className={`${styles.tabBtn} ${isLogin ? styles.tabActive : ''}`}
                            onClick={() => { setIsLogin(true); setError(''); }}
                            id="tab-signin"
                        >Sign In</button>
                        <button
                            className={`${styles.tabBtn} ${!isLogin ? styles.tabActive : ''}`}
                            onClick={() => { setIsLogin(false); setError(''); }}
                            id="tab-signup"
                        >Sign Up</button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className={styles.form} noValidate>
                        {!isLogin && (
                            <div className={styles.fieldGroup}>
                                <label htmlFor="username" className={styles.fieldLabel}>Username</label>
                                <div className={styles.fieldWrap}>
                                    <svg className={styles.fieldIcon} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
                                    </svg>
                                    <input
                                        type="text" id="username" name="username"
                                        className={styles.fieldInput}
                                        placeholder="Choose a username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        required={!isLogin}
                                        autoComplete="username"
                                    />
                                </div>
                            </div>
                        )}

                        <div className={styles.fieldGroup}>
                            <label htmlFor="email" className={styles.fieldLabel}>Email address</label>
                            <div className={styles.fieldWrap}>
                                <svg className={styles.fieldIcon} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                                </svg>
                                <input
                                    type="email" id="email" name="email"
                                    className={styles.fieldInput}
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        <div className={styles.fieldGroup}>
                            <div className={styles.fieldLabelRow}>
                                <label htmlFor="password" className={styles.fieldLabel}>Password</label>
                                {isLogin && <a href="#" className={styles.forgotLink}>Forgot password?</a>}
                            </div>
                            <div className={styles.fieldWrap}>
                                <svg className={styles.fieldIcon} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
                                </svg>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password" name="password"
                                    className={styles.fieldInput}
                                    placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                                />
                                <button type="button" className={styles.eyeBtn}
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}>
                                    {showPassword ? (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
                                            <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
                                            <line x1="1" y1="1" x2="23" y2="23" />
                                        </svg>
                                    ) : (
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>

                        {!isLogin && (
                            <div className={styles.fieldGroup}>
                                <label htmlFor="confirmPassword" className={styles.fieldLabel}>Confirm Password</label>
                                <div className={styles.fieldWrap}>
                                    <svg className={styles.fieldIcon} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
                                    </svg>
                                    <input
                                        type="password"
                                        id="confirmPassword" name="confirmPassword"
                                        className={styles.fieldInput}
                                        placeholder="Confirm your password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        required={!isLogin}
                                        autoComplete="new-password"
                                    />
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className={styles.errorBox}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button type="submit" id="auth-submit-btn" className={styles.submitBtn} disabled={isLoading}>
                            {isLoading
                                ? <span className={styles.spinner} />
                                : isLogin ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className={styles.orDivider}><span>or</span></div>

                    {/* Ghost Chat button */}
                    <button id="ghost-chat-btn" className={styles.ghostBtn}
                        onClick={() => router.push('/ghost-chat')}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 3a7 7 0 00-7 7v9l2-2h12l2 2V10a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Continue Anonymously
                    </button>

                    {/* Privacy note */}
                    <p className={styles.privacyNote}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                        Encrypted &amp; never sold to third parties.&nbsp;
                        <strong>Not a medical service.</strong>
                    </p>
                </div>
            </div>
        </main>
    );
}
