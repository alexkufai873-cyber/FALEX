import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Lock, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import { LOVE_QUESTION_CATEGORIES, LOVE_QUESTIONS_DB } from '../data/questions';
import type { Couple, GameAnswer, GameQuestionSaved, UserProfile } from '../types/falex';

export const LoveQuestionsScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onBack, onToast }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(LOVE_QUESTION_CATEGORIES[0]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedQuestions, setSavedQuestions] = useState<GameQuestionSaved[]>([]);
  const [answers, setAnswers] = useState<GameAnswer[]>([]);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;

  const roomId = `lq_${couple.id}`;

  useEffect(() => {
    const qSaved = query(
      collection(db, 'gameQuestions'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(100)
    );
    const unsub1 = onSnapshot(
      qSaved,
      (snap) => setSavedQuestions(snap.docs.map((d) => d.data() as GameQuestionSaved)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'gameQuestions')
    );

    const qAns = query(
      collection(db, 'gameAnswers'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('roomId', '==', roomId),
      limit(100)
    );
    const unsub2 = onSnapshot(
      qAns,
      (snap) => setAnswers(snap.docs.map((d) => d.data() as GameAnswer)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'gameAnswers')
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [couple.id, profile.uid, roomId]);

  const filteredQuestions = useMemo(() => {
    if (selectedCategory === 'Favourites') {
      const favIds = new Set(savedQuestions.filter((s) => s.isFavorite).map((s) => s.questionId));
      return LOVE_QUESTIONS_DB.filter((q) => favIds.has(q.id));
    }
    return LOVE_QUESTIONS_DB.filter((q) => q.category === selectedCategory);
  }, [selectedCategory, savedQuestions]);

  const currentQuestion = filteredQuestions[index] || filteredQuestions[0];

  const myAnswer = currentQuestion
    ? answers.find((a) => a.questionId === currentQuestion.id && a.authorId === profile.uid)
    : undefined;
  const partnerAnswer = currentQuestion
    ? answers.find((a) => a.questionId === currentQuestion.id && a.authorId === partnerId)
    : undefined;
  const bothRevealed = Boolean(myAnswer && partnerAnswer && partnerAnswer.isRevealed);

  const isFav = currentQuestion
    ? savedQuestions.some((s) => s.questionId === currentQuestion.id && s.isFavorite)
    : false;

  const handleToggleFav = async () => {
    if (!currentQuestion) return;
    const savedId = `${couple.id}_${currentQuestion.id}`;
    try {
      if (isFav) {
        await deleteDoc(doc(db, 'gameQuestions', savedId));
        onToast('info', 'Removed from saved questions.');
      } else {
        await setDoc(doc(db, 'gameQuestions', savedId), {
          id: savedId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          authorId: profile.uid,
          questionId: currentQuestion.id,
          category: currentQuestion.category,
          prompt: currentQuestion.prompt,
          isFavorite: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        triggerHaptic(12, profile.hapticsEnabled);
        onToast('success', 'Question saved to Favourites.');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `gameQuestions/${savedId}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || !draft.trim()) return;
    setSubmitting(true);
    try {
      const myAnsId = `${roomId}_${currentQuestion.id}_q0_${profile.uid}`;
      const partnerAnsId = `${roomId}_${currentQuestion.id}_q0_${partnerId}`;
      // Note: if partner already submitted, partnerAnswer exists in `answers` ONLY if revealed, OR we should check!
      // Wait: Firestore rules prevent reading unrevealed partnerAnswer before we submit!
      // Let's handle that cleanly: try creating with isRevealed: false first; if partner already exists or we use a deterministic check, wait:
      // Let's check! If partner submitted first, `partnerAnsId` exists in Firestore, so creating with `isRevealed: false` would fail rule `!exists(partnerAnsId)`, whereas `isRevealed: true` succeeds!
      const batch = writeBatch(db);
      try {
        batch.set(doc(db, 'gameAnswers', myAnsId), {
          id: myAnsId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          roomId,
          questionId: currentQuestion.id,
          questionIndex: 0,
          authorId: profile.uid,
          partnerId,
          answerText: draft.trim().slice(0, 600),
          isRevealed: false,
          isFavorite: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch {
        // Partner already submitted first! Submit with isRevealed: true and atomically reveal partner's doc
        const revealBatch = writeBatch(db);
        revealBatch.set(doc(db, 'gameAnswers', myAnsId), {
          id: myAnsId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          roomId,
          questionId: currentQuestion.id,
          questionIndex: 0,
          authorId: profile.uid,
          partnerId,
          answerText: draft.trim().slice(0, 600),
          isRevealed: true,
          isFavorite: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        revealBatch.update(doc(db, 'gameAnswers', partnerAnsId), {
          isRevealed: true,
          updatedAt: serverTimestamp(),
        });
        await revealBatch.commit();
      }
      setDraft('');
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', 'Your answer has been saved.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'gameAnswers');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pt-safe">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-xs text-theme-muted tabular-nums">
          {filteredQuestions.length > 0 ? `${index + 1} / ${filteredQuestions.length}` : '0 / 0'}
        </span>
      </div>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Love Questions
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          One meaningful question at a time. Answers stay private until you both reply.
        </p>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[...LOVE_QUESTION_CATEGORIES, 'Favourites'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              setIndex(0);
              setDraft('');
            }}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white'
                : 'bg-theme-card border border-white/10 text-theme-muted hover:text-theme-text'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {!currentQuestion ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center">
          <Heart className="w-10 h-10 text-theme-accent/60 mx-auto mb-3" />
          <p className="text-sm font-medium text-theme-text">No saved favourite questions yet.</p>
          <p className="mt-1 text-xs text-theme-muted">
            Tap the heart icon on any question to keep it in your Favourites.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <span className="text-xs font-medium text-theme-accent">{currentQuestion.category}</span>
            <button
              type="button"
              onClick={handleToggleFav}
              aria-label="Save favourite question"
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/5 flex items-center justify-center hover:bg-white/10"
            >
              <Heart
                className={`w-5 h-5 ${isFav ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'}`}
              />
            </button>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-semibold text-theme-text leading-snug">
            {currentQuestion.prompt}
          </h2>

          {!myAnswer ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <textarea
                rows={3}
                maxLength={600}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Share your honest thoughts..."
                className="w-full p-4 rounded-2xl bg-theme-bg border border-white/15 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
              />
              <button
                type="submit"
                disabled={submitting || !draft.trim()}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Saving...' : 'Submit Answer'}</span>
              </button>
            </form>
          ) : !bothRevealed ? (
            <div className="rounded-2xl bg-theme-bg/80 border border-white/10 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-theme-accent">
                <Lock className="w-4 h-4" />
                <span>Waiting for {partnerName} to answer</span>
              </div>
              <p className="text-sm text-theme-text">{myAnswer.answerText}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-theme-bg/85 border border-theme-accent/30 p-4">
                <p className="text-xs font-semibold text-theme-accent mb-1.5">{myName}</p>
                <p className="text-sm text-theme-text leading-relaxed">{myAnswer.answerText}</p>
              </div>
              <div className="rounded-2xl bg-theme-bg/85 border border-theme-accent2/30 p-4">
                <p className="text-xs font-semibold text-theme-accent2 mb-1.5">{partnerName}</p>
                <p className="text-sm text-theme-text leading-relaxed">{partnerAnswer?.answerText}</p>
              </div>
            </div>
          )}

          {/* Next / Previous Question */}
          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => {
                setIndex((i) => Math.max(0, i - 1));
                setDraft('');
              }}
              className="min-h-[44px] px-4 rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={index + 1 >= filteredQuestions.length}
              onClick={() => {
                setIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
                setDraft('');
              }}
              className="min-h-[44px] px-4 rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
