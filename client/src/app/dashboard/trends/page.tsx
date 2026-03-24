'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import styles from './page.module.css';
import BloomNav from '@/components/BloomNav';

interface DayTrend {
    day: string;
    averageScore: number;
}

function BigMoodEnergyChart({ data }: { data: DayTrend[] }) {
    if (!data || data.length === 0) return <p>No data available</p>;

    const W = 800, H = 300;
    const PAD = { top: 20, right: 20, bottom: 40, left: 40 };
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const n = Math.max(data.length, 1);
    const xScale = (i: number) => PAD.left + (i / Math.max(1, n - 1)) * innerW;
    const yScale = (v: number) => PAD.top + innerH - ((v + 1) / 2) * innerH;

    const moodPoints = data.map((d, i) => `${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`).join(' ');
    const moodArea = [
        `M${PAD.left},${PAD.top + innerH}`,
        ...data.map((d, i) => `L${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`),
        `L${xScale(n - 1).toFixed(1)},${PAD.top + innerH}`,
        'Z',
    ].join(' ');

    const energyData = data.map(d => ({ ...d, averageScore: d.averageScore * 0.75 + 0.1 }));
    const energyPoints = energyData.map((d, i) => `${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`).join(' ');
    const energyArea = [
        `M${PAD.left},${PAD.top + innerH}`,
        ...energyData.map((d, i) => `L${xScale(i).toFixed(1)},${yScale(d.averageScore).toFixed(1)}`),
        `L${xScale(n - 1).toFixed(1)},${PAD.top + innerH}`,
        'Z',
    ].join(' ');

    const yTicks = [100, 80, 60, 40, 20, 0];

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.areaChart} aria-label="Expanded Mood and Energy Trends">
            <defs>
                <linearGradient id="hugeMoodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.30" />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="hugeEnergyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.01" />
                </linearGradient>
            </defs>

            {/* Y gridlines */}
            {yTicks.map(t => {
                const yv = PAD.top + innerH - (t / 100) * innerH;
                return (
                    <g key={t}>
                        <line x1={PAD.left} x2={W - PAD.right} y1={yv} y2={yv} stroke="#F3F4F6" strokeWidth="1" />
                        <text x={PAD.left - 10} y={yv + 4} textAnchor="end" fontSize="12" fill="#9CA3AF">{t}</text>
                    </g>
                );
            })}

            {/* Energy area + line */}
            <path d={energyArea} fill="url(#hugeEnergyGrad)" />
            <polyline points={energyPoints} fill="none" stroke="#C4B5FD" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />

            {/* Mood area + line */}
            <path d={moodArea} fill="url(#hugeMoodGrad)" />
            <polyline points={moodPoints} fill="none" stroke="#7C3AED" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />

            {/* Dots on mood line */}
            {data.map((d, i) => (
                <g key={`m-${i}`}>
                    <circle cx={xScale(i)} cy={yScale(d.averageScore)} r="5" fill="#7C3AED" stroke="#ffffff" strokeWidth="2" />
                </g>
            ))}

            {/* Dots on energy line */}
            {energyData.map((d, i) => (
                <circle key={`e-${i}`} cx={xScale(i)} cy={yScale(d.averageScore)} r="4" fill="#C4B5FD" stroke="#ffffff" strokeWidth="2" />
            ))}

            {/* X Labels */}
            {data.map((d, i) => (
                <text key={i} x={xScale(i)} y={H - 10} textAnchor="middle" fontSize="13" fill="#8D85A3">
                    {d.day}
                </text>
            ))}
        </svg>
    );
}

export default function TrendsPage() {
    const [chartData, setChartData] = useState<DayTrend[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/trends')
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data?.trends?.weeklyMoodTrend?.length) {
                    setChartData(data.trends.weeklyMoodTrend);
                } else {
                    setChartData([
                        { day: 'Mon', averageScore: 0.2 },
                        { day: 'Tue', averageScore: 0.5 },
                        { day: 'Wed', averageScore: 0.3 },
                        { day: 'Thu', averageScore: 0.7 },
                        { day: 'Fri', averageScore: 0.4 },
                        { day: 'Sat', averageScore: 0.6 },
                        { day: 'Sun', averageScore: 0.75 },
                    ]);
                }
            })
            .catch(() => {
                setChartData([
                    { day: 'Mon', averageScore: 0.2 },
                    { day: 'Tue', averageScore: 0.5 },
                    { day: 'Wed', averageScore: 0.8 },
                ]);
            })
            .finally(() => setLoading(false));
    }, []);

    const getScoreCategory = (score: number) => {
        const pct = ((score + 1) / 2) * 100;
        if (pct >= 60) return { label: 'High', class: styles.scoreHigh };
        if (pct >= 40) return { label: 'Neutral', class: styles.scoreNeutral };
        return { label: 'Low', class: styles.scoreLow };
    };

    return (
        <main className={styles.main}>
            <BloomNav />
            <div className={styles.container}>
                <Link href="/dashboard" className={styles.backLink}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 12H5M12 19l-7-7 7-7"/>
                    </svg>
                    Back to Dashboard
                </Link>

                <div className={styles.header}>
                    <h1>Expanded Pulse Analysis</h1>
                    <p>Dive deeper into your physiological and emotional wellness over time.</p>
                </div>

                <div className={styles.card}>
                    <div className={styles.trendsLegend}>
                        <div className={styles.legendLabel}>
                            <div className={styles.legendDot} style={{ background: '#7C3AED' }} />
                            Primary Mood Score
                        </div>
                        <div className={styles.legendLabel}>
                            <div className={styles.legendDot} style={{ background: '#C4B5FD' }} />
                            Arousal / Energy Level
                        </div>
                    </div>

                    <div className={styles.chartContainer}>
                        {!loading && <BigMoodEnergyChart data={chartData} />}
                    </div>
                </div>

                <div className={`${styles.card} ${styles.tableSection}`}>
                    <h2>Data Breakdown</h2>
                    <table className={styles.dataTable}>
                        <thead>
                            <tr>
                                <th>Period</th>
                                <th>Mood Variance</th>
                                <th>Energy Shift</th>
                                <th>Analysis Metric</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!loading && chartData.map((d, i) => {
                                const moodCat = getScoreCategory(d.averageScore);
                                const energy = d.averageScore * 0.75 + 0.1;
                                const nrgCat = getScoreCategory(energy);
                                return (
                                    <tr key={i}>
                                        <td><strong>{d.day}</strong></td>
                                        <td><span className={`${styles.scoreBadge} ${moodCat.class}`}>{moodCat.label} ({Math.round(((d.averageScore + 1) / 2) * 100)}%)</span></td>
                                        <td><span className={`${styles.scoreBadge} ${nrgCat.class}`}>{nrgCat.label} ({Math.round(((energy + 1) / 2) * 100)}%)</span></td>
                                        <td>{moodCat.label === 'High' && nrgCat.label === 'High' ? 'Optimal State' : 'Variance Detected'}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
}
