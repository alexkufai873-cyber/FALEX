import React, { useEffect, useRef, useState } from 'react';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  setDoc,
} from 'firebase/firestore';
import {
  Mic,
  MicOff,
  PhoneOff,
  Heart,
} from 'lucide-react';
import { db, triggerHaptic } from '../lib/firebase';
import { callSounds } from '../lib/callSounds';
import type { Couple, CoupleCall, UserProfile } from '../types/falex';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const CallModal: React.FC<{
  call: CoupleCall;
  profile: UserProfile;
  couple: Couple;
  onClose: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ call, profile, couple, onClose, onToast }) => {
  const isCaller = call.callerId === profile.uid;
  const partnerName = isCaller ? call.receiverName : call.callerName;
  const partnerPhoto = isCaller
    ? (couple.partner1Id === profile.uid ? couple.partner2Photo : couple.partner1Photo)
    : call.callerPhoto;

  const [callStatus, setCallStatus] = useState<CoupleCall['status']>(call.status);
  const [duration, setDuration] = useState(0);
  const [micMuted, setMicMuted] = useState(false);

  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const hasEndedRef = useRef(false);
  const hasAnsweredRef = useRef(false);
  const queuedRemoteIceRef = useRef<RTCIceCandidateInit[]>([]);
  const addedIceCountRef = useRef(0);
  const durationRef = useRef(0);

  const handleCleanUp = () => {
    callSounds.stopRingtone();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    remoteStreamRef.current = null;
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
  };

  const flushRemoteIce = async (pc: RTCPeerConnection) => {
    if (!pc.remoteDescription || queuedRemoteIceRef.current.length === 0) return;
    const toAdd = queuedRemoteIceRef.current.splice(0, queuedRemoteIceRef.current.length);
    for (const c of toAdd) {
      await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
    }
  };

  const answerOfferIfNeeded = async (pc: RTCPeerConnection, offerJson?: string) => {
    if (isCaller || hasAnsweredRef.current || !offerJson) return;
    try {
      hasAnsweredRef.current = true;
      const offerDesc = new RTCSessionDescription(JSON.parse(offerJson));
      await pc.setRemoteDescription(offerDesc);
      await flushRemoteIce(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await updateDoc(doc(db, 'calls', call.id), {
        answer: JSON.stringify(answer),
        status: 'accepted',
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (e) {
      hasAnsweredRef.current = false;
      console.error('Error answering WebRTC offer', e);
    }
  };

  // Firestore Call document listener
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'calls', call.id), async (snap) => {
      if (hasEndedRef.current) return;
      if (!snap.exists()) {
        hasEndedRef.current = true;
        handleCleanUp();
        onClose();
        return;
      }
      const data = snap.data() as CoupleCall;
      setCallStatus(data.status);

      if (data.status === 'declined') {
        hasEndedRef.current = true;
        callSounds.stopRingtone();
        callSounds.playEndChime();
        onToast('info', `${partnerName} declined the call.`);
        handleCleanUp();
        onClose();
        return;
      }

      if (data.status === 'ended') {
        hasEndedRef.current = true;
        callSounds.stopRingtone();
        callSounds.playEndChime();
        onToast('info', 'Call ended.');
        handleCleanUp();
        onClose();
        return;
      }

      if (data.status === 'accepted' && isCaller && data.answer && pcRef.current) {
        try {
          if (pcRef.current.signalingState === 'have-local-offer') {
            const answerDesc = new RTCSessionDescription(JSON.parse(data.answer));
            await pcRef.current.setRemoteDescription(answerDesc);
            await flushRemoteIce(pcRef.current);
            callSounds.stopRingtone();
            callSounds.playConnectChime();
          }
        } catch {
          // Ignore WebRTC state race conditions
        }
      }

      if (!isCaller && data.offer && pcRef.current && !hasAnsweredRef.current) {
        await answerOfferIfNeeded(pcRef.current, data.offer);
      }

      // Handle ICE candidates (queue until remoteDescription is ready)
      const iceData = isCaller ? data.receiverIce : data.callerIce;
      if (iceData) {
        try {
          const candidates = JSON.parse(iceData);
          if (Array.isArray(candidates) && candidates.length > addedIceCountRef.current) {
            const fresh = candidates.slice(addedIceCountRef.current);
            addedIceCountRef.current = candidates.length;
            if (pcRef.current && pcRef.current.remoteDescription) {
              for (const c of fresh) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
              }
            } else {
              queuedRemoteIceRef.current.push(...fresh);
            }
          }
        } catch {
          // Ignore ICE parsing errors
        }
      }
    });

    return () => unsub();
  }, [call.id, isCaller, partnerName]);

  // Duration timer when call is accepted
  useEffect(() => {
    let timer: number | null = null;
    if (callStatus === 'accepted') {
      timer = window.setInterval(() => {
        setDuration((prev) => {
          const next = prev + 1;
          durationRef.current = next;
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [callStatus]);

  // WebRTC initialization (Audio Only)
  useEffect(() => {
    let isMounted = true;
    const pendingCandidates: RTCIceCandidateInit[] = [];

    async function initWebRTC() {
      if (isCaller) {
        callSounds.startOutgoingRingtone();
      } else {
        callSounds.stopRingtone();
        callSounds.playConnectChime();
      }

      // Acquire User Audio Stream
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      } catch (err) {
        console.warn('Microphone access restricted', err);
        onToast('info', 'Microphone permission needed for audio calling.');
      }

      if (!isMounted) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      if (stream) {
        localStreamRef.current = stream;
      }

      // Create Peer Connection
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      const remoteStream = new MediaStream();
      remoteStreamRef.current = remoteStream;
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }

      // Add local audio tracks to peer connection
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream!);
        });
      }

      // Handle remote audio tracks
      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => {
          remoteStream.addTrack(track);
        });
        remoteAudioRef.current?.play().catch(() => {});
      };

      // Collect local ICE candidates
      pc.onicecandidate = async (event) => {
        if (event.candidate && !hasEndedRef.current) {
          pendingCandidates.push(event.candidate.toJSON());
          const field = isCaller ? 'callerIce' : 'receiverIce';
          try {
            await updateDoc(doc(db, 'calls', call.id), {
              [field]: JSON.stringify(pendingCandidates),
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Ignore
          }
        }
      };

      // If Caller: Create Offer
      if (isCaller) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await updateDoc(doc(db, 'calls', call.id), {
            offer: JSON.stringify(offer),
            updatedAt: serverTimestamp(),
          });
        } catch (e) {
          console.error('Error creating WebRTC offer', e);
        }
      }

      // If Receiver: Handle Offer if already present
      if (!isCaller && call.offer) {
        await answerOfferIfNeeded(pc, call.offer);
      }
    }

    initWebRTC();

    return () => {
      isMounted = false;
      handleCleanUp();
    };
  }, []);

  const handleEndCall = async (notifyPartner = true) => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;

    triggerHaptic(18, profile.hapticsEnabled);
    callSounds.stopRingtone();
    callSounds.playEndChime();

    const finalDuration = durationRef.current;

    if (notifyPartner) {
      try {
        await updateDoc(doc(db, 'calls', call.id), {
          status: 'ended',
          endedAt: serverTimestamp(),
          duration: finalDuration,
          updatedAt: serverTimestamp(),
        });

        // Add a WhatsApp-style audio call summary card to the messages collection
        const durationText = finalDuration > 0 ? ` (${formatDuration(finalDuration)})` : ' (No answer)';
        const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(doc(db, 'messages', msgId), {
          id: msgId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          senderId: profile.uid,
          senderName: (profile.displayName || 'Me').slice(0, 80),
          senderPhoto: (profile.photoURL || '').slice(0, 250000),
          text: `📞 Audio Call${durationText}`,
          mediaUrl: '',
          mediaType: 'call',
          isFavorite: false,
          status: 'read',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore firestore updates if already deleted/ended
      }
    }

    handleCleanUp();
    onClose();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicMuted(!audioTrack.enabled);
        triggerHaptic(8, profile.hapticsEnabled);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-theme-deep text-theme-text flex flex-col justify-between overflow-hidden select-none animate-in fade-in duration-200">
      {/* Hidden audio element for remote stream audio */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {/* Top Bar */}
      <div className="relative z-20 px-5 pt-safe pb-4 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <h2 className="font-display font-semibold text-sm sm:text-base text-theme-text drop-shadow">
              {partnerName}
            </h2>
            <p className="text-xs text-theme-muted drop-shadow">
              {callStatus === 'ringing'
                ? isCaller
                  ? 'Calling...'
                  : 'Connecting...'
                : `Connected · ${formatDuration(duration)}`}
            </p>
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-theme-accent/20 border border-theme-accent/30 text-xs font-mono font-medium tracking-wider text-theme-accent">
          AUDIO CALL
        </div>
      </div>

      {/* Main Audio Call View */}
      <div className="relative flex-1 flex flex-col items-center justify-center p-6 text-center overflow-hidden">
        <div className="relative mb-6">
          <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-theme-accent/30 to-theme-accent2/30 blur-2xl animate-pulse" />
          <img
            src={partnerPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'}
            alt={partnerName}
            referrerPolicy="no-referrer"
            className="w-32 h-32 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-theme-accent/80 relative z-10 shadow-2xl"
          />
          {callStatus === 'ringing' && (
            <div className="absolute -bottom-2 -right-2 bg-theme-accent text-white p-2.5 rounded-full shadow-lg z-20 animate-bounce">
              <Heart className="w-5 h-5 fill-current" />
            </div>
          )}
          <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-30 pointer-events-none" />
        </div>

        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text drop-shadow">
          {partnerName}
        </h3>
        <p className="mt-2 text-sm text-theme-muted">
          {callStatus === 'ringing' ? (isCaller ? 'Ringing partner...' : 'Connecting...') : formatDuration(duration)}
        </p>

        {/* Audio Wave Visualizer */}
        <div className="mt-8 flex items-center gap-1.5 h-10">
          {[16, 28, 20, 36, 18, 30, 14, 34, 22, 38, 24, 16].map((height, idx) => (
            <span
              key={idx}
              style={{ height: `${height}px` }}
              className={`w-1 rounded-full bg-gradient-to-t from-theme-accent to-theme-accent2 ${
                callStatus === 'accepted' ? 'animate-pulse' : 'opacity-40'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Floating Call Control Bar (WhatsApp Style) */}
      <div className="relative z-20 p-6 pb-safe bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-center gap-6">
        {/* Mute Mic Toggle */}
        <button
          type="button"
          onClick={toggleMute}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
            micMuted
              ? 'bg-rose-500/90 text-white shadow-lg'
              : 'bg-white/15 backdrop-blur-md text-white hover:bg-white/25 border border-white/20'
          }`}
          aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {micMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        {/* End Call Button */}
        <button
          type="button"
          onClick={() => handleEndCall(true)}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center justify-center shadow-xl shadow-red-600/40 hover:scale-105 active:scale-95 transition-all"
          aria-label="End call"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
};
