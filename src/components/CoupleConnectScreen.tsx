import React, { useState } from 'react';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { Check, Copy, Heart, Link2, LogOut, Share2, Sparkles, UserPlus } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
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
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'create' | 'join'>('create');

  const handleCreateCouple = async () => {
    setLoading(true);
    try {
      if (auth.currentUser) {
        await ensureUserProfileDoc(auth.currentUser, profile.displayName, profile.photoURL);
      }
      const coupleId = `cpl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      let code = generateSixCharCode();
      // Ensure invitation code does not collide
      const existingCode = await getDoc(doc(db, 'invitations', code));
      if (existingCode.exists()) {
        code = generateSixCharCode();
      }

      const batch = writeBatch(db);
      const coupleRef = doc(db, 'couples', coupleId);
      const invRef = doc(db, 'invitations', code);
      const userRef = doc(db, 'users', profile.uid);

      batch.set(coupleRef, {
        id: coupleId,
        partnerIds: [profile.uid],
        partner1Id: profile.uid,
        partner1Name: profile.displayName.slice(0, 80),
        partner1Photo: profile.photoURL.slice(0, 1000),
        partner2Id: '',
        partner2Name: '',
        partner2Photo: '',
        inviteCode: code,
        status: 'waiting',
        relationshipStartDate: '',
        dailyMessage: 'Two hearts, one private space.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(invRef, {
        code,
        coupleId,
        creatorId: profile.uid,
        creatorName: profile.displayName.slice(0, 80),
        creatorPhoto: profile.photoURL.slice(0, 1000),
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
      triggerHaptic(18, profile.hapticsEnabled);
      onToast('success', 'Your private couple code is ready!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'couples');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCouple = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length !== 6) {
      onToast('error', 'Please enter a valid 6-character invitation code.');
      return;
    }

    setLoading(true);
    try {
      if (auth.currentUser) {
        await ensureUserProfileDoc(auth.currentUser, profile.displayName, profile.photoURL);
      }
      const invRef = doc(db, 'invitations', cleaned);
      const invSnap = await getDoc(invRef);
      if (!invSnap.exists()) {
        onToast('error', 'No couple invitation found for that code.');
        setLoading(false);
        return;
      }

      const invitation = invSnap.data() as Invitation;
      if (invitation.status !== 'pending') {
        onToast('error', 'This invitation code has already been used or cancelled.');
        setLoading(false);
        return;
      }
      if (invitation.creatorId === profile.uid) {
        onToast('error', 'You cannot use your own invitation code. Share it with your partner.');
        setLoading(false);
        return;
      }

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
        partner2Name: profile.displayName.slice(0, 80),
        partner2Photo: profile.photoURL.slice(0, 1000),
        status: 'connected',
        connectedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(userRef, {
        coupleId: invitation.coupleId,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: invitation.coupleId,
        recipientId: invitation.creatorId,
        senderId: profile.uid,
        type: 'partner_connected',
        title: 'Partner Connected!',
        body: `${profile.displayName} joined your private FALEX space.`,
        targetRoute: 'home',
        targetId: invitation.coupleId,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      triggerHaptic([20, 40, 20], profile.hapticsEnabled);
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 }, colors: ['#FF477E', '#8D4DE8', '#FFF7FA'] });
      onToast('success', `Connected with ${invitation.creatorName}!`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to connect with code.';
      if (msg.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.WRITE, `invitations/${cleaned}`);
      } else {
        onToast('error', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', 'Invitation code copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('info', `Share code: ${code}`);
    }
  };

  const handleShareCode = async (code: string) => {
    const shareText = `Join me on FALEX — Two Hearts. One Connection.\nUse my private partner code: ${code}\n${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on FALEX',
          text: shareText,
          url: window.location.origin,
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
      await deleteDoc(doc(db, 'invitations', couple.inviteCode));
      await deleteDoc(doc(db, 'couples', couple.id));
      setConfirmCancelOpen(false);
      onToast('info', 'Waiting room cancelled. You can now enter a partner code.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `couples/${couple.id}`);
    } finally {
      setLoading(false);
    }
  };

  // Waiting Screen when Couple exists and status === 'waiting'
  if (couple && couple.status === 'waiting') {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-[#101022] via-[#16112B] to-[#211638] text-[#FFF7FA] flex flex-col justify-between p-5 sm:p-8">
        <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
          <FalxLogo size="sm" />
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#AAA6B7] hover:text-[#FFF7FA] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-auto py-6">
          <div className="rounded-3xl bg-[#191430]/90 border border-white/10 p-6 sm:p-8 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#FF477E]/25 to-[#8D4DE8]/25 border border-[#FF477E]/30 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#FF477E] animate-pulse" />
            </div>

            <h1 className="mt-5 font-display text-2xl font-semibold text-[#FFF7FA]">
              Waiting for Your Partner
            </h1>
            <p className="mt-2 text-sm text-[#AAA6B7] leading-relaxed">
              Share this private 6-character code with your partner. Your dashboard unlocks automatically the moment they join.
            </p>

            <div className="mt-6 rounded-2xl bg-[#101022] border border-[#FF477E]/30 py-5 px-4">
              <p className="text-xs text-[#AAA6B7] mb-1.5">Your Couple Code</p>
              <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.26em] text-[#FFF7FA] tabular-nums">
                {couple.inviteCode}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleCopyCode(couple.inviteCode)}
                className="min-h-[48px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-[#FFF7FA] inline-flex items-center justify-center gap-2 hover:bg-white/10"
              >
                {copied ? <Check className="w-4 h-4 text-[#FF477E]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleShareCode(couple.inviteCode)}
                className="min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] inline-flex items-center justify-center gap-2 hover:opacity-95"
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
                  className="w-10 h-10 rounded-full object-cover border border-[#FF477E]/50"
                />
                <div className="h-0.5 w-8 bg-gradient-to-r from-[#FF477E] to-[#8D4DE8]/30 rounded-full" />
                <div className="w-10 h-10 rounded-full border border-dashed border-white/25 flex items-center justify-center text-[#AAA6B7]">
                  <UserPlus className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xs text-[#AAA6B7]">
                Connected: 1 of 2 partners ({profile.displayName})
              </p>

              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="mt-1 text-xs font-medium text-[#AAA6B7] hover:text-[#FF477E] py-2"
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
    <div className="min-h-dvh bg-gradient-to-b from-[#101022] via-[#16112B] to-[#211638] text-[#FFF7FA] flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
        <FalxLogo size="sm" />
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#AAA6B7] hover:text-[#FFF7FA] inline-flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-3xl bg-[#191430]/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-white/15"
            />
            <div>
              <p className="text-xs text-[#AAA6B7]">Signed in as</p>
              <p className="font-semibold text-[#FFF7FA]">{profile.displayName}</p>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
            Connect With Your Partner
          </h1>
          <p className="mt-1.5 text-sm text-[#AAA6B7] leading-relaxed">
            FALEX is built strictly for two. Create a private space or enter your partner&apos;s 6-character code.
          </p>

          {/* Segmented control */}
          <div className="mt-6 grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#101022]">
            <button
              type="button"
              onClick={() => setActiveMode('create')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'create'
                  ? 'bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-[#FFF7FA] shadow-md'
                  : 'text-[#AAA6B7] hover:text-[#FFF7FA]'
              }`}
            >
              Create Space
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('join')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeMode === 'join'
                  ? 'bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-[#FFF7FA] shadow-md'
                  : 'text-[#AAA6B7] hover:text-[#FFF7FA]'
              }`}
            >
              Enter Code
            </button>
          </div>

          {activeMode === 'create' ? (
            <div className="mt-6">
              <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-5 text-center">
                <Sparkles className="w-7 h-7 text-[#FF477E] mx-auto mb-2.5" />
                <h2 className="font-semibold text-base text-[#FFF7FA]">Start a Private Couple Space</h2>
                <p className="mt-1.5 text-xs text-[#AAA6B7] leading-relaxed">
                  You will receive a unique 6-character code to send to your partner. Once they enter it, everything syncs live.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleCreateCouple}
                className="mt-5 w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/25 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
              >
                <Heart className="w-4 h-4" />
                <span>{loading ? 'Creating Space...' : 'Generate Partner Code'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleJoinCouple} className="mt-6 space-y-4">
              <div>
                <label htmlFor="partner-code-input" className="block text-xs font-medium text-[#AAA6B7] mb-2">
                  Partner&apos;s 6-character code
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-[#AAA6B7] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="partner-code-input"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="E.g. K9M4PX"
                    className="w-full min-h-[52px] pl-11 pr-4 rounded-2xl bg-[#101022] border border-white/15 font-mono text-lg tracking-[0.24em] uppercase text-[#FFF7FA] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#AAA6B7]/50 focus:outline-none focus:border-[#FF477E]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/25 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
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
