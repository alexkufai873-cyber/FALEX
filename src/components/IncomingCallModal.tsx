import React, { useEffect } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Phone, PhoneOff } from 'lucide-react';
import { db, triggerHaptic } from '../lib/firebase';
import { callSounds } from '../lib/callSounds';
import type { CoupleCall, UserProfile } from '../types/falex';

export const IncomingCallModal: React.FC<{
  call: CoupleCall;
  profile: UserProfile;
  onAccept: () => void;
  onDecline: () => void;
}> = ({ call, profile, onAccept, onDecline }) => {
  useEffect(() => {
    callSounds.startIncomingRingtone();
    triggerHaptic([30, 80, 30, 80], profile.hapticsEnabled);

    return () => {
      callSounds.stopRingtone();
    };
  }, [call.id, profile.hapticsEnabled]);

  const handleDecline = async () => {
    callSounds.stopRingtone();
    triggerHaptic(14, profile.hapticsEnabled);
    try {
      await updateDoc(doc(db, 'calls', call.id), {
        status: 'declined',
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore
    }
    onDecline();
  };

  const handleAccept = async () => {
    callSounds.stopRingtone();
    callSounds.playConnectChime();
    triggerHaptic([20, 40], profile.hapticsEnabled);
    try {
      await updateDoc(doc(db, 'calls', call.id), {
        status: 'accepted',
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore
    }
    onAccept();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-3xl bg-theme-card border border-white/15 p-6 sm:p-8 text-center shadow-2xl space-y-6">
        <div className="relative mx-auto w-24 h-24">
          <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-theme-accent to-theme-accent2 opacity-50 blur-lg animate-ping" />
          <img
            src={call.callerPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
            alt={call.callerName}
            referrerPolicy="no-referrer"
            className="w-24 h-24 rounded-full object-cover border-4 border-theme-accent relative z-10 shadow-xl"
          />
        </div>

        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-theme-accent/20 text-theme-accent border border-theme-accent/30 text-xs font-semibold tracking-wide uppercase mb-2">
            Incoming FALEX Audio Call
          </span>
          <h2 className="font-display text-2xl font-semibold text-theme-text">
            {call.callerName}
          </h2>
          <p className="mt-1 text-xs text-theme-muted">
            Your partner is calling you...
          </p>
        </div>

        <div className="flex items-center justify-center gap-6 pt-2">
          {/* Decline Button */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={handleDecline}
              className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg shadow-rose-600/30 transition-transform active:scale-95"
              aria-label="Decline call"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
            <span className="text-xs text-theme-muted">Decline</span>
          </div>

          {/* Accept Button */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={handleAccept}
              className="w-16 h-16 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 transition-transform active:scale-95 animate-bounce"
              aria-label="Accept call"
            >
              <Phone className="w-7 h-7" />
            </button>
            <span className="text-xs text-emerald-400 font-medium">Accept</span>
          </div>
        </div>
      </div>
    </div>
  );
};
