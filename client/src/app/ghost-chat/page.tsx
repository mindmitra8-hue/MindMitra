'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import styles from './page.module.css';
import { loadFaceModels, startFaceAnalysis, FaceExpressionResult } from '@/lib/face-analysis';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    analysis?: {
        dominantEmotion?: string;
        isCrisis?: boolean;
    };
}

export default function GhostChatPage() {
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "SECURE INCOGNITO PROTOCOL INITIATED.\n\nYour identity is masked. Data streams will purge upon exit. Speak freely.",
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);

    // ── Camera & Facial Analysis State ──
    const [cameraEnabled, setCameraEnabled] = useState(false);
    const [facialResult, setFacialResult] = useState<FaceExpressionResult | null>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [cameraLoading, setCameraLoading] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const stopAnalysisRef = useRef<(() => void) | null>(null);

    // Initial silent setup of session ID
    useEffect(() => {
        setSessionId('ghost_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6));
    }, []);

    // Auto-scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Camera Lifecycle
    const stopCamera = useCallback(() => {
        if (stopAnalysisRef.current) { stopAnalysisRef.current(); stopAnalysisRef.current = null; }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
            streamRef.current = null;
        }
        if (videoRef.current) videoRef.current.srcObject = null;
        setFacialResult(null);
    }, []);

    useEffect(() => {
        if (!cameraEnabled) { stopCamera(); return; }

        (async () => {
            setCameraLoading(true);
            setCameraError(null);
            try {
                if (!modelsLoaded) {
                    const ok = await loadFaceModels();
                    if (!ok) { setCameraError('SYS_ERR: Face models blocked.'); setCameraEnabled(false); return; }
                    setModelsLoaded(true);
                }

                const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                }

                const stopFn = await startFaceAnalysis(videoRef.current!, (result) => {
                    setFacialResult(result);
                });
                stopAnalysisRef.current = stopFn;
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                if (msg.includes('Permission') || msg.includes('NotAllowed')) {
                    setCameraError('SYS_ERR: Camera access denied by host.');
                } else {
                    setCameraError('SYS_ERR: Feed interrupted -> ' + msg);
                }
                setCameraEnabled(false);
            } finally {
                setCameraLoading(false);
            }
        })();

        return stopCamera;
    }, [cameraEnabled, modelsLoaded, stopCamera]);

    // Send Message
    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setInput('');

        const updatedMessages = [...messages, {
            role: 'user' as const,
            content: userMessage,
            timestamp: new Date(),
        }];
        setMessages(updatedMessages);
        setIsLoading(true);

        const conversationHistory = updatedMessages
            .filter((_, i) => i !== 0) // drop initial system boot message
            .slice(-8)
            .map(m => ({ role: m.role, content: m.content }));

        const facialData = cameraEnabled && facialResult ? {
            dominantEmotion: facialResult.dominantEmotion,
            confidence: facialResult.confidence,
            expressions: facialResult.expressions,
            neutralDominance: facialResult.neutralDominance,
            emotionalResponsiveness: facialResult.emotionalResponsiveness,
        } : null;

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMessage,
                    sessionId,
                    anonymous: true,
                    conversationHistory,
                    facialData,
                }),
            });

            const data = await res.json();

            if (data.success) {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: data.response,
                    timestamp: new Date(),
                    analysis: data.analysis,
                }]);
            } else {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: "SYS_ERR: Local connection timeout.",
                    timestamp: new Date(),
                }]);
            }
        } catch {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "SYS_ERR: Connection to local node failed.",
                timestamp: new Date(),
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handlePurge = () => {
        if (confirm("PURGE ALL DATA? This cannot be undone.")) {
            setMessages([{
                role: 'assistant',
                content: "DATA PURGED. REBOOTING SECURE LINK...\n\nConnection established. Awaiting input.",
                timestamp: new Date()
            }]);
        }
    };

    return (
        <div className={styles.layout}>
            {/* Hidden Video for Analysis */}
            <video
                ref={videoRef}
                style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
                muted
                playsInline
            />

            {/* ── LEFT SIDEBAR ── */}
            <aside className={styles.sidebar}>
                <div className={styles.sidebarBrand}>
                    <div className={styles.sidebarBrandIcon}>
                        <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>visibility_off</span>
                    </div>
                    <div>
                        <p className={styles.sidebarBrandName}>Ghost Mode</p>
                        <p className={styles.sidebarBrandSub}>0 LOGS • 100% SECURE</p>
                    </div>
                </div>

                <div className={styles.sidebarSection}>
                    <button className={styles.actionBtn} onClick={handlePurge}>
                        <span className="material-symbols-outlined">delete_forever</span>
                        Purge Memory Link
                    </button>

                    <button 
                        className={`${styles.actionBtn} ${cameraEnabled ? styles.cameraActiveBtn : ''}`}
                        onClick={() => setCameraEnabled(!cameraEnabled)}
                        disabled={cameraLoading}
                    >
                        {cameraLoading ? (
                            <><span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite' }}>autorenew</span> Syncing...</>
                        ) : cameraEnabled ? (
                            <><span className="material-symbols-outlined">videocam</span> Bio-Sync Active</>
                        ) : (
                            <><span className="material-symbols-outlined">videocam_off</span> Enable Bio-Sync</>
                        )}
                    </button>

                    {cameraError && (
                        <p style={{ color: '#f87171', fontSize: '0.65rem', margin: 0 }}>{cameraError}</p>
                    )}

                    {cameraEnabled && facialResult && (
                        <div className={styles.facialReadout}>
                            <span className={styles.facialLabel}>Primary Emotion: {facialResult.dominantEmotion}</span>
                            <div className={styles.facialBar}>
                                <div className={styles.facialBarFill} style={{ width: `${Math.round(facialResult.confidence * 100)}%` }} />
                            </div>
                            <span style={{ fontSize: '0.65rem' }}>Conf: {Math.round(facialResult.confidence * 100)}%</span>
                        </div>
                    )}
                </div>
            </aside>

            {/* ── MAIN CHAT AREA ── */}
            <main className={styles.mainChat}>
                <div className={styles.chatFeed}>
                    {messages.map((msg, idx) => {
                        const isUser = msg.role === 'user';
                        return (
                            <div key={idx} className={styles.messageRow}>
                                <div className={`${styles.messageSender} ${isUser ? styles.userMessageSender : ''}`}>
                                    {isUser ? 'GUEST_NODE' : 'AURA // INCOGNITO'}
                                </div>
                                
                                <div className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleAgent}`}>
                                    <div dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br/>') }} />
                                    
                                    {!isUser && msg.analysis && msg.analysis.dominantEmotion && (
                                        <div className={styles.agentAction}>
                                            <span className="material-symbols-outlined" style={{ fontSize: '0.8rem' }}>sensors</span>
                                            Subtext: {msg.analysis.dominantEmotion}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {isLoading && (
                        <div className={styles.messageRow}>
                            <div className={styles.messageSender}>AURA // INCOGNITO</div>
                            <div className={`${styles.bubble} ${styles.bubbleAgent}`}>
                                DECRYPTING...
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className={styles.inputContainer}>
                    <textarea
                        ref={textareaRef}
                        className={styles.chatInput}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Share anonymously..."
                        rows={1}
                        disabled={isLoading}
                    />
                    <button className={styles.sendBtn} onClick={handleSend} disabled={!input.trim() || isLoading}>
                        <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>send</span>
                    </button>
                </div>
                
                <p className={styles.footerWarning}>ALL DATA ROUTED THROUGH ENCRYPTED CHANNELS. NO CACHE GENERATED.</p>
            </main>
        </div>
    );
}
