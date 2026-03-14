'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './FocusCards.module.css';

export interface FocusCard {
    title: string;
    description: string;
    src: string;
    tag: string;
    href: string;
    icon: React.ReactNode;
}

function Card({
    card,
    index,
    hovered,
    setHovered,
}: {
    card: FocusCard;
    index: number;
    hovered: number | null;
    setHovered: (v: number | null) => void;
}) {
    const isBlurred = hovered !== null && hovered !== index;
    const isFocused = hovered === index;

    return (
        <Link
            href={card.href}
            className={`${styles.card} ${isBlurred ? styles.blurred : ''} ${isFocused ? styles.focused : ''}`}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
        >
            {/* Background image */}
            <Image
                src={card.src}
                alt={card.title}
                fill
                className={styles.cardImage}
                sizes="(max-width: 768px) 90vw, 25vw"
            />

            {/* Always-visible overlay */}
            <div className={styles.overlay} />

            {/* Tag */}
            <span className={styles.tag}>{card.tag}</span>

            {/* Bottom content — slides up on hover */}
            <div className={styles.cardContent}>
                <div className={styles.iconWrap}>{card.icon}</div>
                <h3 className={styles.cardTitle}>{card.title}</h3>
                <p className={styles.cardDesc}>{card.description}</p>
                <span className={styles.cta}>
                    Open
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M9 18l6-6-6-6" />
                    </svg>
                </span>
            </div>
        </Link>
    );
}

export function FocusCards({ cards }: { cards: FocusCard[] }) {
    const [hovered, setHovered] = useState<number | null>(null);
    const handleSet = useCallback((v: number | null) => setHovered(v), []);

    return (
        <div className={styles.grid}>
            {cards.map((card, i) => (
                <Card
                    key={card.href}
                    card={card}
                    index={i}
                    hovered={hovered}
                    setHovered={handleSet}
                />
            ))}
        </div>
    );
}
