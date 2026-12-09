import React from 'react';
import { CalendarHeart, Gamepad2, Home, MessageCircle, User } from 'lucide-react';
import type { MainTab } from '../types/falex';

const TABS: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'calendar', label: 'Calendar', icon: CalendarHeart },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav: React.FC<{
  activeTab: MainTab;
  onSelect: (tab: MainTab) => void;
}> = ({ activeTab, onSelect }) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-card,#101022)]/92 backdrop-blur-md border-t border-white/10 pb-safe"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5 h-16 items-center">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors relative ${
                active ? 'text-[#FF477E]' : 'text-[#AAA6B7] hover:text-[#FFF7FA]'
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 w-8 h-0.5 rounded-full bg-gradient-to-r from-[#FF477E] to-[#8D4DE8]"
                  aria-hidden="true"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
