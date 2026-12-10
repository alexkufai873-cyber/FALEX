import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  History,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import {
  COMPATIBILITY_CATEGORIES,
  COMPATIBILITY_QUESTIONS,
  QUESTIONS_BY_CATEGORY,
  computeCompatibilityReport,
  getDailyCompatibilityQuestion,
} from '../data/compatibilityQuestions';
import type {
  CompatibilityCategoryId,
  CompatibilityDailyAnswer,
  CompatibilityTestResponse,
  CompatibilityTestSession,
  Couple,
  UserProfile,
} from '../types/falex';
import {
  CompatibilityCategoryIcon,
  CompatibilityHeroArt,
} from './CompatibilityIllustrations';
import { CompatibilityResultsView } from './CompatibilityResultsView';

type ScreenTab = 'overview' | 'take' | 'daily' | 'history' | 'results';

export const CompatibilityTestScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  initialTestId?: string;
  initialTab?: 'overview' | 'take' | 'daily' | 'history';
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, initialTestId, initialTab = 'overview', onBack, onToast }) => {
  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const myPhoto = isP1 ? couple.partner1Photo : couple.partner2Photo;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name || 'Partner' : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  const isCoupleConnected =
    couple.status === 'connected' &&
    couple.partnerIds.length === 2 &&
    Boolean(partnerId);

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyQuestion = useMemo(() => getDailyCompatibilityQuestion(todayKey), [todayKey]);

  const [screenTab, setScreenTab] = useState<ScreenTab>(
    initialTestId ? 'results' : initialTab
  );
  const [selectedResultsTestId, setSelectedResultsTestId] = useState<string | null>(
    initialTestId || null
  );

  const [sessions, setSessions] = useState<CompatibilityTestSession[]>([]);
  const [myResponses, setMyResponses] = useState<CompatibilityTestResponse[]>([]);
  const [revealedResponses, setRevealedResponses] = useState<CompatibilityTestResponse[]>([]);
  const [myDailyAnswer, setMyDailyAnswer] = useState<CompatibilityDailyAnswer | null>(null);
  const [revealedDailyAnswers, setRevealedDailyAnswers] = useState<CompatibilityDailyAnswer[]>([]);

  const [loadingTests, setLoadingTests] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startingSession, setStartingSession] = useState(false);
  const [submittingTest, setSubmittingTest] = useState(false);
  const [sharingToChat, setSharingToChat] = useState(false);

  // Questionnaire navigation & draft state
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});

  // Daily question state
  const [dailyChoiceDraft, setDailyChoiceDraft] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [dailyNoteDraft, setDailyNoteDraft] = useState('');
  const [submittingDaily, setSubmittingDaily] = useState(false);

  // Real-time Firestore Listeners
  useEffect(() => {
    if (!isCoupleConnected) {
      setLoadingTests(false);
      return;
    }

    setLoadingTests(true);
    setLoadError(null);

    const qSessions = query(
      collection(db, 'compatibilityTests'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(30)
    );
    const unsubSessions = onSnapshot(
      qSessions,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as CompatibilityTestSession);
        list.sort((a, b) => (b.attemptNumber || 0) - (a.attemptNumber || 0));
        setSessions(list);
        setLoadingTests(false);
      },
      (err) => {
        console.error('Error loading compatibility tests:', err);
        setLoadError('Unable to sync compatibility tests. Check your connection.');
        setLoadingTests(false);
      }
    );

    const qMyResp = query(
      collection(db, 'compatibilityResponses'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('authorId', '==', profile.uid),
      limit(30)
    );
    const unsubMyResp = onSnapshot(
      qMyResp,
      (snap) => {
        setMyResponses(snap.docs.map((d) => d.data() as CompatibilityTestResponse));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'compatibilityResponses')
    );

    const qRevResp = query(
      collection(db, 'compatibilityResponses'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('isRevealed', '==', true),
      limit(60)
    );
    const unsubRevResp = onSnapshot(
      qRevResp,
      (snap) => {
        setRevealedResponses(snap.docs.map((d) => d.data() as CompatibilityTestResponse));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'compatibilityResponses')
    );

    const qMyDaily = query(
      collection(db, 'dailyCompatibilityAnswers'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('dateKey', '==', todayKey),
      where('authorId', '==', profile.uid),
      limit(5)
    );
    const unsubMyDaily = onSnapshot(
      qMyDaily,
      (snap) => {
        setMyDailyAnswer(snap.empty ? null : (snap.docs[0].data() as CompatibilityDailyAnswer));
      },
      () => {}
    );

    const qRevDaily = query(
      collection(db, 'dailyCompatibilityAnswers'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      where('dateKey', '==', todayKey),
      where('isRevealed', '==', true),
      limit(5)
    );
    const unsubRevDaily = onSnapshot(
      qRevDaily,
      (snap) => {
        setRevealedDailyAnswers(
          snap.docs.map((d) => d.data() as CompatibilityDailyAnswer)
        );
      },
      () => {}
    );

    return () => {
      unsubSessions();
      unsubMyResp();
      unsubRevResp();
      unsubMyDaily();
      unsubRevDaily();
    };
  }, [couple.id, isCoupleConnected, profile.uid, todayKey]);

  // Merge own & revealed responses safely
  const responseByTestAndAuthor = useMemo(() => {
    const map = new Map<string, CompatibilityTestResponse>();
    [...myResponses, ...revealedResponses].forEach((r) => {
      map.set(`${r.testId}_${r.authorId}`, r);
    });
    return map;
  }, [myResponses, revealedResponses]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.status === 'in_progress') || null,
    [sessions]
  );

  const completedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'completed'),
    [sessions]
  );

  const latestCompletedSession = completedSessions[0] || null;

  // Build reports for completed sessions (for results & history)
  const reportsByTestId = useMemo(() => {
    const out: Record<string, ReturnType<typeof computeCompatibilityReport>> = {};
    for (const s of completedSessions) {
      const mine = responseByTestAndAuthor.get(`${s.id}_${profile.uid}`);
      const theirs = responseByTestAndAuthor.get(`${s.id}_${partnerId}`);
      if (mine && theirs && theirs.isRevealed) {
        out[s.id] = computeCompatibilityReport(
          mine.answers,
          theirs.answers,
          myName,
          partnerName
        );
      }
    }
    return out;
  }, [completedSessions, myName, partnerId, partnerName, profile.uid, responseByTestAndAuthor]);

  const activeResultsSession = useMemo(() => {
    if (selectedResultsTestId) {
      return (
        completedSessions.find((s) => s.id === selectedResultsTestId) ||
        latestCompletedSession
      );
    }
    return latestCompletedSession;
  }, [completedSessions, latestCompletedSession, selectedResultsTestId]);

  const activeResultsReport = activeResultsSession
    ? reportsByTestId[activeResultsSession.id] || null
    : null;

  // Real-time auto-unlock when the partner completes the active session from another phone
  const prevActiveIdRef = useRef<string | null>(null);
  useEffect(() => {
    const prevId = prevActiveIdRef.current;
    const currId = activeSession?.id || null;
    if (prevId && currId !== prevId && reportsByTestId[prevId]) {
      setSelectedResultsTestId(prevId);
      if (screenTab === 'take' || screenTab === 'overview') {
        setScreenTab('results');
        triggerHaptic([20, 40, 25], profile.hapticsEnabled);
        const styles = getComputedStyle(document.documentElement);
        const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
        const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
        const c3 = styles.getPropertyValue('--text-primary').trim() || '#FFF7FA';
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 }, colors: [c1, c2, c3] });
        onToast('success', 'Both partners completed the test! Results unlocked.');
      }
    }
    prevActiveIdRef.current = currId;
  }, [activeSession, onToast, profile.hapticsEnabled, reportsByTestId, screenTab]);

  // Restore saved local draft whenever activeSession changes
  const draftStorageKey = activeSession
    ? `falex_compat_draft_${couple.id}_${activeSession.id}_${profile.uid}`
    : '';

  useEffect(() => {
    if (!draftStorageKey) {
      setDraftAnswers({});
      return;
    }
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setDraftAnswers(parsed);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setDraftAnswers({});
  }, [draftStorageKey]);

  const updateDraftAnswer = (questionId: string, choiceId: 'A' | 'B' | 'C' | 'D') => {
    setDraftAnswers((prev) => {
      const next = { ...prev, [questionId]: choiceId };
      if (draftStorageKey) {
        try {
          localStorage.setItem(draftStorageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    });
    triggerHaptic(8, profile.hapticsEnabled);
  };

  // Start or Resume Test Session
  const handleStartOrResumeTest = async (_forceNewAttempt = false) => {
    if (!isCoupleConnected) {
      onToast('error', 'Connect with your partner before taking the Compatibility Test.');
      return;
    }
    if (activeSession) {
      setActiveCategoryIdx(0);
      setActiveQuestionIdx(0);
      setScreenTab('take');
      return;
    }

    setStartingSession(true);
    try {
      const nextAttempt =
        sessions.reduce((max, s) => Math.max(max, s.attemptNumber || 0), 0) + 1;
      const testId = `compat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const sessionDoc: Record<string, unknown> = {
        id: testId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        attemptNumber: nextAttempt,
        createdBy: profile.uid,
        status: 'in_progress',
        submittedBy: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'compatibilityTests', testId), sessionDoc);
      setActiveCategoryIdx(0);
      setActiveQuestionIdx(0);
      setDraftAnswers({});
      setScreenTab('take');
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', `Compatibility Test #${nextAttempt} started!`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'compatibilityTests');
      onToast('error', 'Unable to start compatibility test right now.');
    } finally {
      setStartingSession(false);
    }
  };

  const totalAnsweredCount = useMemo(
    () => COMPATIBILITY_QUESTIONS.filter((q) => Boolean(draftAnswers[q.id])).length,
    [draftAnswers]
  );

  const iSubmittedActive = Boolean(
    activeSession &&
      (activeSession.submittedBy.includes(profile.uid) ||
        responseByTestAndAuthor.has(`${activeSession.id}_${profile.uid}`))
  );
  const partnerSubmittedActive = Boolean(
    activeSession && activeSession.submittedBy.includes(partnerId)
  );

  // Submit all 80 answers securely
  const handleSubmitFullTest = async () => {
    if (!activeSession || !isCoupleConnected) return;

    const firstUnansweredIndex = COMPATIBILITY_QUESTIONS.findIndex(
      (q) => !draftAnswers[q.id]
    );
    if (firstUnansweredIndex !== -1) {
      const missingQ = COMPATIBILITY_QUESTIONS[firstUnansweredIndex];
      const catIdx = COMPATIBILITY_CATEGORIES.findIndex(
        (c) => c.id === missingQ.categoryId
      );
      const qIdx = (QUESTIONS_BY_CATEGORY[missingQ.categoryId] || []).findIndex(
        (q) => q.id === missingQ.id
      );
      if (catIdx >= 0) setActiveCategoryIdx(catIdx);
      if (qIdx >= 0) setActiveQuestionIdx(qIdx);
      onToast(
        'info',
        `Please answer all 80 questions first (${totalAnsweredCount}/80 completed).`
      );
      return;
    }

    setSubmittingTest(true);
    try {
      const myRespId = `${activeSession.id}_${profile.uid}`;
      const partnerRespId = `${activeSession.id}_${partnerId}`;
      const sessionRef = doc(db, 'compatibilityTests', activeSession.id);

      // Re-fetch session freshly so we know accurately if partner already submitted
      const freshSessionSnap = await getDoc(sessionRef);
      const freshSession = freshSessionSnap.exists()
        ? (freshSessionSnap.data() as CompatibilityTestSession)
        : activeSession;

      const partnerAlreadySubmitted = freshSession.submittedBy.includes(partnerId);

      if (!partnerAlreadySubmitted) {
        // First partner to submit: save privately with isRevealed: false
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'compatibilityResponses', myRespId), {
            id: myRespId,
            testId: activeSession.id,
            coupleId: couple.id,
            partnerIds: couple.partnerIds,
            authorId: profile.uid,
            partnerId,
            answers: draftAnswers,
            isRevealed: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.update(sessionRef, {
            submittedBy: [profile.uid],
            updatedAt: serverTimestamp(),
          });
          const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          batch.set(doc(db, 'notifications', notifId), {
            id: notifId,
            coupleId: couple.id,
            recipientId: partnerId,
            senderId: profile.uid,
            type: 'compatibility_complete',
            title: 'Compatibility Test Waiting for You',
            body: `${myName} finished Compatibility Test #${freshSession.attemptNumber}! Finish yours to unlock your score.`,
            targetRoute: `compatibility:${activeSession.id}:take`,
            targetId: activeSession.id,
            isRead: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          triggerHaptic(18, profile.hapticsEnabled);
          onToast(
            'success',
            `Your answers are safely locked! ${partnerName} has been notified to complete theirs.`
          );
          setScreenTab('overview');
        } catch {
          // Handle simultaneous race if partner committed just milliseconds before
          await commitSecondPartnerReveal(
            activeSession.id,
            freshSession.attemptNumber,
            myRespId,
            partnerRespId
          );
        }
      } else {
        await commitSecondPartnerReveal(
          activeSession.id,
          freshSession.attemptNumber,
          myRespId,
          partnerRespId
        );
      }

      if (draftStorageKey) {
        try {
          localStorage.removeItem(draftStorageKey);
        } catch {
          // Ignore storage removal errors
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'compatibilityResponses');
      onToast('error', 'Failed to save your answers. Please check your connection and retry.');
    } finally {
      setSubmittingTest(false);
    }
  };

  const commitSecondPartnerReveal = async (
    testId: string,
    attemptNumber: number,
    myRespId: string,
    partnerRespId: string
  ) => {
    const revealBatch = writeBatch(db);
    revealBatch.set(doc(db, 'compatibilityResponses', myRespId), {
      id: myRespId,
      testId,
      coupleId: couple.id,
      partnerIds: couple.partnerIds,
      authorId: profile.uid,
      partnerId,
      answers: draftAnswers,
      isRevealed: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    revealBatch.update(doc(db, 'compatibilityResponses', partnerRespId), {
      isRevealed: true,
      updatedAt: serverTimestamp(),
    });
    revealBatch.update(doc(db, 'compatibilityTests', testId), {
      submittedBy: [partnerId, profile.uid],
      status: 'completed',
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    revealBatch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      coupleId: couple.id,
      recipientId: partnerId,
      senderId: profile.uid,
      type: 'compatibility_complete',
      title: 'Compatibility Results Unlocked!',
      body: `${myName} completed Compatibility Test #${attemptNumber}. Tap to explore your results together!`,
      targetRoute: `compatibility:${testId}:results`,
      targetId: testId,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await revealBatch.commit();

    triggerHaptic([20, 40, 25], profile.hapticsEnabled);
    const styles = getComputedStyle(document.documentElement);
    const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
    const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
    const c3 = styles.getPropertyValue('--text-primary').trim() || '#FFF7FA';
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: [c1, c2, c3] });

    setSelectedResultsTestId(testId);
    setScreenTab('results');
    onToast('success', 'Both partners submitted! Your compatibility results are ready.');
  };

  // Share Results inside Couple Chat + Notification
  const handleShareResultsInChat = async () => {
    if (!activeResultsSession || !activeResultsReport) return;
    setSharingToChat(true);
    try {
      const topCats = [...activeResultsReport.categoryScores]
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((c) => `${c.shortTitle}: ${c.score}%`)
        .join(' · ');

      const summaryText =
        `💞 Our FALEX Compatibility Reflection (Attempt #${activeResultsSession.attemptNumber})\n` +
        `✨ Overall Harmony: ${activeResultsReport.overallScore}% — ${activeResultsReport.summaryHeadline}\n` +
        `💜 Top Areas: ${topCats}\n` +
        `🤝 ${activeResultsReport.sharedInterests.length} exact matches · ${activeResultsReport.differencesAndTopics.length} conversation topics to explore!`;

      const batch = writeBatch(db);
      const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      batch.set(doc(db, 'messages', msgId), {
        id: msgId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        senderId: profile.uid,
        senderName: (profile.displayName || 'Me').slice(0, 80),
        senderPhoto: (profile.photoURL || '').slice(0, 250000),
        text: summaryText.slice(0, 4000),
        mediaUrl: '',
        mediaType: 'text',
        isFavorite: false,
        status: 'sent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: partnerId,
        senderId: profile.uid,
        type: 'compatibility_shared',
        title: `${myName} shared your Compatibility Results`,
        body: `Overall Harmony: ${activeResultsReport.overallScore}% (${activeResultsReport.summaryHeadline}). Tap to view!`,
        targetRoute: `compatibility:${activeResultsSession.id}:results`,
        targetId: activeResultsSession.id,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', `Shared your results with ${partnerName} in Couple Chat!`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'messages');
      onToast('error', 'Unable to share results right now.');
    } finally {
      setSharingToChat(false);
    }
  };

  // Share Results externally (Android native share / clipboard)
  const handleShareExternal = async () => {
    if (!activeResultsSession || !activeResultsReport) return;
    const isNative = Capacitor.isNativePlatform();
    const topCat = [...activeResultsReport.categoryScores].sort((a, b) => b.score - a.score)[0];
    const shareText =
      `FALEX Compatibility Reflection (${myName.split(' ')[0]} & ${partnerName.split(' ')[0]})\n` +
      `Harmony Index: ${activeResultsReport.overallScore}% — ${activeResultsReport.summaryHeadline}\n` +
      `Top Connection: ${topCat?.title} (${topCat?.score}%)\n` +
      `${activeResultsReport.sharedInterests.length} shared matches & ${activeResultsReport.differencesAndTopics.length} fresh topics to discuss!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Our FALEX Compatibility Reflection',
          text: shareText,
          ...(isNative ? {} : { url: window.location.origin }),
        });
        return;
      } catch {
        // Fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      onToast('success', 'Compatibility summary copied to clipboard.');
    } catch {
      onToast('info', 'Summary ready — share directly with your partner in Couple Chat!');
    }
  };

  // Daily Compatibility Question submit
  const handleSubmitDailyAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCoupleConnected || !dailyChoiceDraft) return;

    setSubmittingDaily(true);
    const myDocId = `dcq_${couple.id}_${todayKey}_${profile.uid}`;
    const partnerDocId = `dcq_${couple.id}_${todayKey}_${partnerId}`;
    const cleanNote = dailyNoteDraft.trim().slice(0, 200);

    try {
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'dailyCompatibilityAnswers', myDocId), {
          id: myDocId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          dateKey: todayKey,
          questionId: dailyQuestion.id,
          authorId: profile.uid,
          partnerId,
          choiceId: dailyChoiceDraft,
          note: cleanNote,
          isRevealed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'compatibility_daily',
          title: 'Daily Compatibility Question',
          body: `${myName} answered today’s compatibility question! Reply to compare answers.`,
          targetRoute: 'compatibility:daily',
          targetId: todayKey,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        onToast('success', 'Saved! Waiting for your partner to answer today’s question.');
      } catch {
        // Partner already answered today -> submit revealed & reveal partner's
        const revealBatch = writeBatch(db);
        revealBatch.set(doc(db, 'dailyCompatibilityAnswers', myDocId), {
          id: myDocId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          dateKey: todayKey,
          questionId: dailyQuestion.id,
          authorId: profile.uid,
          partnerId,
          choiceId: dailyChoiceDraft,
          note: cleanNote,
          isRevealed: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        revealBatch.update(doc(db, 'dailyCompatibilityAnswers', partnerDocId), {
          isRevealed: true,
          updatedAt: serverTimestamp(),
        });

        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        revealBatch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'compatibility_daily',
          title: 'Daily Compatibility Answers Unlocked!',
          body: `${myName} answered today’s question — tap to compare your thoughts!`,
          targetRoute: 'compatibility:daily',
          targetId: todayKey,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await revealBatch.commit();
        onToast('success', 'Both answers revealed for today’s Daily Compatibility Question!');
      }
      triggerHaptic(14, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'dailyCompatibilityAnswers');
      onToast('error', 'Unable to save today’s answer right now.');
    } finally {
      setSubmittingDaily(false);
    }
  };

  const partnerDailyAnswer = useMemo(
    () =>
      revealedDailyAnswers.find(
        (a) => a.authorId === partnerId && a.isRevealed
      ) || null,
    [partnerId, revealedDailyAnswers]
  );

  const activeCategory = COMPATIBILITY_CATEGORIES[activeCategoryIdx] || COMPATIBILITY_CATEGORIES[0];
  const categoryQuestions = QUESTIONS_BY_CATEGORY[activeCategory.id] || [];
  const activeQuestion = categoryQuestions[activeQuestionIdx] || categoryQuestions[0];

  if (!isCoupleConnected) {
    return (
      <div className="space-y-6 pt-safe pb-12">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center space-y-3">
          <Lock className="w-10 h-10 text-theme-accent mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-theme-text">
            Partner Connection Required
          </h1>
          <p className="text-sm text-theme-muted max-w-md mx-auto">
            Connect with your partner first before taking the Compatibility Test together.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-safe pb-12">
      {/* Top Navigation & Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {latestCompletedSession && activeResultsReport && screenTab !== 'results' && (
          <button
            type="button"
            onClick={() => {
              setSelectedResultsTestId(latestCompletedSession.id);
              setScreenTab('results');
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-theme-elevated border border-theme-accent/35 text-xs font-semibold text-theme-text inline-flex items-center gap-1.5 hover:border-theme-accent whitespace-nowrap shrink-0"
          >
            <Trophy className="w-3.5 h-3.5 text-theme-accent" />
            <span className="tabular-nums">Latest: {activeResultsReport.overallScore}%</span>
          </button>
        )}
      </div>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Compatibility Test
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          8 categories · 80 private questions · Answers stay hidden until you both finish.
        </p>
      </div>

      {/* Primary Sub-Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-theme-card border border-white/10 overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'take', label: activeSession ? 'Test (80 Qs)' : 'Start Test' },
            { id: 'daily', label: 'Daily Question' },
            { id: 'history', label: `History (${completedSessions.length})` },
            ...(activeResultsSession && activeResultsReport
              ? [{ id: 'results' as const, label: 'Results' }]
              : []),
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id === 'take' && !activeSession) {
                handleStartOrResumeTest(false);
              } else {
                setScreenTab(tab.id);
              }
            }}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              screenTab === tab.id
                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error Banner */}
      {loadError && (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-500/30 p-4 flex items-center gap-3 text-sm text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Loading State */}
      {loadingTests ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-theme-accent animate-spin" />
          <p className="text-sm text-theme-muted">Syncing compatibility space with {partnerName}...</p>
        </div>
      ) : (
        <>
          {/* ============================================================== */}
          {/* VIEW 1: OVERVIEW DASHBOARD                                     */}
          {/* ============================================================== */}
          {screenTab === 'overview' && (
            <div className="space-y-6">
              {/* Hero Card */}
              <div className="rounded-3xl bg-gradient-to-br from-theme-elevated via-theme-card to-theme-bg-end border border-white/10 p-6 sm:p-8 shadow-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <CompatibilityHeroArt className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-theme-accent">
                        {activeSession
                          ? `Attempt #${activeSession.attemptNumber} In Progress`
                          : latestCompletedSession
                            ? `Last Completed · Attempt #${latestCompletedSession.attemptNumber}`
                            : '8 Categories · 80 Thoughtful Questions'}
                      </p>
                      <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-theme-text">
                        {activeSession
                          ? iSubmittedActive
                            ? `Waiting for ${partnerName} to Finish`
                            : partnerSubmittedActive
                              ? `${partnerName} Already Submitted!`
                              : 'Ready When You Both Are'
                          : 'Discover How You Click Together'}
                      </h2>
                      <p className="mt-1.5 text-xs sm:text-sm text-theme-muted leading-relaxed max-w-xl">
                        {activeSession
                          ? iSubmittedActive
                            ? 'Your 80 answers are safely encrypted & hidden until your partner finishes theirs. Results unlock automatically!'
                            : partnerSubmittedActive
                              ? `${partnerName} locked in their answers. Finish your 80 questions to reveal your full compatibility report!`
                              : `You have answered ${totalAnsweredCount} of 80 questions so far. Progress saves automatically on your device.`
                          : 'Answer independently across Love Languages, Communication, Personality, Trust, Future Goals, Lifestyle, Emotional Connection, and Fun.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Partner Status Sync Strip */}
                {activeSession && (
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        name: myName,
                        photo: myPhoto,
                        done: iSubmittedActive,
                        sub: iSubmittedActive
                          ? 'Answers locked & submitted'
                          : `${totalAnsweredCount}/80 drafted locally`,
                      },
                      {
                        name: partnerName,
                        photo: partnerPhoto,
                        done: partnerSubmittedActive,
                        sub: partnerSubmittedActive
                          ? 'Submitted · Hidden until you finish'
                          : 'Answering independently',
                      },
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
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-theme-text truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-theme-muted truncate">{p.sub}</div>
                        </div>
                        {p.done ? (
                          <CheckCircle2 className="w-5 h-5 text-theme-accent shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-theme-muted shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Primary CTAs */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {activeSession && !iSubmittedActive ? (
                    <button
                      type="button"
                      onClick={() => setScreenTab('take')}
                      className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg shadow-theme-accent/25 hover:opacity-95"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {totalAnsweredCount > 0
                          ? `Continue Test (${totalAnsweredCount}/80)`
                          : 'Start Answering (80 Qs)'}
                      </span>
                    </button>
                  ) : !activeSession ? (
                    <button
                      type="button"
                      disabled={startingSession}
                      onClick={() => handleStartOrResumeTest(false)}
                      className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg shadow-theme-accent/25 hover:opacity-95 disabled:opacity-60"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {startingSession
                          ? 'Starting...'
                          : latestCompletedSession
                            ? 'Retake Compatibility Test'
                            : 'Start Compatibility Test'}
                      </span>
                    </button>
                  ) : null}

                  {latestCompletedSession && activeResultsReport && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedResultsTestId(latestCompletedSession.id);
                        setScreenTab('results');
                      }}
                      className="min-h-[48px] px-5 rounded-2xl bg-white/8 border border-white/15 text-sm font-semibold text-theme-text inline-flex items-center gap-2 hover:bg-white/12"
                    >
                      <Trophy className="w-4 h-4 text-theme-accent" />
                      <span>View Latest Results ({activeResultsReport.overallScore}%)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Daily Compatibility Question Spotlight */}
              <div className="rounded-3xl bg-theme-card border border-theme-accent2/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-theme-accent/25 to-theme-accent2/25 border border-theme-accent2/40 flex items-center justify-center shrink-0">
                    <CalendarHeart className="w-5 h-5 text-theme-accent2" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-theme-accent2">
                      Daily Compatibility Question · {todayKey}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-theme-text mt-0.5">
                      {dailyQuestion.prompt}
                    </h3>
                    <p className="mt-1 text-xs text-theme-muted">
                      {myDailyAnswer && partnerDailyAnswer
                        ? 'Both answered today — tap to compare!'
                        : myDailyAnswer
                          ? `Your answer is saved! Waiting for ${partnerName}.`
                          : 'Answer today’s quick question independently.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScreenTab('daily')}
                  className="min-h-[44px] px-4 rounded-2xl bg-white/8 border border-white/15 text-xs sm:text-sm font-semibold text-theme-text inline-flex items-center justify-center gap-2 hover:bg-white/12 whitespace-nowrap shrink-0"
                >
                  <span>{myDailyAnswer && partnerDailyAnswer ? 'Compare Today' : 'Answer Today'}</span>
                  <ArrowRight className="w-4 h-4 text-theme-accent" />
                </button>
              </div>

              {/* 8 Categories Preview Grid */}
              <section className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-theme-muted">
                  8 Assessment Categories (10 Questions Each)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {COMPATIBILITY_CATEGORIES.map((cat, idx) => {
                    const catQs = QUESTIONS_BY_CATEGORY[cat.id] || [];
                    const catDone = catQs.filter((q) => Boolean(draftAnswers[q.id])).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          if (!activeSession) {
                            handleStartOrResumeTest(false);
                          } else if (!iSubmittedActive) {
                            setActiveCategoryIdx(idx);
                            setActiveQuestionIdx(0);
                            setScreenTab('take');
                          }
                        }}
                        className="rounded-3xl bg-theme-card border border-white/10 p-4 text-left hover:border-theme-accent/45 transition-colors space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-theme-accent/20 to-theme-accent2/20 text-theme-accent flex items-center justify-center">
                            <CompatibilityCategoryIcon categoryId={cat.id} className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-mono text-theme-muted tabular-nums">
                            {activeSession && !iSubmittedActive ? `${catDone}/10` : '10 Qs'}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-display text-sm font-semibold text-theme-text">
                            {cat.title}
                          </h3>
                          <p className="mt-1 text-xs text-theme-muted leading-relaxed line-clamp-2">
                            {cat.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: TAKE THE 80-QUESTION TEST                              */}
          {/* ============================================================== */}
          {screenTab === 'take' && !activeSession && (
            <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-theme-accent mx-auto" />
              <h2 className="font-display text-xl font-semibold text-theme-text">
                {latestCompletedSession ? 'Latest Attempt Already Completed' : 'Ready to Begin?'}
              </h2>
              <p className="text-sm text-theme-muted max-w-md mx-auto">
                {latestCompletedSession
                  ? 'Both partners finished this attempt! View your results or start a fresh retake anytime.'
                  : 'Start a fresh 80-question session to answer independently and compare results.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {latestCompletedSession && activeResultsReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedResultsTestId(latestCompletedSession.id);
                      setScreenTab('results');
                    }}
                    className="min-h-[44px] px-5 rounded-2xl bg-white/10 border border-white/15 text-sm font-semibold text-theme-text inline-flex items-center gap-2"
                  >
                    <Trophy className="w-4 h-4 text-theme-accent" />
                    <span>View Latest Results</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={startingSession}
                  onClick={() => handleStartOrResumeTest(true)}
                  className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>{startingSession ? 'Starting...' : 'Start New Test'}</span>
                </button>
              </div>
            </div>
          )}
          {screenTab === 'take' && activeSession && (
            <div className="space-y-5">
              {iSubmittedActive ? (
                <div className="rounded-3xl bg-theme-card border border-theme-accent/35 p-8 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-theme-accent/15 border border-theme-accent/30 flex items-center justify-center">
                    <Lock className="w-7 h-7 text-theme-accent" />
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-theme-text">
                    Your Answers Are Safely Locked
                  </h2>
                  <p className="text-sm text-theme-muted max-w-md mx-auto leading-relaxed">
                    You completed all 80 questions for Attempt #{activeSession.attemptNumber}. Your answers stay private until {partnerName} submits theirs—then your results unlock automatically on both phones!
                  </p>
                </div>
              ) : (
                <>
                  {/* Overall Progress Bar */}
                  <div className="rounded-2xl bg-theme-card border border-white/10 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-theme-text">
                        Attempt #{activeSession.attemptNumber} · Overall Progress
                      </span>
                      <span className="font-mono text-theme-accent tabular-nums">
                        {totalAnsweredCount} / {COMPATIBILITY_QUESTIONS.length} answered
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-theme-bg overflow-hidden">
                      <div
                        style={{
                          width: `${Math.round(
                            (totalAnsweredCount / COMPATIBILITY_QUESTIONS.length) * 100
                          )}%`,
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-theme-accent to-theme-accent2 transition-all duration-300"
                      />
                    </div>
                  </div>

                  {/* Category Switcher Tabs */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {COMPATIBILITY_CATEGORIES.map((cat, idx) => {
                      const qs = QUESTIONS_BY_CATEGORY[cat.id] || [];
                      const done = qs.filter((q) => Boolean(draftAnswers[q.id])).length;
                      const isCurrent = idx === activeCategoryIdx;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setActiveCategoryIdx(idx);
                            setActiveQuestionIdx(0);
                          }}
                          className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border transition-colors ${
                            isCurrent
                              ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white border-transparent shadow'
                              : done === qs.length
                                ? 'bg-theme-elevated border-theme-accent/40 text-theme-text'
                                : 'bg-theme-card border-white/10 text-theme-muted hover:text-theme-text'
                          }`}
                        >
                          <span>{cat.shortTitle}</span>
                          <span className="font-mono tabular-nums opacity-85">
                            {done}/{qs.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Question Card */}
                  {activeQuestion && (
                    <motion.div
                      key={activeQuestion.id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-theme-accent font-semibold">
                          <CompatibilityCategoryIcon
                            categoryId={activeCategory.id}
                            className="w-4 h-4"
                          />
                          <span>{activeCategory.title}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-theme-muted">{activeQuestion.topic}</span>
                        </div>
                        <span className="text-xs font-mono text-theme-muted tabular-nums">
                          Q{activeQuestionIdx + 1}/10
                        </span>
                      </div>

                      {/* 10-Question Quick Dots */}
                      <div className="grid grid-cols-10 gap-1.5">
                        {categoryQuestions.map((q, qIdx) => {
                          const answered = Boolean(draftAnswers[q.id]);
                          const current = qIdx === activeQuestionIdx;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => setActiveQuestionIdx(qIdx)}
                              aria-label={`Question ${qIdx + 1}`}
                              className={`h-2.5 rounded-full transition-all ${
                                current
                                  ? 'bg-theme-accent scale-y-125'
                                  : answered
                                    ? 'bg-theme-accent2/75'
                                    : 'bg-white/12 hover:bg-white/25'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-theme-text leading-snug">
                        {activeQuestion.prompt}
                      </h2>

                      <div className="space-y-2.5">
                        {activeQuestion.choices.map((choice) => {
                          const selected = draftAnswers[activeQuestion.id] === choice.id;
                          return (
                            <button
                              key={choice.id}
                              type="button"
                              onClick={() => {
                                updateDraftAnswer(activeQuestion.id, choice.id);
                              }}
                              className={`w-full min-h-[54px] p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                                selected
                                  ? 'bg-gradient-to-r from-theme-accent/25 to-theme-accent2/25 border-theme-accent text-theme-text shadow-md'
                                  : 'bg-theme-bg/75 border-white/10 text-theme-text/90 hover:border-theme-accent/40'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <span
                                  className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                    selected
                                      ? 'bg-theme-accent text-white'
                                      : 'bg-white/8 text-theme-muted'
                                  }`}
                                >
                                  {choice.id}
                                </span>
                                <span className="text-sm leading-relaxed">{choice.label}</span>
                              </div>
                              {selected && (
                                <Check className="w-4 h-4 text-theme-accent shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Question Prev / Next & Submit Row */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={activeCategoryIdx === 0 && activeQuestionIdx === 0}
                          onClick={() => {
                            if (activeQuestionIdx > 0) {
                              setActiveQuestionIdx((i) => i - 1);
                            } else if (activeCategoryIdx > 0) {
                              const prevCat = COMPATIBILITY_CATEGORIES[activeCategoryIdx - 1];
                              const prevLen = (QUESTIONS_BY_CATEGORY[prevCat.id] || []).length;
                              setActiveCategoryIdx((c) => c - 1);
                              setActiveQuestionIdx(Math.max(0, prevLen - 1));
                            }
                          }}
                          className="min-h-[44px] px-4 rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text inline-flex items-center gap-1.5 disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span>Previous</span>
                        </button>

                        <div className="flex items-center gap-2.5">
                          {!(
                            activeCategoryIdx === COMPATIBILITY_CATEGORIES.length - 1 &&
                            activeQuestionIdx === categoryQuestions.length - 1
                          ) && (
                            <button
                              type="button"
                              onClick={() => {
                                if (activeQuestionIdx + 1 < categoryQuestions.length) {
                                  setActiveQuestionIdx((i) => i + 1);
                                } else if (
                                  activeCategoryIdx + 1 <
                                  COMPATIBILITY_CATEGORIES.length
                                ) {
                                  setActiveCategoryIdx((c) => c + 1);
                                  setActiveQuestionIdx(0);
                                }
                              }}
                              className="min-h-[44px] px-5 rounded-2xl bg-theme-elevated border border-theme-accent/40 text-sm font-semibold text-theme-text inline-flex items-center gap-1.5 hover:border-theme-accent"
                            >
                              <span>
                                {activeQuestionIdx + 1 < categoryQuestions.length
                                  ? 'Next Question'
                                  : 'Next Category'}
                              </span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={submittingTest}
                            onClick={handleSubmitFullTest}
                            className={`min-h-[44px] px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 shadow-lg transition-all disabled:opacity-60 ${
                              totalAnsweredCount === COMPATIBILITY_QUESTIONS.length
                                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow-theme-accent/25 hover:opacity-95'
                                : 'bg-white/10 text-theme-text hover:bg-white/15'
                            }`}
                          >
                            {submittingTest ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-4 h-4" />
                            )}
                            <span>
                              {submittingTest
                                ? 'Submitting...'
                                : totalAnsweredCount === COMPATIBILITY_QUESTIONS.length
                                  ? 'Submit All 80 Answers'
                                  : `Finish Remaining (${
                                      COMPATIBILITY_QUESTIONS.length - totalAnsweredCount
                                    })`}
                            </span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: DAILY COMPATIBILITY QUESTION                           */}
          {/* ============================================================== */}
          {screenTab === 'daily' && (
            <div className="rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between gap-2 text-xs text-theme-muted">
                <span className="inline-flex items-center gap-1.5 text-theme-accent font-semibold">
                  <CalendarHeart className="w-4 h-4" />
                  Daily Compatibility Question · {todayKey}
                </span>
                <span>{dailyQuestion.topic}</span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold text-theme-text leading-snug">
                {dailyQuestion.prompt}
              </h2>

              {!myDailyAnswer ? (
                <form onSubmit={handleSubmitDailyAnswer} className="space-y-4">
                  <div className="space-y-2.5">
                    {dailyQuestion.choices.map((c) => {
                      const selected = dailyChoiceDraft === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setDailyChoiceDraft(c.id);
                            triggerHaptic(8, profile.hapticsEnabled);
                          }}
                          className={`w-full min-h-[52px] p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                            selected
                              ? 'bg-gradient-to-r from-theme-accent/25 to-theme-accent2/25 border-theme-accent text-theme-text'
                              : 'bg-theme-bg/75 border-white/10 text-theme-text/90 hover:border-theme-accent/40'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                selected
                                  ? 'bg-theme-accent text-white'
                                  : 'bg-white/8 text-theme-muted'
                              }`}
                            >
                              {c.id}
                            </span>
                            <span className="text-sm">{c.label}</span>
                          </div>
                          {selected && <Check className="w-4 h-4 text-theme-accent shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    maxLength={200}
                    value={dailyNoteDraft}
                    onChange={(e) => setDailyNoteDraft(e.target.value)}
                    placeholder="Optional short note for your partner (up to 200 chars)..."
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
                  />

                  <button
                    type="submit"
                    disabled={!dailyChoiceDraft || submittingDaily}
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                  >
                    {submittingDaily ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{submittingDaily ? 'Saving...' : 'Lock In Today’s Answer'}</span>
                  </button>
                </form>
              ) : !partnerDailyAnswer ? (
                <div className="rounded-2xl bg-theme-bg/75 border border-white/10 p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-theme-accent">
                    <Lock className="w-4 h-4" />
                    <span>Waiting for {partnerName} to answer today&apos;s question</span>
                  </div>
                  <p className="text-sm text-theme-text">
                    Your choice:{' '}
                    {dailyQuestion.choices.find((c) => c.id === myDailyAnswer.choiceId)?.label}
                  </p>
                  {myDailyAnswer.note && (
                    <p className="text-xs text-theme-muted italic">
                      Note: &ldquo;{myDailyAnswer.note}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const myC = dailyQuestion.choices.find(
                      (c) => c.id === myDailyAnswer.choiceId
                    );
                    const partnerC = dailyQuestion.choices.find(
                      (c) => c.id === partnerDailyAnswer.choiceId
                    );
                    const isExact = myC?.id === partnerC?.id;
                    const isSimilar = !isExact && myC?.cluster === partnerC?.cluster;
                    return (
                      <>
                        <div className="rounded-2xl bg-gradient-to-r from-theme-accent/15 to-theme-accent2/15 border border-theme-accent/35 p-4 flex items-center gap-3">
                          <Heart className="w-5 h-5 text-theme-accent fill-theme-accent shrink-0" />
                          <div className="text-sm font-semibold text-theme-text">
                            {isExact
                              ? '100% Exact Match Today!'
                              : isSimilar
                                ? 'Closely Aligned Perspectives Today!'
                                : 'Thoughtful Contrast to Explore Today!'}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-theme-bg/80 border border-theme-accent/30 p-4 space-y-1.5">
                            <p className="text-xs font-semibold text-theme-accent">{myName}</p>
                            <p className="text-sm text-theme-text">{myC?.label}</p>
                            {myDailyAnswer.note && (
                              <p className="text-xs text-theme-muted italic">
                                &ldquo;{myDailyAnswer.note}&rdquo;
                              </p>
                            )}
                          </div>
                          <div className="rounded-2xl bg-theme-bg/80 border border-theme-accent2/30 p-4 space-y-1.5">
                            <p className="text-xs font-semibold text-theme-accent2">
                              {partnerName}
                            </p>
                            <p className="text-sm text-theme-text">{partnerC?.label}</p>
                            {partnerDailyAnswer.note && (
                              <p className="text-xs text-theme-muted italic">
                                &ldquo;{partnerDailyAnswer.note}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-theme-muted leading-relaxed">
                          {dailyQuestion.conversationStarter}
                        </p>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: HISTORY                                                */}
          {/* ============================================================== */}
          {screenTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-theme-text">
                  Compatibility History
                </h2>
                {!activeSession && (
                  <button
                    type="button"
                    disabled={startingSession}
                    onClick={() => handleStartOrResumeTest(true)}
                    className="min-h-[42px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retake Test</span>
                  </button>
                )}
              </div>

              {completedSessions.length === 0 ? (
                <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center space-y-3">
                  <History className="w-9 h-9 text-theme-muted/60 mx-auto" />
                  <p className="text-sm font-semibold text-theme-text">
                    No completed tests yet
                  </p>
                  <p className="text-xs text-theme-muted max-w-sm mx-auto">
                    Once both you and {partnerName} complete all 8 categories, every past attempt will be saved here so you can celebrate growth over time.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {completedSessions.map((sess, idx) => {
                    const rep = reportsByTestId[sess.id];
                    const prevSess = completedSessions[idx + 1];
                    const prevRep = prevSess ? reportsByTestId[prevSess.id] : undefined;
                    const delta =
                      rep && prevRep ? rep.overallScore - prevRep.overallScore : null;
                    const dateText = sess.completedAt?.toDate
                      ? sess.completedAt.toDate().toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Completed';

                    return (
                      <button
                        key={sess.id}
                        type="button"
                        onClick={() => {
                          setSelectedResultsTestId(sess.id);
                          setScreenTab('results');
                        }}
                        className="w-full rounded-3xl bg-theme-card border border-white/10 hover:border-theme-accent/45 p-5 text-left flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-theme-muted">
                            <span className="text-theme-accent font-semibold">
                              Attempt #{sess.attemptNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{dateText}</span>
                            {delta !== null && delta !== 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-theme-accent2 tabular-nums">
                                  {delta > 0 ? `+${delta}%` : `${delta}%`} vs previous
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-1 font-display text-base sm:text-lg font-semibold text-theme-text truncate">
                            {rep ? rep.summaryHeadline : 'Loading results...'}
                          </h3>
                          {rep && (
                            <p className="mt-0.5 text-xs text-theme-muted truncate">
                              {rep.sharedInterests.length} exact matches ·{' '}
                              {rep.differencesAndTopics.length} conversation topics
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {rep && (
                            <span className="font-display text-2xl font-bold text-theme-accent tabular-nums">
                              {rep.overallScore}%
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-theme-muted" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 5: ANIMATED RESULTS VIEW                                  */}
          {/* ============================================================== */}
          {screenTab === 'results' && activeResultsSession && (
            activeResultsReport ? (
              <CompatibilityResultsView
                profile={profile}
                couple={couple}
                session={activeResultsSession}
                report={activeResultsReport}
                sharingToChat={sharingToChat}
                onShareInChat={handleShareResultsInChat}
                onShareExternal={handleShareExternal}
                onRetakeTest={() => handleStartOrResumeTest(true)}
              />
            ) : (
              <div className="rounded-3xl bg-theme-card border border-white/10 p-10 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-7 h-7 text-theme-accent animate-spin" />
                <p className="text-sm text-theme-muted">Preparing your compatibility report...</p>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
};
