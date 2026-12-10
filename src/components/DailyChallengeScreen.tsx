import React from 'react';
import { doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle2, Flame, Sparkles } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import { getDailyChallengeForDate } from '../data/questions';
import type { Couple, DailyChallenge, UserProfile } from '../types/falex';

export const DailyChallengeScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  todayChallenge: DailyChallenge | null;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, todayChallenge, onBack, onToast }) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const template = getDailyChallengeForDate(todayKey);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const myPhoto = isP1 ? couple.partner1Photo : couple.partner2Photo;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  const completedBy = todayChallenge?.completedBy || [];
  const iCompleted = completedBy.includes(profile.uid);
  const partnerCompleted = completedBy.includes(partnerId);
  const bothCompleted = iCompleted && partnerCompleted;

  const handleToggleComplete = async () => {
    const docId = `dc_${couple.id}_${todayKey}`;
    try {
      if (!todayChallenge) {
        const batch = writeBatch(db);
        batch.set(doc(db, 'dailyChallenges', docId), {
          id: docId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          dateKey: todayKey,
          title: template.title,
          description: template.description,
          completedBy: [profile.uid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'daily_challenge',
          title: 'Daily Challenge Progress',
          body: `${myName} completed today's challenge: ${template.title}`,
          targetRoute: 'daily_challenge',
          targetId: docId,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        triggerHaptic(16, profile.hapticsEnabled);
        onToast('success', 'Marked completed! Your partner has been notified.');
      } else {
        const nextList = iCompleted
          ? completedBy.filter((id) => id !== profile.uid)
          : [...completedBy, profile.uid];

        await updateDoc(doc(db, 'dailyChallenges', docId), {
          completedBy: nextList,
          updatedAt: serverTimestamp(),
        });

        if (!iCompleted && nextList.length === 2) {
          const styles = getComputedStyle(document.documentElement);
          const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
          const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
          const c3 = styles.getPropertyValue('--text-primary').trim() || '#FFF7FA';
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
            colors: [c1, c2, c3],
          });
          onToast('success', 'You both completed today’s challenge!');
        } else if (!iCompleted) {
          const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          await setDoc(doc(db, 'notifications', notifId), {
            id: notifId,
            coupleId: couple.id,
            recipientId: partnerId,
            senderId: profile.uid,
            type: 'daily_challenge',
            title: 'Daily Challenge Update',
            body: `${myName} completed today's challenge!`,
            targetRoute: 'daily_challenge',
            targetId: docId,
            isRead: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          onToast('success', 'Challenge completed!');
        }
        triggerHaptic(14, profile.hapticsEnabled);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `dailyChallenges/${docId}`);
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="rounded-3xl bg-gradient-to-br from-theme-elevated to-theme-card border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-theme-accent">
            <Flame className="w-4 h-4" />
            <span>Today · {todayKey}</span>
          </div>
          <span className="text-xs font-mono text-theme-muted tabular-nums">
            {completedBy.length} / 2 completed
          </span>
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            {todayChallenge?.title || template.title}
          </h1>
          <p className="mt-3 text-base text-theme-muted leading-relaxed">
            {todayChallenge?.description || template.description}
          </p>
        </div>

        {/* Shared Progress */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { name: myName, photo: myPhoto, done: iCompleted },
            { name: partnerName, photo: partnerPhoto, done: partnerCompleted },
          ].map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-4 border flex items-center gap-3 ${
                p.done
                  ? 'bg-theme-accent/12 border-theme-accent/40'
                  : 'bg-theme-bg/70 border-white/10'
              }`}
            >
              <img
                src={p.photo}
                alt={p.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-theme-text truncate">{p.name}</div>
                <div className="text-xs text-theme-muted">
                  {p.done ? 'Completed' : 'In progress'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleToggleComplete}
          className={`w-full min-h-[52px] rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all ${
            bothCompleted
              ? 'bg-theme-elevated border border-theme-accent/50 text-theme-text'
              : iCompleted
                ? 'bg-white/10 text-theme-text hover:bg-white/15'
                : 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow-lg shadow-theme-accent/25 hover:opacity-95'
          }`}
        >
          {iCompleted ? <CheckCircle2 className="w-5 h-5 text-theme-accent" /> : <Sparkles className="w-5 h-5" />}
          <span>
            {bothCompleted
              ? 'Completed Together Today!'
              : iCompleted
                ? 'Completed by You (Tap to Undo)'
                : 'Mark Today’s Challenge Complete'}
          </span>
        </button>
      </div>
    </div>
  );
};
