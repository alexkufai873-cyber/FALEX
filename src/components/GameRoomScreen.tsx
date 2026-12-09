import React, { useEffect, useMemo, useState } from 'react';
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
  Check,
  Copy,
  Heart,
  Lock,
  Send,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import { GAME_DEFINITIONS, GAME_QUESTIONS_BY_TYPE } from '../data/questions';
import type { Couple, GameAnswer, GameRoom, GameType, UserProfile } from '../types/falex';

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
  const [submitting, setSubmitting] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [celebrated, setCelebrated] = useState(false);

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
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FF477E', '#8D4DE8', '#FFF7FA'],
      });
    }
  }, [room?.status, celebrated]);

  // Reset local input when question changes
  useEffect(() => {
    setDraftText('');
    setSelectedChoice('');
  }, [room?.currentQuestionIndex]);

  if (!room) {
    return (
      <div className="space-y-4 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>
        <div className="rounded-3xl bg-[#1A1530] border border-white/10 p-8 animate-pulse h-64" />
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
      await updateDoc(doc(db, 'gameRooms', room.id), {
        status: 'playing',
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(18, profile.hapticsEnabled);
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
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>

        <div className="max-w-lg mx-auto rounded-3xl bg-gradient-to-b from-[#211638] to-[#17122B] border border-white/10 p-6 sm:p-8 text-center shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#FF477E]">
            {isReady ? 'GAME READY' : 'GAME INVITATION'}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
            {gameDef.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#AAA6B7]">{gameDef.subtitle}</p>

          {/* Room Code Card */}
          <div className="mt-6 rounded-2xl bg-[#101022] border border-[#FF477E]/30 py-5 px-4">
            <p className="text-xs text-[#AAA6B7]">Game Room Code</p>
            <div className="mt-1 font-mono text-3xl font-bold tracking-[0.28em] text-[#FFF7FA] tabular-nums">
              {room.roomCode}
            </div>
          </div>

          {/* Partner Join Status */}
          <div className="mt-5 rounded-2xl bg-[#101022]/60 border border-white/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={myPhoto}
                alt={myName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-[#FF477E]"
              />
              <Heart className="w-4 h-4 text-[#FF477E]" />
              {isReady ? (
                <img
                  src={partnerPhoto}
                  alt={partnerName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#8D4DE8]"
                />
              ) : (
                <div className="w-10 h-10 rounded-full border border-dashed border-white/25 flex items-center justify-center text-xs text-[#AAA6B7]">
                  ?
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-[#FFF7FA]">
                {isReady ? 'Partner joined!' : 'Waiting for your partner'}
              </div>
              <div className="text-[11px] text-[#AAA6B7]">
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
                  className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/25 inline-flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <Send className="w-4 h-4" />
                  <span>{inviteSent ? 'Invite Sent — Send Again' : 'SEND INVITE'}</span>
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-[#FFF7FA] inline-flex items-center justify-center gap-2"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#FF477E]" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareInvite}
                    className="min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-[#FFF7FA] inline-flex items-center justify-center gap-2"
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
                className="mt-6 w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] inline-flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Join Game Room</span>
              </button>
            )
          ) : isHost ? (
            <button
              type="button"
              onClick={handleStartGame}
              className="mt-6 w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-base font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/25 inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <Sparkles className="w-5 h-5" />
              <span>Start Game</span>
            </button>
          ) : (
            <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 py-3.5 px-4 text-sm text-[#AAA6B7]">
              Waiting for {partnerName} to tap Start Game...
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. COMPLETED GAME SUMMARY
  if (room.status === 'completed') {
    const compatibilityPct = Math.min(
      100,
      Math.round(((room.matchedCount || 0) / Math.max(1, room.totalQuestions)) * 100)
    );
    const revealedList = [...answers]
      .filter((a) => a.isRevealed || a.authorId === profile.uid)
      .sort((a, b) => a.questionIndex - b.questionIndex);

    return (
      <div className="space-y-6 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Games
        </button>

        <div className="rounded-3xl bg-gradient-to-br from-[#211638] to-[#17122B] border border-[#FF477E]/35 p-6 sm:p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#FF477E] to-[#8D4DE8] flex items-center justify-center">
            <Trophy className="w-8 h-8 text-[#FFF7FA]" />
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
            {gameDef.title} Complete
          </h1>
          <div className="mt-5 grid grid-cols-3 gap-3 max-w-md mx-auto">
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-[#FF477E] tabular-nums">
                {compatibilityPct}%
              </div>
              <div className="text-[11px] text-[#AAA6B7]">Sync Score</div>
            </div>
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-[#FFF7FA] tabular-nums">
                {room.matchedCount}/{room.totalQuestions}
              </div>
              <div className="text-[11px] text-[#AAA6B7]">Matches</div>
            </div>
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-3">
              <div className="font-mono text-2xl font-bold text-[#8D4DE8] tabular-nums">
                {room.score}
              </div>
              <div className="text-[11px] text-[#AAA6B7]">Points</div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#AAA6B7]">All Revealed Answers</h2>
          {room.questionIds.map((qId, idx) => {
            const qItem = promptPool.find((p) => p.id === qId);
            const mine = revealedList.find((a) => a.questionIndex === idx && a.authorId === profile.uid);
            const theirs = revealedList.find((a) => a.questionIndex === idx && a.authorId === partnerId);
            return (
              <div key={qId} className="rounded-2xl bg-[#1A1530] border border-white/10 p-4 space-y-2.5">
                <p className="text-xs font-medium text-[#FF477E]">
                  Round {idx + 1} · {qItem?.prompt || 'Prompt'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div className="rounded-xl bg-[#101022]/70 p-3">
                    <div className="text-[11px] text-[#AAA6B7] mb-1">{myName}</div>
                    <div className="text-[#FFF7FA]">{mine?.answerText || '—'}</div>
                  </div>
                  <div className="rounded-xl bg-[#101022]/70 p-3">
                    <div className="text-[11px] text-[#AAA6B7] mb-1">{partnerName}</div>
                    <div className="text-[#FFF7FA]">{theirs?.answerText || '—'}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. LIVE GAMEPLAY
  return (
    <div className="space-y-6 pt-safe">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Room
        </button>
        <div className="text-xs font-mono text-[#AAA6B7] tabular-nums">
          Round {room.currentQuestionIndex + 1} / {room.totalQuestions} · {room.score} pts
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] transition-all duration-300"
          style={{ width: `${((room.currentQuestionIndex + 1) / room.totalQuestions) * 100}%` }}
        />
      </div>

      {/* Active Question Card */}
      <div className="rounded-3xl bg-[#1A1530] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FF477E]">
            {gameDef.title}
          </p>
          {isGuessMyAnswer && (
            <p className="mt-1 text-xs text-[#AAA6B7]">
              {amIAnswerer
                ? `Your turn to answer honestly — ${partnerName} will try to guess it!`
                : `Guess what ${partnerName} answered!`}
            </p>
          )}
          <h2 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-[#FFF7FA] leading-snug">
            {currentPrompt?.prompt}
          </h2>
        </div>

        {/* Submission Controls (before user submits) */}
        {!myAnswer && (
          <div className="space-y-3">
            {partnerSubmittedWaiting && (
              <div className="rounded-2xl bg-[#8D4DE8]/15 border border-[#8D4DE8]/35 px-4 py-3 text-xs text-[#FFF7FA] flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-[#8D4DE8] shrink-0" />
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
                      className="min-h-[76px] p-4 rounded-2xl bg-[#101022]/85 border border-white/15 text-left text-sm sm:text-base font-semibold text-[#FFF7FA] hover:border-[#FF477E] hover:bg-[#211638] transition-all"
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
                    className="min-h-[112px] p-4 rounded-2xl bg-[#101022]/85 border border-white/15 flex flex-col items-center justify-center gap-2.5 hover:border-[#FF477E] hover:bg-[#211638] transition-all"
                  >
                    <img
                      src={person.photo}
                      alt={person.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-white/20"
                    />
                    <span className="text-sm font-semibold text-[#FFF7FA]">{person.name}</span>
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
                    className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-[#101022]/85 border border-white/15 text-left text-sm font-medium text-[#FFF7FA] hover:border-[#FF477E] hover:bg-[#211638] transition-all"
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
                  className="w-full p-4 rounded-2xl bg-[#101022] border border-white/15 text-sm text-[#FFF7FA] placeholder:text-[#AAA6B7]/55 focus:outline-none focus:border-[#FF477E]"
                />
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitAnswer(draftText)}
                  className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Locking Answer...' : 'Lock In Answer'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Waiting for partner after user submitted */}
        {myAnswer && !bothSubmitted && (
          <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-6 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FF477E]/15 flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#FF477E]" />
            </div>
            <p className="text-sm font-semibold text-[#FFF7FA]">Your answer is locked in</p>
            <p className="text-xs text-[#AAA6B7]">
              Waiting for {partnerName} to submit so both answers reveal together.
            </p>
            <div className="mt-2 rounded-xl bg-white/5 px-4 py-2.5 text-xs text-[#FFF7FA]/85">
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
                  className="rounded-2xl bg-[#101022]/90 border border-[#FF477E]/30 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        src={card.photo}
                        alt={card.label}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <span className="text-xs font-semibold text-[#AAA6B7]">{card.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFavoriteAnswer(card.ans)}
                      aria-label="Favourite answer"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl hover:bg-white/5"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          card.ans.isFavorite ? 'text-[#FF477E] fill-[#FF477E]' : 'text-[#AAA6B7]'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-base font-medium text-[#FFF7FA] leading-relaxed">
                    {card.ans.answerText}
                  </p>
                </div>
              ))}
            </div>

            {/* Guess My Answer / Complete Sentence Point Award */}
            {isGuessMyAnswer && (
              <div className="rounded-2xl bg-[#211638] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#AAA6B7]">Did the guess match?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmMatchPoint(true)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#FF477E] text-xs font-semibold text-[#FFF7FA]"
                  >
                    Yes! +15 pts
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleAdvanceRound}
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] inline-flex items-center justify-center gap-2 hover:opacity-95"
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
