import React, { useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { ArrowRight, Flame, Gamepad2, HeartHandshake, Link2, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import { GAME_DEFINITIONS, GAME_QUESTIONS_BY_TYPE } from '../data/questions';
import type { Couple, GameRoom, GameType, SubView, UserProfile } from '../types/falex';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const GamesHub: React.FC<{
  profile: UserProfile;
  couple: Couple;
  activeRooms: GameRoom[];
  onOpenSubView: (view: SubView) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, activeRooms, onOpenSubView, onToast }) => {
  const [joinCode, setJoinCode] = useState('');
  const [creatingType, setCreatingType] = useState<GameType | null>(null);
  const [joining, setJoining] = useState(false);

  const handleStartRoom = async (gameType: GameType) => {
    setCreatingType(gameType);
    try {
      const def = GAME_DEFINITIONS.find((g) => g.type === gameType)!;
      const pool = [...GAME_QUESTIONS_BY_TYPE[gameType]];
      // Shuffle and take configured rounds
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const selected = pool.slice(0, Math.min(def.rounds, pool.length)).map((q) => q.id);

      const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const roomCode = generateRoomCode();

      const roomPayload: Record<string, unknown> = {
        id: roomId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        roomCode,
        gameType,
        hostId: profile.uid,
        guestId: '',
        status: 'waiting',
        currentQuestionIndex: 0,
        totalQuestions: selected.length,
        questionIds: selected,
        roundSubmittedBy: [],
        score: 0,
        matchedCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (gameType === 'truth_or_dare') {
        roomPayload.todPhase = 'choosing';
        roomPayload.todAskerId = profile.uid;
        roomPayload.todResponderId = '';
        roomPayload.todChoice = '';
        roomPayload.todPrompt = '';
      }

      await setDoc(doc(db, 'gameRooms', roomId), roomPayload);

      triggerHaptic(14, profile.hapticsEnabled);
      onOpenSubView({ type: 'game_lobby', gameType, roomId });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gameRooms');
    } finally {
      setCreatingType(null);
    }
  };

  const handleJoinByRoomCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length !== 6) {
      onToast('error', 'Enter a valid 6-character game room code.');
      return;
    }

    setJoining(true);
    try {
      const q = query(
        collection(db, 'gameRooms'),
        where('coupleId', '==', couple.id),
        where('partnerIds', 'array-contains', profile.uid),
        where('roomCode', '==', cleaned),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        onToast('error', 'No active game room found for that code.');
        setJoining(false);
        return;
      }
      const room = snap.docs[0].data() as GameRoom;
      setJoinCode('');
      onOpenSubView({ type: 'game_lobby', gameType: room.gameType, roomId: room.id });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'gameRooms');
    } finally {
      setJoining(false);
    }
  };

  const handleDeleteRoom = async (roomId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'gameRooms', roomId));
      triggerHaptic(8, profile.hapticsEnabled);
      onToast('info', 'Game room deleted.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `gameRooms/${roomId}`);
    }
  };

  const openRooms = activeRooms.filter((r) => r.status !== 'completed');

  return (
    <div className="space-y-6 pb-12">
      <div className="pt-safe">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Let&apos;s Play
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          Invite your partner into a private room and reveal your answers together in real time.
        </p>
      </div>

      {/* Join by Room Code */}
      <form
        onSubmit={handleJoinByRoomCode}
        className="rounded-3xl bg-theme-card border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shadow-xl"
      >
        <div className="relative flex-1">
          <Link2 className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            maxLength={6}
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Have a game room code? Enter 6 chars"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-theme-bg border border-white/10 font-mono text-sm tracking-widest uppercase text-theme-text placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:text-theme-muted/55 focus:outline-none focus:border-theme-accent"
          />
        </div>
        <button
          type="submit"
          disabled={joining}
          className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white whitespace-nowrap hover:opacity-95 disabled:opacity-60 shadow-md"
        >
          {joining ? 'Joining...' : 'Join Room'}
        </button>
      </form>

      {/* Active Live Rooms */}
      {openRooms.length > 0 && (
        <section aria-label="Active game rooms" className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-theme-muted">
            Live Rooms ({openRooms.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {openRooms.map((room) => {
              const def = GAME_DEFINITIONS.find((g) => g.type === room.gameType);
              return (
                <div
                  key={room.id}
                  onClick={() =>
                    onOpenSubView({ type: 'game_lobby', gameType: room.gameType, roomId: room.id })
                  }
                  className="rounded-2xl bg-theme-elevated border border-theme-accent/35 p-4 text-left flex items-center justify-between gap-3 hover:border-theme-accent transition-colors cursor-pointer shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-theme-accent to-theme-accent2 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-theme-text truncate">
                        {def?.title || 'Couple Game'}
                      </div>
                      <div className="text-xs text-theme-muted font-mono tabular-nums">
                        Code {room.roomCode} · {room.status === 'waiting' ? 'Waiting' : room.status === 'ready' ? 'Game Ready' : `Round ${room.currentQuestionIndex + 1}/${room.totalQuestions}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleDeleteRoom(room.id, e)}
                      className="p-2 rounded-xl text-theme-muted hover:text-rose-400 hover:bg-white/5 transition-colors"
                      title="Delete game room"
                      aria-label="Delete game room"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ArrowRight className="w-4 h-4 text-theme-accent" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Multiplayer Games */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {GAME_DEFINITIONS.map((game) => {
          const isTod = game.type === 'truth_or_dare';
          return (
            <div
              key={game.type}
              className={`rounded-3xl bg-theme-card/95 border p-5 flex flex-col justify-between transition-colors shadow-xl ${
                isTod
                  ? 'border-theme-accent/40 sm:col-span-2 lg:col-span-3'
                  : 'border-white/10 hover:border-theme-accent/45'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${game.accent} flex items-center justify-center shadow-lg`}
                  >
                    {isTod ? <Plus className="w-6 h-6 text-white" /> : <Gamepad2 className="w-5 h-5 text-white" />}
                  </div>
                  <span className="text-xs text-theme-muted tabular-nums">
                    {isTod ? `${game.rounds} turns · Live Custom + Camera` : `${game.rounds} rounds`}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-lg sm:text-xl font-semibold text-theme-text">
                  {game.title}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-theme-muted leading-relaxed">
                  {game.subtitle}
                </p>
              </div>

              <button
                type="button"
                disabled={creatingType === game.type}
                onClick={() => handleStartRoom(game.type)}
                className={`mt-5 w-full min-h-[46px] rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 ${
                  isTod
                    ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow-lg shadow-theme-accent/25 hover:opacity-95'
                    : 'bg-white/8 border border-white/10 text-theme-text hover:bg-gradient-to-r hover:from-theme-accent hover:to-theme-accent2 hover:text-white hover:border-transparent'
                }`}
              >
                <span>{creatingType === game.type ? 'Creating Room...' : 'Create Game Invite'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}

        {/* Game 7: Daily Couple Challenge Card */}
        <div className="rounded-3xl bg-gradient-to-br from-theme-elevated to-theme-card border border-theme-accent/30 p-5 flex flex-col justify-between sm:col-span-2 lg:col-span-3 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-theme-accent to-theme-accent2 flex items-center justify-center shrink-0 shadow-lg">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-theme-accent">Game 7 · Daily Activity</p>
                <h2 className="font-display text-xl font-semibold text-theme-text">
                  Daily Couple Challenge
                </h2>
                <p className="mt-1 text-xs text-theme-muted">
                  A fresh shared ritual every day with shared completion tracking for both partners.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubView({ type: 'daily_challenge' })}
              className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>Open Today&apos;s Challenge</span>
            </button>
          </div>
        </div>

        {/* Couple Compatibility Test Card */}
        <div className="rounded-3xl bg-gradient-to-br from-theme-card via-theme-elevated to-theme-card border border-theme-accent2/40 p-5 flex flex-col justify-between sm:col-span-2 lg:col-span-3 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-theme-accent2 to-theme-accent flex items-center justify-center shrink-0 shadow-lg">
                <HeartHandshake className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-theme-accent2">
                  8 Categories · 80 Questions + Daily Question
                </p>
                <h2 className="font-display text-xl font-semibold text-theme-text">
                  Compatibility Test
                </h2>
                <p className="mt-1 text-xs text-theme-muted">
                  Answer independently across 8 relationship dimensions, reveal results together, and explore conversation prompts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenSubView({ type: 'compatibility_test' })}
              className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent2 to-theme-accent text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Open Compatibility Test</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
