import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { Heart, HeartPulse, Send, Smile } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import type { Couple, CoupleMood, CoupleMoodId, UserProfile } from '../types/falex';

const MOOD_OPTIONS: { id: CoupleMoodId; label: string; emoji: string }[] = [
  { id: 'in_love', label: 'In Love', emoji: '😍' },
  { id: 'missing_you', label: 'Missing You', emoji: '🥺' },
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'cozy', label: 'Cozy', emoji: '☕' },
  { id: 'playful', label: 'Playful', emoji: '😜' },
  { id: 'grateful', label: 'Grateful', emoji: '🥹' },
  { id: 'tired', label: 'Need Hugs', emoji: '🫂' },
  { id: 'excited', label: 'Excited', emoji: '✨' },
];

export const MoodPulseCard: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;

  const [moods, setMoods] = useState<CoupleMood[]>([]);
  const [editing, setEditing] = useState(false);
  const [selectedMood, setSelectedMood] = useState<CoupleMoodId>('in_love');
  const [noteDraft, setNoteDraft] = useState('');
  const [savingMood, setSavingMood] = useState(false);
  const [sendingTap, setSendingTap] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'coupleMoods'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(4)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMoods(snap.docs.map((d) => d.data() as CoupleMood));
      },
      () => {}
    );
    return unsub;
  }, [couple.id, profile.uid]);

  const myMoodDoc = useMemo(
    () => moods.find((m) => m.authorId === profile.uid) || null,
    [moods, profile.uid]
  );
  const partnerMoodDoc = useMemo(
    () => moods.find((m) => m.authorId === partnerId) || null,
    [moods, partnerId]
  );

  useEffect(() => {
    if (myMoodDoc) {
      setSelectedMood(myMoodDoc.mood);
      setNoteDraft(myMoodDoc.note || '');
    }
  }, [myMoodDoc]);

  const myMoodMeta = MOOD_OPTIONS.find((m) => m.id === (myMoodDoc?.mood || 'in_love')) || MOOD_OPTIONS[0];
  const partnerMoodMeta = partnerMoodDoc
    ? MOOD_OPTIONS.find((m) => m.id === partnerMoodDoc.mood) || MOOD_OPTIONS[0]
    : null;

  const totalLoveTaps = (myMoodDoc?.loveTapCount || 0) + (partnerMoodDoc?.loveTapCount || 0);

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMood(true);
    const moodDocId = `${couple.id}_${profile.uid}`;
    const cleanedNote = noteDraft.trim().slice(0, 120);

    try {
      if (myMoodDoc) {
        await updateDoc(doc(db, 'coupleMoods', moodDocId), {
          mood: selectedMood,
          note: cleanedNote,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'coupleMoods', moodDocId), {
          id: moodDocId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          authorId: profile.uid,
          mood: selectedMood,
          note: cleanedNote,
          loveTapCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setEditing(false);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', 'Your mood check-in is live!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'coupleMoods');
    } finally {
      setSavingMood(false);
    }
  };

  const handleSendLoveTap = async () => {
    if (!partnerId || sendingTap) return;
    setSendingTap(true);
    const moodDocId = `${couple.id}_${profile.uid}`;
    const nextTaps = (myMoodDoc?.loveTapCount || 0) + 1;

    try {
      const batch = writeBatch(db);
      if (myMoodDoc) {
        batch.update(doc(db, 'coupleMoods', moodDocId), {
          loveTapCount: nextTaps,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'coupleMoods', moodDocId), {
          id: moodDocId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          authorId: profile.uid,
          mood: selectedMood,
          note: '',
          loveTapCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: partnerId,
        senderId: profile.uid,
        type: 'thinking_of_you',
        title: `${myName} sent a Love Tap`,
        body: `${myName.split(' ')[0]} is thinking of you right now (${myMoodMeta.emoji} ${myMoodMeta.label}).`,
        targetRoute: 'home',
        targetId: couple.id,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      triggerHaptic([16, 25, 16], profile.hapticsEnabled);
      const styles = getComputedStyle(document.documentElement);
      const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
      const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
      confetti({ particleCount: 30, spread: 50, origin: { y: 0.55 }, colors: [c1, c2] });
      onToast('success', `Sent a Thinking of You tap to ${partnerName.split(' ')[0]}!`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'coupleMoods');
    } finally {
      setSendingTap(false);
    }
  };

  return (
    <section className="rounded-3xl bg-theme-card border border-white/10 p-5 space-y-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-theme-accent/20 to-theme-accent2/20 border border-theme-accent/30 flex items-center justify-center">
            <HeartPulse className="w-4 h-4 text-theme-accent" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-theme-text">
              Right Now Between Us
            </h2>
            <p className="text-xs text-theme-muted tabular-nums">
              {totalLoveTaps > 0
                ? `${totalLoveTaps.toLocaleString()} shared love taps`
                : 'Share your mood or send a heartbeat tap'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="min-h-[40px] px-3.5 rounded-xl bg-theme-elevated border border-white/10 text-xs font-semibold text-theme-text inline-flex items-center gap-1.5 hover:border-theme-accent/40 whitespace-nowrap shrink-0"
          >
            <Smile className="w-3.5 h-3.5 text-theme-accent2" />
            <span>{editing ? 'Close' : 'Set Mood'}</span>
          </button>

          <button
            type="button"
            disabled={sendingTap}
            onClick={handleSendLoveTap}
            className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-md shadow-theme-accent/20 hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>{sendingTap ? 'Sending...' : 'Love Tap'}</span>
          </button>
        </div>
      </div>

      {/* Both Partners Live Moods */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-theme-bg/70 border border-white/10 p-3.5 flex items-start gap-3">
          <span className="text-2xl leading-none mt-0.5" aria-hidden="true">
            {myMoodDoc ? myMoodMeta.emoji : '💭'}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-theme-accent">
              You · {myMoodDoc ? myMoodMeta.label : 'No mood set yet'}
            </div>
            <p className="text-xs text-theme-muted mt-0.5 truncate">
              {myMoodDoc?.note || 'Tap "Set Mood" to share how you feel'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-theme-bg/70 border border-white/10 p-3.5 flex items-start gap-3">
          <span className="text-2xl leading-none mt-0.5" aria-hidden="true">
            {partnerMoodMeta ? partnerMoodMeta.emoji : '💭'}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-theme-accent2">
              {partnerName.split(' ')[0]} ·{' '}
              {partnerMoodMeta ? partnerMoodMeta.label : 'Waiting for check-in'}
            </div>
            <p className="text-xs text-theme-muted mt-0.5 truncate">
              {partnerMoodDoc?.note ||
                (partnerMoodMeta
                  ? `Sent ${partnerMoodDoc?.loveTapCount || 0} love taps`
                  : 'Send a Love Tap to say hello')}
            </p>
          </div>
        </div>
      </div>

      {/* Inline Mood Selector */}
      {editing && (
        <form onSubmit={handleSaveMood} className="pt-2 border-t border-white/10 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMood(m.id);
                  triggerHaptic(8, profile.hapticsEnabled);
                }}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors ${
                  selectedMood === m.id
                    ? 'bg-theme-elevated border-theme-accent text-theme-text'
                    : 'bg-theme-bg/60 border-white/10 text-theme-muted hover:text-theme-text'
                }`}
              >
                <span aria-hidden="true">{m.emoji}</span>
                <span className="truncate">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={120}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Optional short status (e.g. Counting down to dinner)..."
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-theme-bg border border-white/10 text-xs sm:text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
            />
            <button
              type="submit"
              disabled={savingMood}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{savingMood ? 'Updating...' : 'Update Mood'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
