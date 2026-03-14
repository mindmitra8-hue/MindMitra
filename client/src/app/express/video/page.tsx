'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

// We dynamically import face-api.js to avoid SSR issues
let faceapi: typeof import('face-api.js') | null = null;

interface EmotionData {
    timestamp: Date;
    emotion: string;
    confidence: number;
    allEmotions: { [key: string]: number };
    faceBox?: { x: number; y: number; width: number; height: number };
}

const EMOTION_COLORS: { [key: string]: string } = {
    happy: '#10b981',
    sad: '#3b82f6',
    neutral: '#94a3b8',
    surprised: '#f59e0b',
    angry: '#ef4444',
    disgusted: '#8b5cf6',
    fearful: '#f97316',
};

const EMOTION_EMOJIS: { [key: string]: string } = {
    happy: '😊',
    sad: '😢',
    neutral: '😐',
    surprised: '😮',
    angry: '😠',
    disgusted: '🤢',
    fearful: '😨',
};

export default function VideoExpressPage() {
    const [isStreaming, setIsStreaming] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [modelsLoading, setModelsLoading] = useState(false);
    const [modelError, setModelError] = useState<string | null>(null);
    const [currentEmotion, setCurrentEmotion] = useState<{ emotion: string; confidence: number } | null>(null);
    const [emotionHistory, setEmotionHistory] = useState<EmotionData[]>([]);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [fpsInfo, setFpsInfo] = useState<string>('');
    const [recommendations, setRecommendations] = useState<{ title: string; items: string[] } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [sessionSaved, setSessionSaved] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const isAnalyzingRef = useRef(false);
    const sessionStartRef = useRef<Date | null>(null);
    const lastFrameTimeRef = useRef<number>(performance.now()); // Bug 1.5: real FPS tracking
    const router = useRouter();

    // Keep ref in sync with state
    useEffect(() => {
        isAnalyzingRef.current = isAnalyzing;
    }, [isAnalyzing]);

    // Load face-api.js models
    const loadModels = useCallback(async () => {
        if (modelsLoaded || modelsLoading) return;

        setModelsLoading(true);
        setModelError(null);

        try {
            // Dynamic import to avoid SSR
            const faceapiModule = await import('face-api.js');
            faceapi = faceapiModule;

            const MODEL_URL = '/models';

            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL), // Bug 1.3: landmark model
                faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
            ]);

            console.log('✅ Face-api.js models loaded successfully');
            setModelsLoaded(true);
        } catch (error) {
            console.error('❌ Error loading face-api.js models:', error);
            setModelError('Failed to load AI models. Please refresh the page and try again.');
        } finally {
            setModelsLoading(false);
        }
    }, [modelsLoaded, modelsLoading]);

    // Load models on mount
    useEffect(() => {
        loadModels();
    }, [loadModels]);

    const stopCamera = useCallback(() => {
        // Cancel animation frame
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        // Stop all media tracks
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        // Clear video source
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        // Clear canvas
        if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            }
        }

        setIsStreaming(false);
        setIsAnalyzing(false);
        isAnalyzingRef.current = false;
    }, []);

    const startCamera = async () => {
        try {
            setCameraError(null);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false,
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
                setIsStreaming(true);
            }
        } catch (error) {
            console.error('Camera error:', error);
            setCameraError('Unable to access camera. Please check permissions.');
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, [stopCamera]);

    // Draw bounding box and label on canvas
    const drawDetection = useCallback((
        ctx: CanvasRenderingContext2D,
        box: { x: number; y: number; width: number; height: number },
        emotion: string,
        confidence: number,
        displayWidth: number,
        displayHeight: number,
        videoWidth: number,
        videoHeight: number,
    ) => {
        // Scale the box coordinates to match the displayed video size
        const scaleX = displayWidth / videoWidth;
        const scaleY = displayHeight / videoHeight;

        const x = box.x * scaleX;
        const y = box.y * scaleY;
        const w = box.width * scaleX;
        const h = box.height * scaleY;

        const color = EMOTION_COLORS[emotion] || '#a855f7';

        // Draw bounding box
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);

        // Draw corner accents for a premium look
        const cornerLen = Math.min(w, h) * 0.15;
        ctx.lineWidth = 4;
        ctx.strokeStyle = color;

        // Top-left corner
        ctx.beginPath();
        ctx.moveTo(x, y + cornerLen);
        ctx.lineTo(x, y);
        ctx.lineTo(x + cornerLen, y);
        ctx.stroke();

        // Top-right corner
        ctx.beginPath();
        ctx.moveTo(x + w - cornerLen, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + cornerLen);
        ctx.stroke();

        // Bottom-left corner
        ctx.beginPath();
        ctx.moveTo(x, y + h - cornerLen);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x + cornerLen, y + h);
        ctx.stroke();

        // Bottom-right corner
        ctx.beginPath();
        ctx.moveTo(x + w - cornerLen, y + h);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + w, y + h - cornerLen);
        ctx.stroke();

        // Draw label background
        const label = `${emotion}: ${confidence.toFixed(2)}`;
        const fontSize = Math.max(14, Math.min(20, w * 0.08));
        ctx.font = `bold ${fontSize}px 'Outfit', 'Inter', sans-serif`;
        const textMetrics = ctx.measureText(label);
        const textWidth = textMetrics.width;
        const textHeight = fontSize + 8;
        const labelX = x;
        const labelY = y - textHeight - 4;

        // Label background with slight transparency
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(labelX - 2, labelY, textWidth + 16, textHeight, 6);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Label text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, labelX + 6, labelY + fontSize);

        // Draw small emoji next to the label
        const emoji = EMOTION_EMOJIS[emotion] || '😊';
        ctx.font = `${fontSize}px serif`;
        ctx.fillText(emoji, labelX + textWidth + 20, labelY + fontSize);
    }, []);

    // Real-time face detection loop
    const detectFaces = useCallback(async () => {
        if (!faceapi || !videoRef.current || !canvasRef.current || !isAnalyzingRef.current) {
            return;
        }

        const video = videoRef.current;
        const canvas = canvasRef.current;

        // Wait for video to be ready
        if (video.readyState !== 4) {
            animationFrameRef.current = requestAnimationFrame(detectFaces);
            return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Match canvas size to video display size
        const displayWidth = video.clientWidth;
        const displayHeight = video.clientHeight;
        canvas.width = displayWidth;
        canvas.height = displayHeight;

        // Bug 1.5: measure real frame delta (time between frames, not just inference)
        const now = performance.now();
        const realFps = Math.round(1000 / (now - lastFrameTimeRef.current));
        lastFrameTimeRef.current = now;

        try {
            // Detect faces with expressions
            const detections = await faceapi
                .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({
                    inputSize: 320,
                    scoreThreshold: 0.5,
                }))
                .withFaceLandmarks(true)   // Bug 1.3: use tiny landmarks
                .withFaceExpressions();

            // Bug 1.4: guard — user may have stopped analysis while awaiting
            if (!isAnalyzingRef.current) return;

            // Clear previous drawings
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (detections.length > 0) {
                for (const detection of detections) {
                    const box = detection.detection.box;
                    const expressions = detection.expressions;

                    // Find the dominant emotion
                    let dominantEmotion = 'neutral';
                    let maxScore = 0;
                    const emotionEntries = Object.entries(expressions) as [string, number][];

                    for (const [emotion, score] of emotionEntries) {
                        if (score > maxScore) {
                            maxScore = score;
                            dominantEmotion = emotion;
                        }
                    }

                    // Draw bounding box with label
                    drawDetection(
                        ctx,
                        { x: box.x, y: box.y, width: box.width, height: box.height },
                        dominantEmotion,
                        maxScore,
                        displayWidth,
                        displayHeight,
                        video.videoWidth,
                        video.videoHeight,
                    );

                    // Update current emotion state
                    setCurrentEmotion({
                        emotion: dominantEmotion,
                        confidence: maxScore,
                    });

                    // Add to history (throttled — every ~2 seconds)
                    const allEmotions: { [key: string]: number } = {};
                    for (const [emotion, score] of emotionEntries) {
                        allEmotions[emotion] = score;
                    }

                    setEmotionHistory(prev => {
                        const lastEntry = prev[prev.length - 1];
                        const now = new Date();
                        // Only add every 2 seconds to avoid flooding
                        if (!lastEntry || (now.getTime() - new Date(lastEntry.timestamp).getTime()) >= 2000) {
                            return [...prev, {
                                timestamp: now,
                                emotion: dominantEmotion,
                                confidence: maxScore,
                                allEmotions,
                                faceBox: { x: box.x, y: box.y, width: box.width, height: box.height },
                            }];
                        }
                        return prev;
                    });
                }
            } else {
                // No face detected — draw a hint
                ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                ctx.font = '16px "Outfit", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('No face detected — please look at the camera', displayWidth / 2, 30);
                ctx.textAlign = 'start';
            }
        } catch (error) {
            console.error('Detection error:', error);
        }

        // Bug 1.5: display real frame rate (clamped to sane range)
        setFpsInfo(`${Math.min(realFps, 60)} FPS`);

        // Continue the detection loop
        if (isAnalyzingRef.current) {
            animationFrameRef.current = requestAnimationFrame(detectFaces);
        }
    }, [drawDetection]);

    const startAnalysis = () => {
        if (!modelsLoaded) {
            setModelError('Models are not loaded yet. Please wait...');
            return;
        }
        setIsAnalyzing(true);
        isAnalyzingRef.current = true;
        setEmotionHistory([]);
        setCurrentEmotion(null);
        setRecommendations(null);
        setSessionSaved(false);
        sessionStartRef.current = new Date();

        // Start the detection loop
        animationFrameRef.current = requestAnimationFrame(detectFaces);
    };

    const stopAnalysis = async () => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        setIsAnalyzing(false);
        isAnalyzingRef.current = false;

        // Clear canvas
        if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            }
        }

        // Save session to API
        if (emotionHistory.length > 0) {
            await saveSession();
        }
    };

    const saveSession = async () => {
        setIsSaving(true);
        try {
            // Calculate emotion distribution as percentages
            const counts: { [key: string]: number } = {};
            emotionHistory.forEach(item => {
                counts[item.emotion] = (counts[item.emotion] || 0) + 1;
            });
            const total = emotionHistory.length;
            const distribution: { [key: string]: number } = {};
            Object.entries(counts).forEach(([emotion, count]) => {
                distribution[emotion] = count / total;
            });

            // Find dominant emotion
            const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
            const dominantEmotion = sorted[0]?.[0] || 'neutral';

            // Average confidence
            const avgConf = emotionHistory.reduce((s, h) => s + h.confidence, 0) / total;

            // Session duration
            const duration = sessionStartRef.current
                ? Math.round((Date.now() - sessionStartRef.current.getTime()) / 1000)
                : 0;

            const res = await fetch('/api/video-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    dominantEmotion,
                    emotionDistribution: distribution,
                    sessionDuration: duration,
                    averageConfidence: avgConf,
                    totalDetections: total,
                }),
            });

            const data = await res.json();

            if (data.success) {
                setRecommendations(data.recommendations);
                setSessionSaved(true);
            }
        } catch (error) {
            console.error('Failed to save session:', error);
        } finally {
            setIsSaving(false);
        }
    };

    const getEmotionEmoji = (emotion: string) => EMOTION_EMOJIS[emotion] || '😊';
    const getEmotionColor = (emotion: string) => EMOTION_COLORS[emotion] || '#8b5cf6';

    const calculateSummary = () => {
        if (emotionHistory.length === 0) return null;

        const counts: { [key: string]: number } = {};
        emotionHistory.forEach(item => {
            counts[item.emotion] = (counts[item.emotion] || 0) + 1;
        });

        const total = emotionHistory.length;
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

        // Calculate average confidence per emotion
        const avgConfidence: { [key: string]: number } = {};
        sorted.forEach(([emotion]) => {
            const items = emotionHistory.filter(h => h.emotion === emotion);
            avgConfidence[emotion] = items.reduce((sum, h) => sum + h.confidence, 0) / items.length;
        });

        return {
            dominant: sorted[0]?.[0] || 'neutral',
            dominantConfidence: avgConfidence[sorted[0]?.[0]] || 0,
            distribution: sorted.map(([emotion, count]) => ({
                emotion,
                percentage: Math.round((count / total) * 100),
                avgConfidence: avgConfidence[emotion],
            })),
            totalDetections: total,
        };
    };

    const summary = calculateSummary();

    return (
        <main className={styles.main}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <h1>Express via <span className="gradient-text">Video</span></h1>
                    <p>Real-time facial expression analysis powered by AI. No video is recorded or stored.</p>
                </header>

                <div className={styles.videoContainer}>
                    {/* Video Feed */}
                    <div className={`glass-card ${styles.videoCard}`}>
                        <div className={styles.videoWrapper}>
                            {!isStreaming && (
                                <div className={styles.placeholder}>
                                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5">
                                        <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                    {modelsLoading ? (
                                        <>
                                            <div className={styles.modelLoadingSpinner} />
                                            <p>Loading AI models...</p>
                                            <p className={styles.subtext}>This may take a few seconds on first load</p>
                                        </>
                                    ) : modelError ? (
                                        <>
                                            <p className={styles.error}>{modelError}</p>
                                            <button className="btn-secondary" onClick={loadModels}>Retry Loading Models</button>
                                        </>
                                    ) : modelsLoaded ? (
                                        <p>Camera preview will appear here</p>
                                    ) : (
                                        <p>Initializing...</p>
                                    )}
                                    {cameraError && <p className={styles.error}>{cameraError}</p>}
                                </div>
                            )}

                            {/* Video element */}
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className={styles.video}
                                style={{ display: isStreaming ? 'block' : 'none' }}
                            />

                            {/* Canvas overlay for bounding boxes */}
                            <canvas
                                ref={canvasRef}
                                className={styles.detectionCanvas}
                                style={{ display: isStreaming ? 'block' : 'none' }}
                            />

                            {/* FPS indicator (when analyzing) */}
                            {isAnalyzing && fpsInfo && (
                                <div className={styles.fpsIndicator}>
                                    <span className={styles.fpsDot} />
                                    {fpsInfo}
                                </div>
                            )}

                            {/* Current Emotion Overlay (bottom) */}
                            {isAnalyzing && currentEmotion && (
                                <div className={styles.emotionOverlay}>
                                    <span className={styles.emotionEmoji}>{getEmotionEmoji(currentEmotion.emotion)}</span>
                                    <div className={styles.emotionInfo}>
                                        <span className={styles.emotionLabel} style={{ color: getEmotionColor(currentEmotion.emotion) }}>
                                            {currentEmotion.emotion}
                                        </span>
                                        <div className={styles.confidenceBar}>
                                            <div
                                                className={styles.confidenceFill}
                                                style={{
                                                    width: `${currentEmotion.confidence * 100}%`,
                                                    background: getEmotionColor(currentEmotion.emotion)
                                                }}
                                            />
                                        </div>
                                        <span className={styles.confidencePercent}>
                                            {Math.round(currentEmotion.confidence * 100)}%
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className={styles.controls}>
                            {!isStreaming ? (
                                <button
                                    className="btn-primary"
                                    onClick={startCamera}
                                    disabled={!modelsLoaded || modelsLoading}
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                    {modelsLoading ? 'Loading Models...' : 'Enable Camera'}
                                </button>
                            ) : (
                                <>
                                    <button
                                        className={isAnalyzing ? `btn-secondary ${styles.stopBtn}` : 'btn-primary'}
                                        onClick={isAnalyzing ? stopAnalysis : startAnalysis}
                                    >
                                        {isAnalyzing ? (
                                            <>
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <rect x="6" y="6" width="12" height="12" />
                                                </svg>
                                                Stop Analysis
                                            </>
                                        ) : (
                                            <>
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <circle cx="12" cy="12" r="10" />
                                                    <polygon points="10 8 16 12 10 16 10 8" />
                                                </svg>
                                                Start Analysis
                                            </>
                                        )}
                                    </button>
                                    <button className="btn-secondary" onClick={stopCamera}>
                                        Turn Off Camera
                                    </button>
                                </>
                            )}
                        </div>

                        <div className={styles.privacyBadge}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                            <span>No video recording • AI runs locally in browser • Privacy-first</span>
                        </div>
                    </div>

                    {/* Results Panel */}
                    <div className={`glass-card ${styles.resultsCard}`}>
                        <h2>Emotion Analysis</h2>

                        {emotionHistory.length === 0 ? (
                            <div className={styles.emptyResults}>
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" strokeLinecap="round" />
                                </svg>
                                <p>Start analysis to see your emotional patterns detected by AI</p>
                                <div className={styles.modelStatus}>
                                    {modelsLoaded ? (
                                        <span className={styles.statusReady}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                            AI Models Ready
                                        </span>
                                    ) : modelsLoading ? (
                                        <span className={styles.statusLoading}>Loading AI models...</span>
                                    ) : (
                                        <span className={styles.statusError}>Models not loaded</span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Summary */}
                                {summary && (
                                    <div className={styles.summary}>
                                        <h3>Session Summary</h3>
                                        <div className={styles.summaryStats}>
                                            <span>{summary.totalDetections} detections</span>
                                        </div>
                                        <div className={styles.dominantEmotion}>
                                            <span className={styles.bigEmoji}>{getEmotionEmoji(summary.dominant)}</span>
                                            <div>
                                                <p>Dominant Emotion</p>
                                                <strong style={{ color: getEmotionColor(summary.dominant) }}>
                                                    {summary.dominant}
                                                </strong>
                                                <span className={styles.confText}>
                                                    avg. {Math.round(summary.dominantConfidence * 100)}% confidence
                                                </span>
                                            </div>
                                        </div>
                                        <div className={styles.distribution}>
                                            {summary.distribution.map((item, idx) => (
                                                <div key={idx} className={styles.distItem}>
                                                    <span>{getEmotionEmoji(item.emotion)}</span>
                                                    <div className={styles.distBar}>
                                                        <div
                                                            className={styles.distFill}
                                                            style={{
                                                                width: `${item.percentage}%`,
                                                                background: getEmotionColor(item.emotion)
                                                            }}
                                                        />
                                                    </div>
                                                    <span className={styles.distPercent}>{item.percentage}%</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Timeline */}
                                <div className={styles.timeline}>
                                    <h3>Detection Timeline</h3>
                                    <div className={styles.timelineList}>
                                        {emotionHistory.slice(-10).reverse().map((item, idx) => (
                                            <div key={idx} className={styles.timelineItem}>
                                                <span className={styles.timelineEmoji}>{getEmotionEmoji(item.emotion)}</span>
                                                <span className={styles.timelineEmotion} style={{ color: getEmotionColor(item.emotion) }}>
                                                    {item.emotion}
                                                </span>
                                                <span className={styles.timelineConf}>{Math.round(item.confidence * 100)}%</span>
                                                <span className={styles.timelineTime}>
                                                    {new Date(item.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Saving Indicator */}
                {isSaving && (
                    <div className={styles.savingIndicator}>
                        <div className={styles.savingSpinner} />
                        <span>Saving session & generating recommendations...</span>
                    </div>
                )}

                {/* Recommendations Panel */}
                {recommendations && !isAnalyzing && (
                    <div className={`glass-card ${styles.recommendationsCard}`}>
                        <div className={styles.recHeader}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                                <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" />
                            </svg>
                            <h3>Personalized Recommendations</h3>
                            {sessionSaved && (
                                <span className={styles.savedBadge}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Session saved
                                </span>
                            )}
                        </div>
                        <p className={styles.recTitle}>{recommendations.title}</p>
                        <ul className={styles.recList}>
                            {recommendations.items.map((item, idx) => (
                                <li key={idx} className={styles.recItem}>{item}</li>
                            ))}
                        </ul>
                        <div className={styles.recActions}>
                            <Link href="/dashboard" className="btn-primary">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="3" y="3" width="7" height="7" />
                                    <rect x="14" y="3" width="7" height="7" />
                                    <rect x="14" y="14" width="7" height="7" />
                                    <rect x="3" y="14" width="7" height="7" />
                                </svg>
                                View Dashboard
                            </Link>
                            <button className="btn-secondary" onClick={() => { setRecommendations(null); startAnalysis(); }}>
                                Start New Session
                            </button>
                        </div>
                    </div>
                )}

                {/* Info Box */}
                <div className={styles.infoBox}>
                    <h3>How it works</h3>
                    <div className={styles.infoGrid}>
                        <div className={styles.infoItem}>
                            <div className={styles.infoIcon}>1</div>
                            <div>
                                <strong>Enable Camera</strong>
                                <p>Your camera feed stays local and is never transmitted anywhere</p>
                            </div>
                        </div>
                        <div className={styles.infoItem}>
                            <div className={styles.infoIcon}>2</div>
                            <div>
                                <strong>AI Detection</strong>
                                <p>face-api.js detects your face and analyzes 7 emotions in real-time</p>
                            </div>
                        </div>
                        <div className={styles.infoItem}>
                            <div className={styles.infoIcon}>3</div>
                            <div>
                                <strong>View Insights</strong>
                                <p>See bounding box, emotion label + confidence — all processed locally</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
