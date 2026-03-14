'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function Navbar() {
    const pathname = usePathname();
    const [isScrolled, setIsScrolled] = useState(false);
    const [user, setUser] = useState<{ username: string } | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Pages where navbar should never appear
    const isLandingPage = pathname === '/';
    const isAuthPage = pathname === '/auth';

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        // Check if user is logged in - re-check on every route change
        const checkAuth = async () => {
            setIsLoading(true);
            try {
                const res = await fetch('/api/auth/me');
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                } else {
                    setUser(null);
                }
            } catch {
                setUser(null);
            }
            setIsLoading(false);
        };
        checkAuth();
    }, [pathname]); // Re-check on route changes

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            setUser(null);
            window.location.href = '/';
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    // Don't render navbar on landing page or auth page
    if (isLandingPage || isAuthPage) {
        return null;
    }

    // Don't render navbar if not logged in (they should see landing page header instead)
    if (!isLoading && !user) {
        return null;
    }

    // Don't show anything while loading
    if (isLoading) {
        return null;
    }

    return (
        <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
            <div className="logo-container">
                <Link href="/dashboard">
                    <svg className="logo-icon" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="logo-grad" x1="20" y1="20" x2="80" y2="80">
                                <stop stopColor="#8b5cf6" />
                                <stop offset="1" stopColor="#a855f7" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M50 85C50 85 20 75 20 45C20 25 35 15 50 15C65 15 80 25 80 45C80 75 50 85 50 85Z"
                            stroke="url(#logo-grad)"
                            strokeWidth="3"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M50 25V75M35 35C35 35 40 45 50 45C60 45 65 35 65 35"
                            stroke="url(#logo-grad)"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                    </svg>
                    <span className="logo-text">Mind Mitra</span>
                </Link>
            </div>

            <ul className="nav-links">
                <li>
                    <Link href="/dashboard" className={pathname === '/dashboard' ? 'active' : ''}>
                        Dashboard
                    </Link>
                </li>
                <li>
                    <Link href="/journal" className={pathname === '/journal' ? 'active' : ''}>
                        Journal
                    </Link>
                </li>
                <li>
                    <Link href="/about" className={pathname === '/about' ? 'active' : ''}>
                        About
                    </Link>
                </li>
                <li>
                    <Link href="/express" className={pathname?.startsWith('/express') ? 'active' : ''}>
                        Express
                    </Link>
                </li>
            </ul>

            <div className="nav-actions">
                <Link
                    href="/profile"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        textDecoration: 'none',
                        padding: '0.3rem 0.7rem 0.3rem 0.3rem',
                        borderRadius: '999px',
                        border: '1px solid rgba(139,92,246,0.2)',
                        background: pathname === '/profile' ? 'rgba(139,92,246,0.1)' : 'transparent',
                        transition: 'background 0.2s',
                    }}
                >
                    <span style={{
                        width: '28px', height: '28px', borderRadius: '50%',
                        background: 'linear-gradient(135deg,#7c3aed,#ec4899)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.7rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                    }}>
                        {user?.username?.slice(0, 2).toUpperCase()}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>
                        {user?.username}
                    </span>
                </Link>
                <Link href="/ghost-chat" className="btn-ghost">
                    Ghost Chat
                </Link>
                <button className="btn-ghost" onClick={handleLogout}>
                    Logout
                </button>
            </div>
        </nav>
    );
}

