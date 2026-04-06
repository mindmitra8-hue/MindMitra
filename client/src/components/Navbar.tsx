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
        <nav className="navbar">
            <div className="logo-container">
                <Link href="/dashboard" style={{ textDecoration: 'none' }}>
                    <span className="logo-text" style={{ 
                        fontFamily: "var(--font-heading)",
                        fontSize: "1.2rem",
                        fontWeight: 700,
                        background: "linear-gradient(90deg, #A855F7, #D946EF)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent"
                    }}>
                        MindMitra
                    </span>
                </Link>
            </div>

            <ul className="nav-links">
                <li>
                    <Link href="/dashboard" className={pathname === '/dashboard' ? 'active' : ''}>
                        Dashboard
                    </Link>
                </li>
                <li>
                    <Link href="/express/chat" className={pathname === '/express/chat' ? 'active' : ''}>
                        Sessions
                    </Link>
                </li>
                <li>
                    <Link href="/journal" className={pathname?.startsWith('/journal') ? 'active' : ''}>
                        Journal
                    </Link>
                </li>
                <li>
                    <Link href="/ghost-chat" className={pathname === '/ghost-chat' ? 'active' : ''}>
                        Ghost Chat
                    </Link>
                </li>
            </ul>

            <div className="nav-actions">
                <span className="material-symbols-outlined" style={{ color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}>notifications</span>
                <span className="material-symbols-outlined" style={{ color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}>settings</span>
                <Link
                    href="/profile"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        textDecoration: 'none',
                        padding: '0.2rem',
                        borderRadius: '50%',
                        border: '2px solid rgba(139,92,246,0.3)',
                    }}
                >
                    <span style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: 'linear-gradient(135deg,#7c3aed,#ec4899)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.7rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                    }}>
                        {user?.username?.slice(0, 2).toUpperCase() || 'M'}
                    </span>
                </Link>
            </div>
        </nav>
    );
}

