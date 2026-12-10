import React from 'react';

interface FalxLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  animated?: boolean;
  className?: string;
}

export const FalxLogo: React.FC<FalxLogoProps> = ({
  size = 'md',
  showWordmark = true,
  animated = false,
  className = '',
}) => {
  const dims =
    size === 'xl'
      ? 'w-24 h-24'
      : size === 'lg'
        ? 'w-14 h-14'
        : size === 'sm'
          ? 'w-7 h-7'
          : 'w-9 h-9';

  const textClass =
    size === 'xl'
      ? 'text-4xl tracking-[0.22em]'
      : size === 'lg'
        ? 'text-2xl tracking-[0.18em]'
        : size === 'sm'
          ? 'text-base tracking-[0.14em]'
          : 'text-lg tracking-[0.16em]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className={`relative flex items-center justify-center shrink-0 ${dims}`}>
        {animated && (
          <div className="absolute -inset-2 rounded-full bg-radial from-theme-accent/25 via-theme-accent2/10 to-transparent pointer-events-none" />
        )}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="w-full h-full relative z-10"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="falexHeartPink" x1="18" y1="26" x2="72" y2="92" gradientUnits="userSpaceOnUse">
              <stop offset="0%" style={{ stopColor: 'var(--accent-primary, #FF477E)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--accent-secondary, #FF7BA5)' }} />
            </linearGradient>
            <linearGradient id="falexHeartPurple" x1="48" y1="34" x2="104" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" style={{ stopColor: 'var(--accent-secondary, #8D4DE8)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--accent-primary, #FF477E)' }} />
            </linearGradient>
          </defs>
          <path
            d="M49 85C49 85 20 65.5 20 43.5C20 32.5 28.5 24 39.2 24C45.8 24 51.6 27.6 54.5 33C57.4 27.6 63.2 24 69.8 24C80.5 24 89 32.5 89 43.5C89 65.5 60 85 49 85Z"
            stroke="url(#falexHeartPink)"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ fill: 'var(--accent-primary, #FF477E)' }}
            fillOpacity="0.14"
          />
          <path
            d="M71 96C71 96 42 76.5 42 54.5C42 43.5 50.5 35 61.2 35C67.8 35 73.6 38.6 76.5 44C79.4 38.6 85.2 35 91.8 35C102.5 35 111 43.5 111 54.5C111 76.5 82 96 71 96Z"
            stroke="url(#falexHeartPurple)"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ fill: 'var(--accent-secondary, #8D4DE8)' }}
            fillOpacity="0.18"
          />
        </svg>
      </div>
      {showWordmark && (
        <span
          className={`font-display font-semibold text-theme-text whitespace-nowrap shrink-0 ${textClass}`}
        >
          FALEX
        </span>
      )}
    </div>
  );
};
