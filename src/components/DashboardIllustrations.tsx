import React from 'react';

export const DashboardCardArt: React.FC<{
  kind: 'games' | 'memories' | 'dates' | 'questions' | 'challenge' | 'journey';
}> = ({ kind }) => {
  switch (kind) {
    case 'games':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <rect x="8" y="16" width="32" height="36" rx="8" fill="#FF477E" fillOpacity="0.16" stroke="#FF477E" strokeWidth="2.5" />
          <rect x="24" y="10" width="32" height="36" rx="8" fill="#8D4DE8" fillOpacity="0.2" stroke="#8D4DE8" strokeWidth="2.5" />
          <path d="M40 34s-7-4.8-7-9.6c0-2.6 2-4.4 4.4-4.4 1.4 0 2.6.8 2.6 2 0-1.2 1.2-2 2.6-2 2.4 0 4.4 1.8 4.4 4.4 0 4.8-7 9.6-7 9.6z" fill="#FF477E" />
        </svg>
      );
    case 'memories':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="9" fill="#8D4DE8" fillOpacity="0.16" stroke="#8D4DE8" strokeWidth="2.5" />
          <circle cx="24" cy="27" r="4.5" fill="#FF477E" />
          <path d="M14 44l12-11 9 8 7-6 8 9" stroke="#FFF7FA" strokeOpacity="0.85" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'dates':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <rect x="10" y="14" width="44" height="38" rx="9" fill="#FF477E" fillOpacity="0.14" stroke="#FF477E" strokeWidth="2.5" />
          <path d="M21 10v8M43 10v8M10 25h44" stroke="#8D4DE8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M32 44s-6-4-6-8c0-2.1 1.7-3.6 3.7-3.6 1.1 0 2.3.7 2.3 1.7 0-1 1.2-1.7 2.3-1.7 2 0 3.7 1.5 3.7 3.6 0 4-6 8-6 8z" fill="#FF477E" />
        </svg>
      );
    case 'questions':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <path d="M12 22c0-5 4-9 9-9h22c5 0 9 4 9 9v14c0 5-4 9-9 9H26l-9 7v-7h-1c-2.2 0-4-1.8-4-4V22z" fill="#8D4DE8" fillOpacity="0.18" stroke="#8D4DE8" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 36s-5.5-3.7-5.5-7.4c0-2 1.5-3.4 3.4-3.4 1.1 0 2.1.6 2.1 1.5 0-.9 1-1.5 2.1-1.5 1.9 0 3.4 1.4 3.4 3.4C37.5 32.3 32 36 32 36z" fill="#FF477E" />
        </svg>
      );
    case 'challenge':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#FF477E" fillOpacity="0.14" stroke="#FF477E" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="12" stroke="#8D4DE8" strokeWidth="2.2" strokeDasharray="4 4" />
          <path d="M26 32.5l4.2 4.2 8.5-9" stroke="#FFF7FA" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'journey':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11" aria-hidden="true">
          <circle cx="18" cy="38" r="8" fill="#FF477E" fillOpacity="0.2" stroke="#FF477E" strokeWidth="2.5" />
          <circle cx="46" cy="24" r="8" fill="#8D4DE8" fillOpacity="0.2" stroke="#8D4DE8" strokeWidth="2.5" />
          <path d="M25 34c5-4 9-5 14-7" stroke="#FFF7FA" strokeOpacity="0.85" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
        </svg>
      );
  }
};
