import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Copy,
  Flame,
  Heart,
  ImagePlus,
  Lock,
  MessageSquareHeart,
  Send,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, resizeImageToBlob, triggerHaptic } from '../lib/firebase';
import { GAME_DEFINITIONS, GAME_QUESTIONS_BY_TYPE } from '../data/questions';
import type { Couple, GameAnswer, GameRoom, GameType, TodChoice, UserProfile } from '../types/falex';

export const GameRoomScreen: React.FC<{
  roomId: string;
  gameType: GameType;
  profile: UserProfile;
  couple: Couple;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ roomId, gameType, profile, couple, onBack, onToast }) => {
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [answers, setAnswers] = useState<GameAnswer[]>([]);
  const [draftText, setDraftText] = useState('');
  const [selectedChoice, setSelectedChoice] = useState('');
  const [todPromptDraft, setTodPromptDraft] = useState('');
  const [todReplyText, setTodReplyText] = useState('');
  const [todReplyImage, setTodReplyImage] = useState<string | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [celebrated, setCelebrated] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const myPhoto = isP1 ? couple.partner1Photo : couple.partner2Photo;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  const gameDef = useMemo(
    () => GAME_DEFINITIONS.find((g) => g.type === gameType) || GAME_DEFINITIONS[0],
    [gameType]
  );

  // Subscribe to game room
  useEffect(() => {
    const roomPath = `gameRooms/${roomId}`;
    const unsub = onSnapshot(
      doc(db, 'gameRooms', roomId),
      (snap) => {
        if (snap.exists()) {
          setRoom(snap.data() as GameRoom);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, roomPath)
    );
    return unsub;
  }, [roomId]);

  // Subscribe to answers in this room (Firestore rules strictly return only own or revealed answers!)
  useEffect(() => {
    const q = query(
      collection(db, 'gameAnswers'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('roomId', '==', roomId),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as GameAnswer);
        setAnswers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'gameAnswers')
    );
    return unsub;
  }, [couple.id, profile.uid, roomId]);

  useEffect(() => {
    if (room?.status === 'completed' && !celebrated) {
      setCelebrated(true);
      const styles = getComputedStyle(document.documentElement);
      const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
      const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
      const c3 = styles.getPropertyValue('--text-primary').trim() || '#FFF7FA';
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: [c1, c2, c3],
      });
    }
  }, [room?.status, celebrated]);

  // Reset local input when question/turn changes
  useEffect(() => {
    setDraftText('');
    setSelectedChoice('');
    setTodPromptDraft('');
    setTodReplyText('');
    setTodReplyImage(null);
  }, [room?.currentQuestionIndex]);

  if (!room) {
    return (
      <div className="space-y-4 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>
        <div className="rounded-3xl bg-theme-card border border-white/10 p-8 animate-pulse h-64" />
      </div>
    );
  }

  const isHost = room.hostId === profile.uid;
  const currentQId = room.questionIds[room.currentQuestionIndex] || room.questionIds[0];
  const promptPool = GAME_QUESTIONS_BY_TYPE[room.gameType] || [];
  const currentPrompt = promptPool.find((q) => q.id === currentQId) || promptPool[0];

  const myAnswer = answers.find(
    (a) => a.questionIndex === room.currentQuestionIndex && a.authorId === profile.uid
  );
  const partnerAnswer = answers.find(
    (a) => a.questionIndex === room.currentQuestionIndex && a.authorId === partnerId
  );

  const bothSubmitted = Boolean(myAnswer && partnerAnswer && partnerAnswer.isRevealed);
  const partnerSubmittedWaiting =
    !myAnswer && room.roundSubmittedBy.includes(partnerId);

  // For Guess My Answer: alternate who answers vs who guesses each round
  const isGuessMyAnswer = room.gameType === 'guess_answer';
  const answererId = room.currentQuestionIndex % 2 === 0 ? room.hostId : partnerId === room.hostId ? profile.uid : partnerId;
  const amIAnswerer = isGuessMyAnswer && answererId === profile.uid;

  const handleSendInviteNotification = async () => {
    if (!partnerId) return;
    try {
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: partnerId,
        senderId: profile.uid,
        type: 'game_invite',
        title: `Game Invite: ${gameDef.title}`,
        body: `${myName} invited you to play! Room code: ${room.roomCode}`,
        targetRoute: `game:${room.gameType}:${room.id}`,
        targetId: room.id,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setInviteSent(true);
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', `Invitation sent to ${partnerName}!`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notifications');
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      onToast('success', 'Room code copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('info', `Room code: ${room.roomCode}`);
    }
  };

  const handleShareInvite = async () => {
    const text = `Join my FALEX game (${gameDef.title})! Use room code: ${room.roomCode}\n${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `FALEX — ${gameDef.title}`, text });
        return;
      } catch {
        // Fallback
      }
    }
    await handleCopyCode();
  };

  const handleGuestJoinRoom = async () => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'gameRooms', room.id), {
        guestId: profile.uid,
        status: 'ready',
        updatedAt: serverTimestamp(),
      });

      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: room.hostId,
        senderId: profile.uid,
        type: 'partner_joined_game',
        title: 'Partner Joined Your Game',
        body: `${myName} is ready in ${gameDef.title} (${room.roomCode}).`,
        targetRoute: `game:${room.gameType}:${room.id}`,
        targetId: room.id,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      triggerHaptic(16, profile.hapticsEnabled);
      onToast('success', 'Joined! Game is ready.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    }
  };

  const handleStartGame = async () => {
    try {
      const payload: Record<string, unknown> = {
        status: 'playing',
        updatedAt: serverTimestamp(),
      };
      if (room.gameType === 'truth_or_dare') {
        payload.todPhase = 'choosing';
        payload.todAskerId = room.hostId;
        payload.todResponderId = room.guestId || partnerId;
        payload.todChoice = '';
        payload.todPrompt = '';
      }
      await updateDoc(doc(db, 'gameRooms', room.id), payload);
      triggerHaptic(18, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    }
  };

  // Truth or Dare + Phase Handlers
  const todAskerId = room.todAskerId || room.hostId;
  const todResponderId =
    room.todResponderId || (todAskerId === room.hostId ? room.guestId || partnerId : room.hostId);
  const amIAsker = todAskerId === profile.uid;
  const amIResponder = todResponderId === profile.uid;
  const askerName = amIAsker ? myName : partnerName;
  const responderName = amIResponder ? myName : partnerName;
  const responderPhoto = amIResponder ? myPhoto : partnerPhoto;

  const handlePickTruthOrDare = async (choice: Exclude<TodChoice, ''>) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await updateDoc(doc(db, 'gameRooms', room.id), {
        todChoice: choice,
        todPhase: 'writing_prompt',
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(14, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendTodPrompt = async () => {
    const trimmed = todPromptDraft.trim().slice(0, 500);
    if (!trimmed) {
      onToast(
        'error',
        `Write your ${room.todChoice === 'dare' ? 'dare challenge' : 'truth question'} first.`
      );
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      await updateDoc(doc(db, 'gameRooms', room.id), {
        todPrompt: trimmed,
        todPhase: 'answering',
        updatedAt: serverTimestamp(),
      });
      setTodPromptDraft('');
      triggerHaptic(14, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTodImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessingImage(true);
    try {
      const readDataUrl = (blob: Blob) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') resolve(reader.result);
            else reject(new Error('Failed to encode image'));
          };
          reader.onerror = () => reject(new Error('Failed to read image'));
          reader.readAsDataURL(blob);
        });

      let dataUrl = await readDataUrl(await resizeImageToBlob(file, 960, 0.8));
      if (dataUrl.length > 880000) {
        dataUrl = await readDataUrl(await resizeImageToBlob(file, 720, 0.65));
      }
      if (dataUrl.length > 880000) {
        dataUrl = await readDataUrl(await resizeImageToBlob(file, 540, 0.55));
      }
      if (dataUrl.length > 960000) {
        onToast('error', 'That photo is too large. Please pick or snap a smaller picture.');
        return;
      }

      setTodReplyImage(dataUrl);
      triggerHaptic(10, profile.hapticsEnabled);
    } catch {
      onToast('error', 'Unable to process photo. Try another picture.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleSubmitTodAnswer = async () => {
    const text = todReplyText.trim().slice(0, 600);
    if (!text && !todReplyImage) {
      onToast('error', 'Write a reply or attach a camera photo / picture first.');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const answerId = `${room.id}_tod_q${room.currentQuestionIndex}_${profile.uid}`;
      const batch = writeBatch(db);

      batch.set(doc(db, 'gameAnswers', answerId), {
        id: answerId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        roomId: room.id,
        questionId: 'tod',
        questionIndex: room.currentQuestionIndex,
        authorId: profile.uid,
        partnerId,
        answerText: text || 'Photo reply',
        mediaUrl: todReplyImage || '',
        promptText: (room.todPrompt || '').slice(0, 500),
        todChoice: room.todChoice || '',
        isRevealed: true,
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'gameRooms', room.id), {
        todPhase: 'reviewing',
        roundSubmittedBy: [profile.uid],
        score: room.score + 15,
        matchedCount: room.matchedCount + 1,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setTodReplyText('');
      setTodReplyImage(null);
      triggerHaptic(16, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gameAnswers');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceTodTurn = async (forceFinish = false) => {
    const isLast = forceFinish || room.currentQuestionIndex + 1 >= room.totalQuestions;
    try {
      await updateDoc(doc(db, 'gameRooms', room.id), {
        currentQuestionIndex: isLast ? room.currentQuestionIndex : room.currentQuestionIndex + 1,
        roundSubmittedBy: [],
        status: isLast ? 'completed' : 'playing',
        todPhase: 'choosing',
        todAskerId: todResponderId,
        todResponderId: todAskerId,
        todChoice: '',
        todPrompt: '',
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(12, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    }
  };

  const handleSubmitAnswer = async (valueOverride?: string) => {
    const finalAnswer = (valueOverride ?? selectedChoice ?? draftText).trim().slice(0, 600);
    if (!finalAnswer) {
      onToast('error', 'Please pick or type an answer first.');
      return;
    }

    setSubmitting(true);
    try {
      const myAnswerId = `${room.id}_${currentQId}_q${room.currentQuestionIndex}_${profile.uid}`;
      const partnerAnswerId = `${room.id}_${currentQId}_q${room.currentQuestionIndex}_${partnerId}`;
      const partnerAlreadySubmitted = room.roundSubmittedBy.includes(partnerId);

      const batch = writeBatch(db);

      // Create my answer (isRevealed true ONLY if partner already submitted)
      batch.set(doc(db, 'gameAnswers', myAnswerId), {
        id: myAnswerId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        roomId: room.id,
        questionId: currentQId,
        questionIndex: room.currentQuestionIndex,
        authorId: profile.uid,
        partnerId,
        answerText: finalAnswer,
        isRevealed: partnerAlreadySubmitted,
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const nextSubmitted = Array.from(new Set([...room.roundSubmittedBy, profile.uid]));
      let nextMatched = room.matchedCount;
      let nextScore = room.score;

      if (partnerAlreadySubmitted) {
        // Atomically reveal partner's answer doc in the same batch!
        batch.update(doc(db, 'gameAnswers', partnerAnswerId), {
          isRevealed: true,
          updatedAt: serverTimestamp(),
        });

        // Compute automatic match check for choice-based games or exact text match
        if (partnerAnswer && partnerAnswer.answerText.toLowerCase() === finalAnswer.toLowerCase()) {
          nextMatched += 1;
          nextScore += 20;
        } else if (room.gameType !== 'complete_sentence' && room.gameType !== 'guess_answer') {
          // For choice games, check against room answers? Wait: partnerAnswer isn't readable BEFORE commit if not yet revealed!
          // That's why we award base participation points (+10) here and let matching be calculated cleanly on reveal or via explicit "Match / Point" confirmation!
          nextScore += 10;
        } else {
          nextScore += 10;
        }
      }

      batch.update(doc(db, 'gameRooms', room.id), {
        roundSubmittedBy: nextSubmitted,
        matchedCount: nextMatched,
        score: nextScore,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      triggerHaptic(14, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gameAnswers');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMatchPoint = async (isMatch: boolean) => {
    if (!room) return;
    try {
      await updateDoc(doc(db, 'gameRooms', room.id), {
        matchedCount: isMatch ? room.matchedCount + 1 : room.matchedCount,
        score: isMatch ? room.score + 15 : room.score,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(15, profile.hapticsEnabled);
      onToast('success', isMatch ? 'Match recorded! +15 pts' : 'Moved on!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    }
  };

  const handleAdvanceRound = async () => {
    const isLast = room.currentQuestionIndex + 1 >= room.totalQuestions;
    try {
      // Compute automatic match bonus for choice games right before advancing if both revealed answers match exactly
      let matchedBonus = 0;
      let scoreBonus = 0;
      if (
        myAnswer &&
        partnerAnswer &&
        room.gameType !== 'complete_sentence' &&
        room.gameType !== 'guess_answer' &&
        myAnswer.answerText.trim().toLowerCase() === partnerAnswer.answerText.trim().toLowerCase()
      ) {
        matchedBonus = 1;
        scoreBonus = 15;
      }

      await updateDoc(doc(db, 'gameRooms', room.id), {
        currentQuestionIndex: isLast ? room.currentQuestionIndex : room.currentQuestionIndex + 1,
        roundSubmittedBy: [],
        status: isLast ? 'completed' : 'playing',
        matchedCount: room.matchedCount + matchedBonus,
        score: room.score + scoreBonus,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(12, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameRooms/${room.id}`);
    }
  };

  const handleToggleFavoriteAnswer = async (ans: GameAnswer) => {
    try {
      await updateDoc(doc(db, 'gameAnswers', ans.id), {
        isFavorite: !ans.isFavorite,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gameAnswers/${ans.id}`);
    }
  };

  // 1. WAITING / INVITATION CARD OR READY LOBBY
  if (room.status === 'waiting' || room.status === 'ready') {
    const isReady = room.status === 'ready';
    return (
      <div className="space-y-6 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>

        <div className="max-w-lg mx-auto rounded-3xl bg-gradient-to-b from-theme-elevated to-theme-card border border-white/10 p-6 sm:p-8 text-center shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-theme-accent">
            {isReady ? 'GAME READY' : 'GAME INVITATION'}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            {gameDef.title}
          </h1>
          <p className="mt-1.5 text-sm text-theme-muted">{gameDef.subtitle}</p>

          {/* Room Code Card */}
          <div className="mt-6 rounded-2xl bg-theme-bg border border-theme-accent/30 py-5 px-4">
            <p className="text-xs text-theme-muted">Game Room Code</p>
            <div className="mt-1 font-mono text-3xl font-bold tracking-[0.28em] text-theme-text tabular-nums">
              {room.roomCode}
            </div>
          </div>

          {/* Partner Join Status */}
          <div className="mt-5 rounded-2xl bg-theme-bg/60 border border-white/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={myPhoto}
                alt={myName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-theme-accent"
              />
              <Heart className="w-4 h-4 text-theme-accent" />
              {isReady ? (
                <img
                  src={partnerPhoto}
                  alt={partnerName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-theme-accent2"
                />
              ) : (
                <div className="w-10 h-10 rounded-full border border-dashed border-white/25 flex items-center justify-center text-xs text-theme-muted">
                  ?
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-theme-text">
                {isReady ? 'Partner joined!' : 'Waiting for your partner'}
              </div>
              <div className="text-[11px] text-theme-muted">
                {isReady ? `${partnerName} is in the room` : 'Send invite or share room code'}
              </div>
            </div>
          </div>

          {!isReady ? (
            isHost ? (
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={handleSendInviteNotification}
                  className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white shadow-lg shadow-theme-accent/25 inline-flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <Send className="w-4 h-4" />
                  <span>{inviteSent ? 'Invite Sent — Send Again' : 'SEND INVITE'}</span>
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center justify-center gap-2"
                  >
                    {copied ? <Check className="w-4 h-4 text-theme-accent" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareInvite}
                    className="min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center justify-center gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share Invite</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGuestJoinRoom}
                className="mt-6 w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Join Game Room</span>
              </button>
            )
          ) : isHost ? (
            <button
              type="button"
              onClick={handleStartGame}
              className="mt-6 w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-base font-semibold text-white shadow-lg shadow-theme-accent/25 inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <Sparkles className="w-5 h-5" />
              <span>Start Game</span>
            </button>
          ) : (
            <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 py-3.5 px-4 text-sm text-theme-muted">
              Waiting for {partnerName} to tap Start Game...
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. COMPLETED GAME SUMMARY
  if (room.status === 'completed') {
    const isTod = room.gameType === 'truth_or_dare';
    const revealedList = [...answers]
      .filter((a) => a.isRevealed || a.authorId === profile.uid)
      .sort((a, b) => a.questionIndex - b.questionIndex);
    const totalShown = isTod ? Math.max(1, revealedList.length) : Math.max(1, room.totalQuestions);
    const compatibilityPct = Math.min(
      100,
      Math.round(((room.matchedCount || 0) / totalShown) * 100)
    );

    return (
      <div className="space-y-6 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>

        <div className="rounded-3xl bg-gradient-to-br from-theme-elevated to-theme-card border border-theme-accent/35 p-6 sm:p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-theme-accent to-theme-accent2 flex items-center justify-center">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            {gameDef.title} Complete
          </h1>
          <div className="mt-5 grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-theme-accent tabular-nums">
                {compatibilityPct}%
              </div>
              <div className="text-[11px] text-theme-muted">{isTod ? 'Completion' : 'Sync Score'}</div>
            </div>
            <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-theme-text tabular-nums">
                {room.matchedCount}/{isTod ? revealedList.length || room.totalQuestions : room.totalQuestions}
              </div>
              <div className="text-[11px] text-theme-muted">{isTod ? 'Turns Played' : 'Matches'}</div>
            </div>
            <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-theme-accent2 tabular-nums">
                {room.score}
              </div>
              <div className="text-[11px] text-theme-muted">Points</div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-theme-muted">
            {isTod ? 'Truth or Dare Highlights' : 'All Revealed Answers'}
          </h2>
          {isTod ? (
            revealedList.length === 0 ? (
              <div className="rounded-2xl bg-theme-card border border-white/10 p-5 text-center text-sm text-theme-muted">
                No turns were answered before ending this game.
              </div>
            ) : (
              revealedList.map((ans) => {
                const isAuthorMe = ans.authorId === profile.uid;
                const responder = isAuthorMe ? myName : partnerName;
                const asker = isAuthorMe ? partnerName : myName;
                return (
                  <div key={ans.id} className="rounded-2xl bg-theme-card border border-white/10 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                      <span className="font-semibold text-theme-accent">
                        Turn {ans.questionIndex + 1} · {ans.todChoice === 'dare' ? 'Dare' : 'Truth'}
                      </span>
                      <span>Asked by {asker}</span>
                    </div>
                    {ans.promptText && (
                      <p className="text-sm font-semibold text-theme-text">{ans.promptText}</p>
                    )}
                    <div className="rounded-xl bg-theme-bg/70 p-3 space-y-2.5">
                      <div className="text-[11px] text-theme-muted">{responder}&apos;s Reply</div>
                      {ans.mediaUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(ans.mediaUrl!)}
                          className="block w-full rounded-xl overflow-hidden border border-white/10"
                        >
                          <img
                            src={ans.mediaUrl}
                            alt="Truth or Dare reply"
                            referrerPolicy="no-referrer"
                            className="w-full max-h-72 object-cover"
                          />
                        </button>
                      )}
                      {ans.answerText && ans.answerText !== 'Photo reply' && (
                        <p className="text-sm text-theme-text whitespace-pre-wrap">{ans.answerText}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )
          ) : (
            room.questionIds.map((qId, idx) => {
              const qItem = promptPool.find((p) => p.id === qId);
              const mine = revealedList.find((a) => a.questionIndex === idx && a.authorId === profile.uid);
              const theirs = revealedList.find((a) => a.questionIndex === idx && a.authorId === partnerId);
              return (
                <div key={qId} className="rounded-2xl bg-theme-card border border-white/10 p-4 space-y-2.5">
                  <p className="text-xs font-medium text-theme-accent">
                    Round {idx + 1} · {qItem?.prompt || 'Prompt'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    <div className="rounded-xl bg-theme-bg/70 p-3">
                      <div className="text-[11px] text-theme-muted mb-1">{myName}</div>
                      <div className="text-theme-text">{mine?.answerText || '—'}</div>
                    </div>
                    <div className="rounded-xl bg-theme-bg/70 p-3">
                      <div className="text-[11px] text-theme-muted mb-1">{partnerName}</div>
                      <div className="text-theme-text">{theirs?.answerText || '—'}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {lightboxImage && (
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-5 right-5 p-3 rounded-full bg-white/15 text-white hover:bg-white/25"
              aria-label="Close image"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Full view"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            />
          </div>
        )}
      </div>
    );
  }

  // 3A. TRUTH OR DARE + LIVE TURN-BASED GAMEPLAY
  if (room.gameType === 'truth_or_dare') {
    const todPhase = room.todPhase || 'choosing';
    const todChoice = room.todChoice || '';
    const turnAnswer = answers.find((a) => a.questionIndex === room.currentQuestionIndex);
    const ideas = GAME_QUESTIONS_BY_TYPE.truth_or_dare.filter(
      (item) => !todChoice || item.optionA === todChoice
    );
    const isLastTurn = room.currentQuestionIndex + 1 >= room.totalQuestions;

    return (
      <div className="space-y-6 pt-safe">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit Room
          </button>
          <div className="text-xs font-mono text-theme-muted tabular-nums">
            Turn {room.currentQuestionIndex + 1} / {room.totalQuestions} · {room.score} pts
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-theme-accent to-theme-accent2 transition-all duration-300"
            style={{ width: `${((room.currentQuestionIndex + 1) / room.totalQuestions) * 100}%` }}
          />
        </div>

        <div className="rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-theme-accent">
              Truth or Dare + · {askerName} asks {responderName}
            </p>
            {todChoice && (
              <span className="text-xs font-semibold text-theme-text">
                {todChoice === 'dare' ? 'Picked Dare' : 'Picked Truth'}
              </span>
            )}
          </div>

          {/* PHASE 1: Responder picks Truth or Dare */}
          {todPhase === 'choosing' && (
            amIResponder ? (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-theme-text">
                    {askerName} asks you: Truth or Dare?
                  </h2>
                  <p className="mt-1.5 text-sm text-theme-muted">
                    Pick one below, then {askerName} will write your custom challenge.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handlePickTruthOrDare('truth')}
                    className="min-h-[112px] p-5 rounded-2xl bg-theme-bg/85 border border-white/15 hover:border-theme-accent hover:bg-theme-elevated text-left transition-all flex flex-col justify-between gap-3 disabled:opacity-60"
                  >
                    <div className="w-10 h-10 rounded-xl bg-theme-accent/20 text-theme-accent flex items-center justify-center">
                      <MessageSquareHeart className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-display text-lg font-semibold text-theme-text">Truth</div>
                      <p className="text-xs text-theme-muted mt-0.5">
                        Answer {askerName}&apos;s question honestly.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handlePickTruthOrDare('dare')}
                    className="min-h-[112px] p-5 rounded-2xl bg-theme-bg/85 border border-white/15 hover:border-theme-accent2 hover:bg-theme-elevated text-left transition-all flex flex-col justify-between gap-3 disabled:opacity-60"
                  >
                    <div className="w-10 h-10 rounded-xl bg-theme-accent2/20 text-theme-accent2 flex items-center justify-center">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-display text-lg font-semibold text-theme-text">Dare</div>
                      <p className="text-xs text-theme-muted mt-0.5">
                        Take on a fun challenge or snap a photo reply.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-6 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-theme-accent/15 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-theme-accent" />
                </div>
                <h2 className="font-display text-xl font-semibold text-theme-text">
                  You asked {responderName}: Truth or Dare?
                </h2>
                <p className="text-xs text-theme-muted max-w-sm mx-auto leading-relaxed">
                  Waiting for {responderName} to choose Truth or Dare. Once they pick, you&apos;ll write their challenge.
                </p>
              </div>
            )
          )}

          {/* PHASE 2: Asker writes custom Truth or Dare */}
          {todPhase === 'writing_prompt' && (
            amIAsker ? (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-theme-text">
                    {responderName} chose {todChoice === 'dare' ? 'Dare' : 'Truth'}!
                  </h2>
                  <p className="mt-1 text-sm text-theme-muted">
                    Write your {todChoice === 'dare' ? 'dare challenge' : 'truth question'} below for {responderName}.
                  </p>
                </div>

                <textarea
                  rows={3}
                  maxLength={500}
                  value={todPromptDraft}
                  onChange={(e) => setTodPromptDraft(e.target.value)}
                  placeholder={
                    todChoice === 'dare'
                      ? `Write a dare for ${responderName} (they can reply with a camera photo or text)...`
                      : `Ask ${responderName} a truth question...`
                  }
                  className="w-full p-4 rounded-2xl bg-theme-bg border border-white/15 text-sm text-theme-text placeholder:text-theme-muted/55 focus:outline-none focus:border-theme-accent"
                />

                <div className="space-y-2">
                  <p className="text-xs text-theme-muted">Quick ideas (tap to fill):</p>
                  <div className="flex flex-wrap gap-2">
                    {ideas.slice(0, 4).map((idea) => (
                      <button
                        key={idea.id}
                        type="button"
                        onClick={() => setTodPromptDraft(idea.prompt)}
                        className="text-left text-xs px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-theme-text transition-colors"
                      >
                        {idea.prompt}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting || !todPromptDraft.trim()}
                  onClick={handleSendTodPrompt}
                  className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-55"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : `Send ${todChoice === 'dare' ? 'Dare' : 'Truth'}`}</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-6 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-theme-accent2/15 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-theme-accent2" />
                </div>
                <h2 className="font-display text-xl font-semibold text-theme-text">
                  You chose {todChoice === 'dare' ? 'Dare' : 'Truth'}!
                </h2>
                <p className="text-xs text-theme-muted max-w-sm mx-auto leading-relaxed">
                  Waiting for {askerName} to write your {todChoice || 'challenge'}. It will appear here right away.
                </p>
              </div>
            )
          )}

          {/* PHASE 3: Responder sees prompt and sends text / camera / picture reply */}
          {todPhase === 'answering' && (
            amIResponder ? (
              <div className="space-y-5">
                <div className="rounded-2xl bg-theme-bg/85 border border-theme-accent/35 p-5 space-y-1.5">
                  <p className="text-xs font-semibold text-theme-accent">
                    {askerName}&apos;s {todChoice === 'dare' ? 'Dare' : 'Truth'} for You
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-theme-text leading-snug">
                    {room.todPrompt}
                  </h2>
                </div>

                <div className="space-y-3">
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={todReplyText}
                    onChange={(e) => setTodReplyText(e.target.value)}
                    placeholder="Write your reply (or attach a photo below)..."
                    className="w-full p-4 rounded-2xl bg-theme-bg border border-white/15 text-sm text-theme-text placeholder:text-theme-muted/55 focus:outline-none focus:border-theme-accent"
                  />

                  {/* Camera & Picture Upload Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={processingImage || submitting}
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[48px] px-4 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/15 text-xs sm:text-sm font-medium text-theme-text inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <Camera className="w-4 h-4 text-theme-accent" />
                      <span>Take Photo</span>
                    </button>

                    <button
                      type="button"
                      disabled={processingImage || submitting}
                      onClick={() => galleryInputRef.current?.click()}
                      className="min-h-[48px] px-4 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/15 text-xs sm:text-sm font-medium text-theme-text inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <ImagePlus className="w-4 h-4 text-theme-accent2" />
                      <span>Add Picture</span>
                    </button>
                  </div>

                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleTodImageSelect}
                    className="hidden"
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleTodImageSelect}
                    className="hidden"
                  />

                  {processingImage && (
                    <p className="text-xs text-theme-muted">Preparing photo...</p>
                  )}

                  {todReplyImage && (
                    <div className="relative rounded-2xl overflow-hidden border border-theme-accent/40 bg-theme-bg">
                      <img
                        src={todReplyImage}
                        alt="Attached reply preview"
                        className="w-full max-h-64 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setTodReplyImage(null)}
                        className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black"
                        aria-label="Remove photo"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={submitting || processingImage || (!todReplyText.trim() && !todReplyImage)}
                    onClick={handleSubmitTodAnswer}
                    className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-55"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Sending Reply...' : 'Send Answer'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-theme-bg/85 border border-white/10 p-5 space-y-1.5">
                  <p className="text-xs font-semibold text-theme-accent">
                    Your {todChoice === 'dare' ? 'Dare' : 'Truth'} Sent to {responderName}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-theme-text leading-snug">
                    {room.todPrompt}
                  </h2>
                </div>
                <div className="rounded-2xl bg-theme-bg/60 border border-white/10 p-5 text-center space-y-2">
                  <p className="text-sm font-medium text-theme-text">
                    Waiting for {responderName} to reply...
                  </p>
                  <p className="text-xs text-theme-muted">
                    They can answer with text, a camera snap, or a picture.
                  </p>
                </div>
              </div>
            )
          )}

          {/* PHASE 4: Both see the Truth/Dare prompt and answer (with photo if attached) */}
          {todPhase === 'reviewing' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-theme-bg/70 border border-white/10 p-4 space-y-1">
                <p className="text-xs font-semibold text-theme-accent">
                  {askerName}&apos;s {todChoice === 'dare' ? 'Dare' : 'Truth'}
                </p>
                <p className="font-display text-lg font-semibold text-theme-text">
                  {room.todPrompt || turnAnswer?.promptText}
                </p>
              </div>

              {turnAnswer ? (
                <div className="rounded-2xl bg-theme-bg/90 border border-theme-accent/35 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={responderPhoto}
                        alt={responderName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-xs font-semibold text-theme-text">{responderName}&apos;s Answer</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFavoriteAnswer(turnAnswer)}
                      aria-label="Favourite answer"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-white/5"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          turnAnswer.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'
                        }`}
                      />
                    </button>
                  </div>

                  {turnAnswer.mediaUrl && (
                    <div
                      onClick={() => setLightboxImage(turnAnswer.mediaUrl!)}
                      className="relative rounded-xl overflow-hidden border border-white/10 cursor-pointer group"
                    >
                      <img
                        src={turnAnswer.mediaUrl}
                        alt={`${responderName}'s photo reply`}
                        referrerPolicy="no-referrer"
                        className="w-full max-h-80 object-cover"
                      />
                      <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-black/70 text-white text-xs inline-flex items-center gap-1.5">
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Tap to zoom</span>
                      </div>
                    </div>
                  )}

                  {turnAnswer.answerText &&
                    !(turnAnswer.mediaUrl && turnAnswer.answerText === 'Photo reply') && (
                      <p className="text-base text-theme-text leading-relaxed whitespace-pre-wrap">
                        {turnAnswer.answerText}
                      </p>
                    )}
                </div>
              ) : (
                <div className="rounded-2xl bg-theme-bg/60 border border-white/10 p-5 text-center text-sm text-theme-muted">
                  Loading {responderName}&apos;s reply...
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => handleAdvanceTodTurn(false)}
                  className="flex-1 min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <span>
                    {isLastTurn ? 'Finish & View Summary' : 'Next Turn (Swap Roles)'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!isLastTurn && (
                  <button
                    type="button"
                    onClick={() => handleAdvanceTodTurn(true)}
                    className="min-h-[50px] px-5 rounded-2xl bg-white/8 border border-white/15 text-sm font-medium text-theme-text hover:bg-white/12"
                  >
                    End Game
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {lightboxImage && (
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-5 right-5 p-3 rounded-full bg-white/15 text-white hover:bg-white/25"
              aria-label="Close image"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Full view"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            />
          </div>
        )}
      </div>
    );
  }

  // 3B. LIVE GAMEPLAY (Standard Dual-Reveal Couple Games)
  return (
    <div className="space-y-6 pt-safe">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Room
        </button>
        <div className="text-xs font-mono text-theme-muted tabular-nums">
          Round {room.currentQuestionIndex + 1} / {room.totalQuestions} · {room.score} pts
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-theme-accent to-theme-accent2 transition-all duration-300"
          style={{ width: `${((room.currentQuestionIndex + 1) / room.totalQuestions) * 100}%` }}
        />
      </div>

      {/* Active Question Card */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-theme-accent">
            {gameDef.title}
          </p>
          {isGuessMyAnswer && (
            <p className="mt-1 text-xs text-theme-muted">
              {amIAnswerer
                ? `Your turn to answer honestly — ${partnerName} will try to guess it!`
                : `Guess what ${partnerName} answered!`}
            </p>
          )}
          <h2 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-theme-text leading-snug">
            {currentPrompt?.prompt}
          </h2>
        </div>

        {/* Submission Controls (before user submits) */}
        {!myAnswer && (
          <div className="space-y-3">
            {partnerSubmittedWaiting && (
              <div className="rounded-2xl bg-theme-accent2/15 border border-theme-accent2/35 px-4 py-3 text-xs text-theme-text flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-theme-accent2 shrink-0" />
                <span>{partnerName} has locked in an answer. Submit yours to reveal both!</span>
              </div>
            )}

            {/* Choice-based games */}
            {(room.gameType === 'this_or_that' || room.gameType === 'would_you_rather') &&
              currentPrompt?.optionA &&
              currentPrompt?.optionB && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[currentPrompt.optionA, currentPrompt.optionB].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSubmitAnswer(opt)}
                      className="min-h-[76px] p-4 rounded-2xl bg-theme-bg/85 border border-white/15 text-left text-sm sm:text-base font-semibold text-theme-text hover:border-theme-accent hover:bg-theme-elevated transition-all"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

            {room.gameType === 'who_more_likely' && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { name: myName, photo: myPhoto },
                  { name: partnerName, photo: partnerPhoto },
                ].map((person) => (
                  <button
                    key={person.name}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitAnswer(person.name)}
                    className="min-h-[112px] p-4 rounded-2xl bg-theme-bg/85 border border-white/15 flex flex-col items-center justify-center gap-2.5 hover:border-theme-accent hover:bg-theme-elevated transition-all"
                  >
                    <img
                      src={person.photo}
                      alt={person.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-white/20"
                    />
                    <span className="text-sm font-semibold text-theme-text">{person.name}</span>
                  </button>
                ))}
              </div>
            )}

            {room.gameType === 'know_me' && currentPrompt?.options && (
              <div className="space-y-2.5">
                {currentPrompt.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitAnswer(opt)}
                    className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-theme-bg/85 border border-white/15 text-left text-sm font-medium text-theme-text hover:border-theme-accent hover:bg-theme-elevated transition-all"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {(room.gameType === 'guess_answer' || room.gameType === 'complete_sentence') && (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  maxLength={600}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={currentPrompt?.placeholder || 'Write your answer...'}
                  className="w-full p-4 rounded-2xl bg-theme-bg border border-white/15 text-sm text-theme-text placeholder:text-theme-muted/55 focus:outline-none focus:border-theme-accent"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitAnswer(draftText)}
                  className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Locking Answer...' : 'Lock In Answer'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Waiting for partner after user submitted */}
        {myAnswer && !bothSubmitted && (
          <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-6 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-theme-accent/15 flex items-center justify-center">
              <Lock className="w-5 h-5 text-theme-accent" />
            </div>
            <p className="text-sm font-semibold text-theme-text">Your answer is locked in</p>
            <p className="text-xs text-theme-muted">
              Waiting for {partnerName} to submit so both answers reveal together.
            </p>
            <div className="mt-2 rounded-xl bg-white/5 px-4 py-2.5 text-xs text-theme-text/85">
              You answered: &ldquo;{myAnswer.answerText}&rdquo;
            </div>
          </div>
        )}

        {/* Revealed Side-by-Side Comparison */}
        {bothSubmitted && myAnswer && partnerAnswer && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: myName, photo: myPhoto, ans: myAnswer },
                { label: partnerName, photo: partnerPhoto, ans: partnerAnswer },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-theme-bg/90 border border-theme-accent/30 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        src={card.photo}
                        alt={card.label}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <span className="text-xs font-semibold text-theme-muted">{card.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFavoriteAnswer(card.ans)}
                      aria-label="Favourite answer"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl hover:bg-white/5"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          card.ans.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-base font-medium text-theme-text leading-relaxed">
                    {card.ans.answerText}
                  </p>
                </div>
              ))}
            </div>

            {/* Guess My Answer / Complete Sentence Point Award */}
            {isGuessMyAnswer && (
              <div className="rounded-2xl bg-theme-elevated border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-theme-muted">Did the guess match?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmMatchPoint(true)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-theme-accent text-xs font-semibold text-white"
                  >
                    Yes! +15 pts
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleAdvanceRound}
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <span>
                {room.currentQuestionIndex + 1 >= room.totalQuestions
                  ? 'Finish & View Compatibility Score'
                  : 'Next Question'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
