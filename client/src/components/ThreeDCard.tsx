'use client';

import { useRef, useState, MouseEvent, useCallback } from 'react';

interface ThreeDCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function ThreeDCard({ children, className = '', style: externalStyle }: ThreeDCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50, hovering: false });

  const handleMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;

    // Throttle to rAF
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;

      // Tilt: up to ±20deg
      const rx = ((y - cy) / cy) * -20;
      const ry = ((x - cx) / cx) * 20;

      // Glare position (%)
      const glareX = (x / rect.width) * 100;
      const glareY = (y / rect.height) * 100;

      setTilt({ rx, ry, glareX, glareY, hovering: true });
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, hovering: false });
  }, []);

  const { rx, ry, glareX, glareY, hovering } = tilt;

  const cardStyle: React.CSSProperties = {
    ...externalStyle,
    transform: hovering
      ? `perspective(600px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.08, 1.08, 1.08) translateZ(30px)`
      : `perspective(600px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1) translateZ(0px)`,
    transition: hovering
      ? 'transform 0.08s linear'
      : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    transformStyle: 'preserve-3d',
    willChange: 'transform',
    position: 'relative',
    zIndex: hovering ? 10 : 1,
  };

  const shadowStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    zIndex: -1,
    boxShadow: hovering
      ? `${-ry * 1.5}px ${rx * 1.5}px 60px rgba(139, 92, 246, 0.55), 0 30px 80px rgba(0,0,0,0.6)`
      : '0 8px 24px rgba(0,0,0,0.3)',
    transition: hovering
      ? 'box-shadow 0.08s linear'
      : 'box-shadow 0.6s ease',
  };

  const glareStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    zIndex: 10,
    opacity: hovering ? 0.22 : 0,
    background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.1) 40%, transparent 70%)`,
    transition: hovering ? 'opacity 0.08s linear' : 'opacity 0.5s ease',
    mixBlendMode: 'overlay',
  };

  // Inner content pops forward in Z space
  const innerStyle: React.CSSProperties = {
    transform: hovering ? 'translateZ(40px)' : 'translateZ(0px)',
    transition: hovering ? 'transform 0.08s linear' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    transformStyle: 'preserve-3d',
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={cardStyle}
    >
      {/* Dynamic floating shadow */}
      <div aria-hidden="true" style={shadowStyle} />

      {/* Glare */}
      <div aria-hidden="true" style={glareStyle} />

      {/* Content pops forward */}
      <div style={innerStyle}>
        {children}
      </div>
    </div>
  );
}
