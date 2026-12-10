import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bell, ChevronRight, Edit3, Heart, MessageCircleHeart, Settings, Sparkles } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import { getDailyRomanticMessage } from '../data/questions';
import type { Couple, DailyChallenge, MainTab, SubView, UserProfile } from '../types/falex';
import { FalxLogo } from './FalxLogo';
import { DashboardCardArt } from './DashboardIllustrations';
import { MoodPulseCard } from './MoodPulseCard';
import { PWAInstallButton } from './PWAInstallBanner';

function computeDaysTogether(startDateStr: string): number | null {
  if (!startDateStr) return null;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export const HomeDashboard: React.FC<{
  profile: UserProfile;
  couple: Couple;
  unreadNotifications: number;
  unreadNotes: number;
  todayChallenge: DailyChallenge | null;
  onSelectTab: (tab: MainTab) => void;
  onOpenSubView: (view: SubView) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  profile,
  couple,
  unreadNotifications,
  unreadNotes,
  todayChallenge,
  onSelectTab,
  onOpenSubView,
  onToast,
}) => {
  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const myPhoto = isP1 ? couple.partner1Photo : couple.partner2Photo;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  const firstName = myName.split(' ')[0] || myName;
  const todayKey = new Date().toISOString().slice(0, 10);
  const fallbackMessage = useMemo(() => getDailyRomanticMessage(todayKey), [todayKey]);

  const [editingMsg, setEditingMsg] = useState(false);
  const [draftMsg, setDraftMsg] = useState(couple.dailyMessage || '');
  const [savingMsg, setSavingMsg] = useState(false);

  const daysTogether = useMemo(
    () => computeDaysTogether(couple.relationshipStartDate),
    [couple.relationshipStartDate]
  );

  const connectedDateText = useMemo(() => {
    if (!couple.connectedAt) return 'Connected';
    const d = couple.connectedAt.toDate();
    return `Connected · ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }, [couple.connectedAt]);

  const challengeCount = todayChallenge?.completedBy.length ?? 0;

  const handleSaveDailyMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftMsg.trim().slice(0, 300);
    if (!cleaned) {
      setEditingMsg(false);
      return;
    }
    setSavingMsg(true);
    try {
      await updateDoc(doc(db, 'couples', couple.id), {
        dailyMessage: cleaned,
        updatedAt: serverTimestamp(),
      });
      setEditingMsg(false);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', 'Daily message updated for you both.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `couples/${couple.id}`);
    } finally {
      setSavingMsg(false);
    }
  };

  const cards = [
    {
      title: "Let's Play",
      subtitle: '6 couples games & live invites',
      kind: 'games' as const,
      action: () => onSelectTab('games'),
    },
    {
      title: 'Couple Chat',
      subtitle: 'Real-time online messaging',
      kind: 'chat' as const,
      action: () => onSelectTab('chat'),
    },
    {
      title: 'Important Dates',
      subtitle: 'Countdowns & shared calendar',
      kind: 'dates' as const,
      action: () => onSelectTab('calendar'),
    },
    {
      title: 'Love Questions',
      subtitle: '9 categories to explore deeply',
      kind: 'questions' as const,
      action: () => onOpenSubView({ type: 'love_questions' }),
    },
    {
      title: 'Daily Challenge',
      subtitle:
        challengeCount === 2
          ? 'Completed together today'
          : challengeCount === 1
            ? '1 of 2 completed today'
            : 'New daily ritual awaits',
      kind: 'challenge' as const,
      action: () => onOpenSubView({ type: 'daily_challenge' }),
    },
    {
      title: 'Shared Memories',
      subtitle: 'Photo albums & special moments',
      kind: 'memories' as const,
      action: () => onOpenSubView({ type: 'memories' }),
    },
    {
      title: 'Bucket List',
      subtitle: 'Date spinner & shared dreams',
      kind: 'bucket_list' as const,
      action: () => onOpenSubView({ type: 'bucket_list' }),
    },
    {
      title: 'Our Journey',
      subtitle:
        daysTogether !== null
          ? `${daysTogether.toLocaleString()} days together`
          : 'Set anniversary & timer',
      kind: 'journey' as const,
      action: () => onOpenSubView({ type: 'our_journey' }),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-4 pt-safe">
        <FalxLogo size="sm" />
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => onOpenSubView({ type: 'notifications' })}
            aria-label="Open notifications"
            className="relative min-w-[44px] min-h-[44px] rounded-2xl bg-theme-elevated/80 border border-white/10 flex items-center justify-center text-theme-text hover:border-theme-accent/40 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-theme-accent text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Open profile and settings"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-theme-elevated/80 border border-white/10 flex items-center justify-center text-theme-text hover:border-theme-accent/40 transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Your profile"
            className="w-11 h-11 rounded-2xl overflow-hidden border border-theme-accent/40 shrink-0"
          >
            <img
              src={myPhoto}
              alt={myName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Main Couple Hero Section */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-theme-elevated via-theme-card to-theme-bg-end border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div
          className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-radial from-theme-accent/20 via-theme-accent/5 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-radial from-theme-accent2/22 via-theme-accent2/5 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-theme-muted">{connectedDateText}</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-theme-text">
              Welcome back, {firstName}
            </h1>

            {/* Daily romantic message */}
            {!editingMsg ? (
              <div className="mt-3 flex items-start gap-2.5 max-w-xl">
                <Sparkles className="w-4 h-4 text-theme-accent shrink-0 mt-1" />
                <p className="text-sm text-theme-text/90 leading-relaxed">
                  &ldquo;{couple.dailyMessage || fallbackMessage}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDraftMsg(couple.dailyMessage || fallbackMessage);
                    setEditingMsg(true);
                  }}
                  aria-label="Edit daily romantic message"
                  className="min-w-[36px] min-h-[36px] rounded-xl text-theme-muted hover:text-theme-accent flex items-center justify-center shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveDailyMessage} className="mt-3 flex flex-col sm:flex-row gap-2 max-w-xl">
                <input
                  type="text"
                  maxLength={300}
                  value={draftMsg}
                  onChange={(e) => setDraftMsg(e.target.value)}
                  placeholder="Write a sweet daily message..."
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-theme-bg/85 border border-white/15 text-sm text-theme-text focus:outline-none focus:border-theme-accent"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingMsg}
                    className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMsg(false)}
                    className="min-h-[42px] px-3 rounded-xl bg-white/5 text-xs text-theme-muted"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Connected Profiles + Animated Heart Connector */}
          <div className="flex items-center justify-center sm:justify-start gap-4 shrink-0 bg-theme-bg/45 border border-white/10 rounded-2xl px-5 py-4">
            <div className="flex flex-col items-center gap-1.5">
              <img
                src={myPhoto}
                alt={myName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border-2 border-theme-accent"
              />
              <span className="text-xs font-medium text-theme-text max-w-[76px] truncate">
                {myName.split(' ')[0]}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 px-1">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-0.5 rounded-full bg-gradient-to-r from-theme-accent to-theme-accent2" />
                <motion.div
                  animate={{ scale: [1, 1.18, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-theme-accent to-theme-accent2 flex items-center justify-center shadow-lg shadow-theme-accent/30"
                >
                  <Heart className="w-4 h-4 text-white fill-white" />
                </motion.div>
                <span className="w-5 h-0.5 rounded-full bg-gradient-to-r from-theme-accent2 to-theme-accent" />
              </div>
              {daysTogether !== null && (
                <span className="text-[11px] font-mono text-theme-muted tabular-nums">
                  {daysTogether}d
                </span>
              )}
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <img
                src={partnerPhoto}
                alt={partnerName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border-2 border-theme-accent2"
              />
              <span className="text-xs font-medium text-theme-text max-w-[76px] truncate">
                {partnerName.split(' ')[0]}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Partner Mood & Love Tap Check-in */}
      <MoodPulseCard profile={profile} couple={couple} onToast={onToast} />

      {/* Love Notes Quick Strip */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic(10, profile.hapticsEnabled);
          onOpenSubView({ type: 'love_notes' });
        }}
        className="w-full rounded-2xl bg-theme-card border border-white/10 px-5 py-4 flex items-center justify-between gap-4 text-left hover:border-theme-accent/45 transition-colors"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-theme-accent/25 to-theme-accent2/25 border border-theme-accent/30 flex items-center justify-center shrink-0">
            <MessageCircleHeart className="w-5 h-5 text-theme-accent" />
          </div>
          <div>
            <div className="text-sm font-semibold text-theme-text">
              Love Notes
              {unreadNotes > 0 && (
                <span className="ml-2 text-xs font-medium text-theme-accent tabular-nums">
                  · {unreadNotes} unread
                </span>
              )}
            </div>
            <div className="text-xs text-theme-muted">
              Send a private romantic note or surprise message to {partnerName.split(' ')[0]}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-theme-muted shrink-0" />
      </button>

      {/* Compatibility Test Spotlight Card */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic(10, profile.hapticsEnabled);
          onOpenSubView({ type: 'compatibility_test' });
        }}
        className="w-full rounded-3xl bg-gradient-to-r from-theme-elevated via-theme-card to-theme-elevated border border-theme-accent/35 px-5 py-4 flex items-center justify-between gap-4 text-left hover:border-theme-accent/65 transition-colors shadow-xl"
      >
        <div className="flex items-center gap-3.5">
          <DashboardCardArt kind="compatibility" />
          <div>
            <div className="text-sm sm:text-base font-display font-semibold text-theme-text">
              Compatibility Test
            </div>
            <div className="text-xs text-theme-muted mt-0.5">
              8 categories · Daily question · Independent partner quiz &amp; insights
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-theme-accent shrink-0" />
      </button>

      {/* 8 Primary Dashboard Cards */}
      <section aria-label="Couple features">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {cards.map((card, index) => (
            <motion.button
              key={card.title}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04, duration: 0.25 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                triggerHaptic(10, profile.hapticsEnabled);
                card.action();
              }}
              className="group rounded-3xl bg-theme-card/90 border border-white/10 p-4 sm:p-5 text-left flex flex-col justify-between min-h-[148px] hover:border-theme-accent/45 hover:bg-theme-elevated transition-colors"
            >
              <div className="flex items-start justify-between">
                <DashboardCardArt kind={card.kind} />
                <ChevronRight className="w-4 h-4 text-theme-muted/60 group-hover:text-theme-accent transition-colors" />
              </div>
              <div className="mt-4">
                <h2 className="font-display text-base sm:text-lg font-semibold text-theme-text leading-snug">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs text-theme-muted leading-relaxed">
                  {card.subtitle}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
};
