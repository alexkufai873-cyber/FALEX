import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Compass,
  Heart,
  HeartHandshake,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { CompatibilityCategoryId } from '../types/falex';

export const CompatibilityCategoryIcon: React.FC<{
  categoryId: CompatibilityCategoryId;
  className?: string;
}> = ({ categoryId, className = 'w-5 h-5' }) => {
  switch (categoryId) {
    case 'love_languages':
      return <Heart className={className} />;
    case 'communication':
      return <MessageCircleHeart className={className} />;
    case 'personality':
      return <Sparkles className={className} />;
    case 'trust_understanding':
      return <ShieldCheck className={className} />;
    case 'future_goals':
      return <Compass className={className} />;
    case 'lifestyle':
      return <Sun className={className} />;
    case 'emotional_connection':
      return <HeartHandshake className={className} />;
    case 'fun_interests':
      return <UserCheck className={className} />;
  }
};

export const CompatibilityHeroArt: React.FC<{ className?: string }> = ({
  className = 'w-20 h-20 sm:w-24 sm:h-24',
}) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="compatHeartGradA" x1="15" y1="20" x2="105" y2="105" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="var(--accent-primary)" />
        <stop offset="100%" stopColor="var(--accent-secondary)" />
      </linearGradient>
    </defs>
    <circle
      cx="60"
      cy="60"
      r="52"
      stroke="url(#compatHeartGradA)"
      strokeOpacity="0.28"
      strokeWidth="2"
      strokeDasharray="6 6"
    />
    <circle
      cx="60"
      cy="60"
      r="41"
      fill="url(#compatHeartGradA)"
      fillOpacity="0.12"
    />
    {/* Left Overlapping Heart */}
    <path
      d="M49 76s-19-12.6-19-25.2c0-6.8 5.2-11.8 11.6-11.8 3.9 0 7.1 2.1 8.4 4.9 1.3-2.8 4.5-4.9 8.4-4.9 6.4 0 11.6 5 11.6 11.8C70 63.4 49 76 49 76z"
      fill="var(--accent-secondary)"
      fillOpacity="0.45"
      stroke="var(--accent-secondary)"
      strokeWidth="2.2"
    />
    {/* Right Overlapping Heart */}
    <path
      d="M71 80s-19-12.6-19-25.2c0-6.8 5.2-11.8 11.6-11.8 3.9 0 7.1 2.1 8.4 4.9 1.3-2.8 4.5-4.9 8.4-4.9 6.4 0 11.6 5 11.6 11.8C92 67.4 71 80 71 80z"
      fill="var(--accent-primary)"
      fillOpacity="0.82"
      stroke="var(--text-primary)"
      strokeOpacity="0.85"
      strokeWidth="2"
    />
  </svg>
);

export const AnimatedScoreRing: React.FC<{
  score: number;
  size?: number;
}> = ({ score, size = 188 }) => {
  const [displayScore, setDisplayScore] = useState(0);
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  useEffect(() => {
    let frameId = 0;
    const duration = 900;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(clamped * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [clamped]);

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="compatScoreStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-primary)" />
            <stop offset="100%" stopColor="var(--accent-secondary)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#compatScoreStroke)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <motion.div
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="mb-1 text-theme-accent"
        >
          <Heart className="w-5 h-5 fill-current" />
        </motion.div>
        <span className="font-display text-4xl sm:text-5xl font-bold text-theme-text tabular-nums leading-none">
          {displayScore}%
        </span>
        <span className="mt-1 text-xs text-theme-muted">Harmony Index</span>
      </div>
    </div>
  );
};
