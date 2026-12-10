import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { Check, Copy, Heart, Link2, LogOut, Share2, Sparkles, UserPlus } from 'lucide-react';
import { auth, db, triggerHaptic } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import type { Couple, Invitation, UserProfile } from '../types/falex';
import { FalxLogo } from './FalxLogo';
import { ConfirmModal } from './Toast';
import { ensureUserProfileDoc } from './AuthScreen';

function generateSixCharCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const CoupleConnectScreen: React.FC<{
  profile: UserProfile;
  couple: Couple | null;
  onCoupleReady: (couple: Couple) => void;
  onCoupleCleared: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onCoupleReady, onCoupleCleared, onToast }) => {
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'create' | 'join'>('create');

  const handleCreateCouple = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (auth.currentUser) {
        await auth.currentUser.reload().catch(() => {});
        const ready = await ensureUserProfileDoc(
          auth.currentUser,
          profile.displayName,
          profile.photoURL
        );
        if (!ready) {
          onToast('error', 'Please verify your email or check your internet connection first.');
          return;
        }
      }

      // Reuse existing waiting or connected couple if one already exists for this user
      const existingCouplesSnap = await getDocs(
        query(
          collection(db, 'couples'),
          where('partnerIds', 'array-contains', profile.uid),
          limit(5)
        )
      ).catch(() => null);

      if (existingCouplesSnap && !existingCouplesSnap.empty) {
        const docs = existingCouplesSnap.docs.map((d) => d.data() as Couple);
        const existingConnected = docs.find((c) => c.status === 'connected');
        if (existingConnected) {
          onCoupleReady(existingConnected);
          onToast('success', 'Reconnected to your private couple space!');
          return;
        }
        const existingWaiting = docs.find((c) => c.status === 'waiting');
        if (existingWaiting) {
          await setDoc(
            doc(db, 'users', profile.uid),
            { coupleId: existingWaiting.id, updatedAt: serverTimestamp() },
            { merge: true }
          ).catch(() => {});
          onCoupleReady(existingWaiting);
          onToast('success', 'Your private couple code is ready!');
          return;
        }
      }

      const coupleId = `cpl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      let code = generateSixCharCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const existingCode = await getDoc(doc(db, 'invitations', code));
        if (!existingCode.exists()) break;
        code = generateSixCharCode();
      }

      const safeName = (profile.displayName || 'Partner').trim().slice(0, 80) || 'Partner';
      const safePhoto = (profile.photoURL || '').slice(0, 250000);

      const batch = writeBatch(db);
      const coupleRef = doc(db, 'couples', coupleId);
      const invRef = doc(db, 'invitations', code);
      const userRef = doc(db, 'users', profile.uid);

      const newCouplePayload: Couple = {
        id: coupleId,
        partnerIds: [profile.uid],
        partner1Id: profile.uid,
        partner1Name: safeName,
        partner1Photo: safePhoto,
        partner2Id: '',
        partner2Name: '',
        partner2Photo: '',
        inviteCode: code,
        status: 'waiting',
        relationshipStartDate: '',
        dailyMessage: 'Two hearts, one private space.',
      };

      batch.set(coupleRef, {
        ...newCouplePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(invRef, {
        code,
        coupleId,
        creatorId: profile.uid,
        creatorName: safeName,
        creatorPhoto: safePhoto,
        status: 'pending',
        acceptedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(userRef, {
        coupleId,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      onCoupleReady(newCouplePayload);
      triggerHaptic(18, profile.hapticsEnabled);
      onToast('success', 'Your private couple code is ready!');
    } catch (error) {
      console.error('Error generating couple code:', error);
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        onToast('error', 'Please verify your email address first, then try generating your code again.');
      } else if (msg.includes('offline') || msg.includes('network')) {
        onToast('error', 'No internet connection. Please check your network and try again.');
      } else {
        onToast('error', 'Unable to generate code right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCouple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length !== 6) {
      onToast('error', 'Please enter a valid 6-character invitation code.');
      return;
    }

    setLoading(true);
    try {
      if (auth.currentUser) {
        await auth.currentUser.reload().catch(() => {});
        const ready = await ensureUserProfileDoc(
          auth.currentUser,
          profile.displayName,
          profile.photoURL
        );
        if (!ready) {
          onToast('error', 'Please verify your email or check your internet connection first.');
          return;
        }
      }

      const invRef = doc(db, 'invitations', cleaned);
      const invSnap = await getDoc(invRef);
      if (!invSnap.exists()) {
        onToast('error', 'No couple invitation found for that code.');
        return;
      }

      const invitation = invSnap.data() as Invitation;
      if (invitation.status !== 'pending') {
        onToast('error', 'This invitation code has already been used or cancelled.');
        return;
      }
      if (invitation.creatorId === profile.uid) {
        onToast('error', 'You cannot use your own invitation code. Share it with your partner.');
        return;
      }

      const safeName = (profile.displayName || 'Partner').trim().slice(0, 80) || 'Partner';
      const safePhoto = (profile.photoURL || '').slice(0, 250000);

      const batch = writeBatch(db);
      const coupleRef = doc(db, 'couples', invitation.coupleId);
      const userRef = doc(db, 'users', profile.uid);

      batch.update(invRef, {
        status: 'accepted',
        acceptedBy: profile.uid,
        updatedAt: serverTimestamp(),
      });

      batch.update(coupleRef, {
        partnerIds: [invitation.creatorId, profile.uid],
        partner2Id: profile.uid,
        partner2Name: safeName,
        partner2Photo: safePhoto,
        status: 'connected',
        connectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(userRef, {
        coupleId: invitation.coupleId,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      // Immediately read and hydrate connected Couple state so joining phone enters the app without waiting
      let connectedCouple: Couple | null = null;
      try {
        const freshCoupleSnap = await getDoc(coupleRef);
        if (freshCoupleSnap.exists()) {
          connectedCouple = freshCoupleSnap.data() as Couple;
        }
      } catch {
        // Fallback below if immediate getDoc races
      }

      if (!connectedCouple) {
        connectedCouple = {
          id: invitation.coupleId,
          partnerIds: [invitation.creatorId, profile.uid],
          partner1Id: invitation.creatorId,
          partner1Name: invitation.creatorName || 'Partner',
          partner1Photo: invitation.creatorPhoto || '',
          partner2Id: profile.uid,
          partner2Name: safeName,
          partner2Photo: safePhoto,
          inviteCode: invitation.code,
          status: 'connected',
          relationshipStartDate: '',
          dailyMessage: 'Two hearts, one private space.',
        };
      }

      try {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: invitation.coupleId,
          recipientId: invitation.creatorId,
          senderId: profile.uid,
          type: 'partner_connected',
          title: 'Partner Connected!',
          body: `${safeName} joined your private FALEX space.`,
          targetRoute: 'home',
          targetId: invitation.coupleId,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking notification failure
      }

      triggerHaptic([20, 40, 20], profile.hapticsEnabled);
      const styles = getComputedStyle(document.documentElement);
      const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
      const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
      const c3 = styles.getPropertyValue('--text-primary').trim() || '#FFF7FA';
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 }, colors: [c1, c2, c3] });
      onToast('success', `Connected with ${invitation.creatorName}!`);
      onCoupleReady(connectedCouple);
    } catch (error) {
      console.error('Error joining couple:', error);
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        onToast('error', 'Unable to connect — please make sure your email is verified and the code is still active.');
      } else if (msg.includes('offline') || msg.includes('network')) {
        onToast('error', 'No internet connection. Please check your network and try again.');
      } else {
        onToast('error', 'Unable to connect with that code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const el = document.createElement('textarea');
        el.value = code;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        copiedOk = false;
      }
    }

    if (copiedOk) {
      setCopied(true);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', 'Invitation code copied');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      onToast('info', `Share code: ${code}`);
    }
  };

  const handleShareCode = async (code: string) => {
    const isNative = Capacitor.isNativePlatform();
    const shareText = isNative
      ? `Join me on FALEX — Two Hearts. One Connection.\nUse my private partner code: ${code}`
      : `Join me on FALEX — Two Hearts. One Connection.\nUse my private partner code: ${code}\n${window.location.origin}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on FALEX',
          text: shareText,
          ...(isNative ? {} : { url: window.location.origin }),
        });
        return;
      } catch {
        // User cancelled or share unsupported, fall back to copy
      }
    }
    await handleCopyCode(code);
  };

  const handleCancelWaiting = async () => {
    if (!couple) return;
    setLoading(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', profile.uid), {
        coupleId: '',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await deleteDoc(doc(db, 'invitations', couple.inviteCode)).catch(() => {});
      await deleteDoc(doc(db, 'couples', couple.id)).catch(() => {});
      onCoupleCleared();
      setConfirmCancelOpen(false);
      onToast('info', 'Waiting room cancelled. You can now enter a partner code.');
    } catch (error) {
      console.error('Error cancelling waiting room:', error);
      onToast('error', 'Unable to cancel waiting room right now.');
    } finally {
      setLoading(false);
    }
  };

  // Waiting Screen when Couple exists and status === 'waiting'
  if (couple && couple.status === 'waiting') {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end text-theme-text flex flex-col justify-between p-5 sm:p-8">
        <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
          <FalxLogo size="sm" />
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-theme-muted hover:text-theme-text inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-auto py-6">
          <div className="rounded-3xl bg-theme-card/90 border border-white/10 p-6 sm:p-8 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-theme-accent/25 to-theme-accent2/25 border border-theme-accent/30 flex items-center justify-center">
              <Heart className="w-8 h-8 text-theme-accent animate-pulse" />
            </div>

            <h1 className="mt-5 font-display text-2xl font-semibold text-theme-text">
              Waiting for Your Partner
            </h1>
            <p className="mt-2 text-sm text-theme-muted leading-relaxed">
              Share this private 6-character code with your partner. Your dashboard unlocks automatically the moment they join.
            </p>

            <div className="mt-6 rounded-2xl bg-theme-bg border border-theme-accent/30 py-5 px-4">
              <p className="text-xs text-theme-muted mb-1.5">Your Couple Code</p>
              <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.26em] text-theme-text tabular-nums">
                {couple.inviteCode}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleCopyCode(couple.inviteCode)}
                className="min-h-[48px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center justify-center gap-2 hover:bg-white/10"
              >
                {copied ? <Check className="w-4 h-4 text-theme-accent" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleShareCode(couple.inviteCode)}
                className="min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Invite</span>
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-theme-accent/50"
                />
                <div className="h-0.5 w-8 bg-gradient-to-r from-theme-accent to-theme-accent2/30 rounded-full" />
                <div className="w-10 h-10 rounded-full border border-dashed border-white/25 flex items-center justify-center text-theme-muted">
                  <UserPlus className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xs text-theme-muted">
                Connected: 1 of 2 partners ({profile.displayName})
              </p>

              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="mt-1 text-xs font-medium text-theme-muted hover:text-theme-accent py-2"
              >
                Have a code from your partner instead? Switch
              </button>
            </div>
          </div>
        </div>

        <ConfirmModal
          open={confirmCancelOpen}
          title="Leave Waiting Room?"
          description="Your current invite code will be cancelled so you can enter your partner's 6-character code instead."
          confirmLabel="Switch to Enter Code"
          loading={loading}
          onConfirm={handleCancelWaiting}
          onCancel={() => setConfirmCancelOpen(false)}
        />
        <div className="pb-safe" />
      </div>
    );
  }

  // Initial Pair / Create Couple Screen
  return (
    <div className="min-h-dvh bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end text-theme-text flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
        <FalxLogo size="sm" />
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-theme-muted hover:text-theme-text inline-flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-3xl bg-theme-card/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-white/15"
            />
            <div>
              <p className="text-xs text-theme-muted">Signed in as</p>
              <p className="font-semibold text-theme-text">{profile.displayName}</p>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            Connect With Your Partner
          </h1>
          <p className="mt-1.5 text-sm text-theme-muted leading-relaxed">
            FALEX is built strictly for two. Create a private space or enter your partner&apos;s 6-character code.
          </p>

          {/* Segmented control */}
          <div className="mt-6 grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-theme-bg">
            <button
              type="button"
              onClick={() => setActiveMode('create')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'create'
                  ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow-md'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Create Space
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('join')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'join'
                  ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow-md'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
            >
              Enter Code
            </button>
          </div>

          {activeMode === 'create' ? (
            <div className="mt-6">
              <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-5 text-center">
                <Sparkles className="w-7 h-7 text-theme-accent mx-auto mb-2.5" />
                <h2 className="font-semibold text-base text-theme-text">Start a Private Couple Space</h2>
                <p className="mt-1.5 text-xs text-theme-muted leading-relaxed">
                  You will receive a unique 6-character code to send to your partner. Once they enter it, everything syncs live.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleCreateCouple}
                className="mt-5 w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white shadow-lg shadow-theme-accent/25 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
              >
                <Heart className="w-4 h-4" />
                <span>{loading ? 'Creating Space...' : 'Generate Partner Code'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleJoinCouple} className="mt-6 space-y-4">
              <div>
                <label htmlFor="partner-code-input" className="block text-xs font-medium text-theme-muted mb-2">
                  Partner&apos;s 6-character code
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-theme-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="partner-code-input"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="E.g. K9M4PX"
                    className="w-full min-h-[52px] pl-11 pr-4 rounded-2xl bg-theme-bg border border-white/15 font-mono text-lg tracking-[0.24em] uppercase text-theme-text placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white shadow-lg shadow-theme-accent/25 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'Connecting...' : 'Connect With Partner'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="pb-safe" />
    </div>
  );
};
