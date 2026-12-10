import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { motion } from 'motion/react';
import { FalxLogo } from './FalxLogo';

const PARTICLES = [
  { left: '14%', top: '20%', delay: '0s', size: 14 },
  { left: '82%', top: '18%', delay: '1.1s', size: 12 },
  { left: '22%', top: '74%', delay: '0.6s', size: 10 },
  { left: '76%', top: '68%', delay: '1.8s', size: 16 },
  { left: '50%', top: '14%', delay: '2.2s', size: 11 },
  { left: '88%', top: '44%', delay: '0.9s', size: 9 },
];

export const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    const delay = Capacitor.isNativePlatform() ? 450 : 950;
    const timer = window.setTimeout(onDone, delay);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      className="relative min-h-dvh w-full overflow-hidden bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end flex flex-col items-center justify-center p-6 cursor-pointer select-none"
    >
      {/* Lightweight radial glow (avoids expensive mobile blur passes) */}
      <div
        className="absolute w-[420px] h-[420px] rounded-full bg-radial from-theme-accent/18 via-theme-accent/5 to-transparent pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute w-[340px] h-[340px] translate-x-16 translate-y-20 rounded-full bg-radial from-theme-accent2/20 via-theme-accent2/5 to-transparent pointer-events-none"
        aria-hidden="true"
      />

      {/* Subtle floating heart particles */}
      {PARTICLES.map((p, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
          }}
          className="absolute text-theme-accent/35 animate-float-slow pointer-events-none"
          aria-hidden="true"
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      ))}

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <FalxLogo size="xl" showWordmark={false} animated />

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55 }}
          className="mt-6 font-display text-4xl sm:text-5xl font-semibold tracking-[0.22em] text-theme-text"
        >
          FALEX
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.55 }}
          className="mt-3 text-sm sm:text-base tracking-wide text-theme-muted"
        >
          Two Hearts. One Connection.
        </motion.p>
      </motion.div>
    </div>
  );
};
