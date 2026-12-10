import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testConnection,
  triggerHaptic,
} from './lib/firebase';
import type {
  AppNotification,
  Couple,
  CoupleCall,
  DailyChallenge,
  GameRoom,
  LoveNote,
  MainTab,
  SubView,
  UserProfile,
} from './types/falex';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { AuthScreen, ensureUserProfileDoc } from './components/AuthScreen';
import { CoupleConnectScreen } from './components/CoupleConnectScreen';
import { HomeDashboard } from './components/HomeDashboard';
import { GamesHub } from './components/GamesHub';
import { GameRoomScreen } from './components/GameRoomScreen';
import { LoveQuestionsScreen } from './components/LoveQuestionsScreen';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { ChatScreen } from './components/ChatScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { LoveNotesScreen } from './components/LoveNotesScreen';
import { OurJourneyScreen } from './components/OurJourneyScreen';
import { MemoriesScreen } from './components/MemoriesScreen';
import { BucketListScreen } from './components/BucketListScreen';
import { NotificationsScreen } from './components/NotificationsScreen';
import { CompatibilityTestScreen } from './components/CompatibilityTestScreen';
import { ProfileSettingsScreen } from './components/ProfileSettingsScreen';
import { BottomNav } from './components/BottomNav';
import { FalxLogo } from './components/FalxLogo';
import { IncomingCallModal } from './components/IncomingCallModal';
import { CallModal } from './components/CallModal';

function FalexAppInner() {
  const [showSplash, setShowSplash] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(() => {
    try {
      return localStorage.getItem('falex_onboarded') === 'true';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);

  const [activeRooms, setActiveRooms] = useState<GameRoom[]>([]);
  const [loveNotes, setLoveNotes] = useState<LoveNote[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [todayChallenge, setTodayChallenge] = useState<DailyChallenge | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subView, setSubView] = useState<SubView>({ type: 'none' });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [incomingCall, setIncomingCall] = useState<CoupleCall | null>(null);
  const [currentActiveCall, setCurrentActiveCall] = useState<CoupleCall | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [coupleRetryTick, setCoupleRetryTick] = useState(0);
  const [, setAuthRevision] = useState(0);

  // Boot connection check
  useEffect(() => {
    if (isFirebaseConfigured) {
      testConnection();
    }
  }, []);

  const isUserVerified = Boolean(
    user && (user.emailVerified || user.providerData?.some((p) => p.providerId === 'google.com'))
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setProfileLoadFailed(false);
      if (nextUser) {
        const verified = Boolean(
          nextUser.emailVerified ||
            nextUser.providerData?.some((p) => p.providerId === 'google.com')
        );
        if (verified) {
          const ok = await ensureUserProfileDoc(nextUser);
          if (!ok) setProfileLoadFailed(true);
        }
      } else {
        setProfile(null);
        setCouple(null);
        setActiveRooms([]);
        setLoveNotes([]);
        setNotifications([]);
        setTodayChallenge(null);
      }
    });
    return unsub;
  }, []);

  const refreshVerificationStatus = useCallback(async (silent = false) => {
    const current = auth.currentUser;
    if (!current) return;
    try {
      await current.reload();
      await current.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed?.emailVerified) {
        setUser(refreshed);
        setAuthRevision((r) => r + 1);
        const ok = await ensureUserProfileDoc(refreshed);
        if (!ok) setProfileLoadFailed(true);
        pushToast('success', 'Email verified! You can now pair with your partner.');
      } else if (!silent) {
        pushToast('info', 'Email not verified yet — open the link in your inbox (or spam) first.');
      }
    } catch {
      if (!silent) {
        pushToast('error', 'Unable to check verification status. Check your internet connection.');
      }
    }
  }, [pushToast]);

  // Automatically check verification when returning from the email app
  useEffect(() => {
    if (!authReady || !user || isUserVerified) return;
    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        refreshVerificationStatus(true);
      }
    };
    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleResume);
    return () => {
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, [authReady, user, isUserVerified, refreshVerificationStatus]);

  const uid = user?.uid;

  // Sync Theme and Font globally across <html>, localStorage, meta theme-color, and Capacitor StatusBar
  const activeThemeName = profile?.themeName || (() => {
    try {
      return (localStorage.getItem('falex_theme') as UserProfile['themeName']) || 'midnight';
    } catch {
      return 'midnight';
    }
  })();

  const activeFontFamily = profile?.fontFamily || (() => {
    try {
      return (localStorage.getItem('falex_font') as UserProfile['fontFamily']) || 'playfair';
    } catch {
      return 'playfair';
    }
  })();

  useEffect(() => {
    const THEME_CLASSES = ['theme-midnight', 'theme-rose', 'theme-violet', 'theme-emerald', 'theme-sunset'];
    const FONT_CLASSES = [
      'font-playfair',
      'font-inter',
      'font-jakarta',
      'font-lora',
      'font-cinzel',
      'font-misans',
      'font-honey_baby',
      'font-modern_loves',
      'font-pink_rose',
      'font-jasmine',
      'font-can_you_feel_it',
      'font-bianca',
      'font-xdtct110',
      'font-rabbit_cute',
      'font-super_rainbow',
      'font-rainbow_mt',
      'font-rain_smile',
      'font-rain_dancer',
      'font-rosemary_bold',
      'font-rosemary',
      'font-comic_rosemary',
      'font-cool_jazzz',
      'font-cool_jazz_bold',
      'font-madness',
      'font-a_nice_day',
      'font-always_with_you',
      'font-beautiful_melody',
      'font-fesal_mehr_rosmary',
    ];
    const THEME_BG_HEX: Record<string, string> = {
      midnight: '#101022',
      rose: '#1A0B14',
      violet: '#120D22',
      emerald: '#091713',
      sunset: '#1A100B',
    };

    const html = document.documentElement;
    html.classList.remove(...THEME_CLASSES, ...FONT_CLASSES);
    html.classList.add(`theme-${activeThemeName}`, `font-${activeFontFamily}`);

    try {
      localStorage.setItem('falex_theme', activeThemeName);
      localStorage.setItem('falex_font', activeFontFamily);
    } catch {
      // Ignore storage errors
    }

    const bgHex = THEME_BG_HEX[activeThemeName] || '#101022';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', bgHex);
    }
    if (Capacitor.isNativePlatform()) {
      StatusBar.setBackgroundColor({ color: bgHex }).catch(() => {});
    }
  }, [activeThemeName, activeFontFamily]);

  // User Profile listener (only once verified)
  useEffect(() => {
    if (!authReady || !uid || !isUserVerified) return;
    const unsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfileLoadFailed(false);
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        console.error('User profile snapshot error:', err);
        setProfileLoadFailed(true);
      }
    );
    return unsub;
  }, [authReady, uid, isUserVerified]);

  // Couple listener with automatic retry and orphaned-couple recovery
  const coupleId = profile?.coupleId || '';
  useEffect(() => {
    if (!authReady || !uid || !isUserVerified) {
      setCouple(null);
      return;
    }

    let cancelled = false;
    let retryTimer: number | null = null;

    if (!coupleId) {
      // Recover existing connected or waiting couple if users/{uid}.coupleId is out of sync
      getDocs(
        query(
          collection(db, 'couples'),
          where('partnerIds', 'array-contains', uid),
          limit(5)
        )
      )
        .then((snap) => {
          if (cancelled) return;
          const docs = snap.docs.map((d) => d.data() as Couple);
          const recovered =
            docs.find((c) => c.status === 'connected') ||
            docs.find((c) => c.status === 'waiting') ||
            null;

          if (recovered) {
            setCouple(recovered);
            setProfile((prev) => (prev ? { ...prev, coupleId: recovered.id } : prev));
            updateDoc(doc(db, 'users', uid), {
              coupleId: recovered.id,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          } else {
            setCouple(null);
          }
        })
        .catch(() => {
          if (!cancelled) {
            retryTimer = window.setTimeout(() => {
              setCoupleRetryTick((t) => t + 1);
            }, 1500);
          }
        });

      return () => {
        cancelled = true;
        if (retryTimer !== null) window.clearTimeout(retryTimer);
      };
    }

    const unsub = onSnapshot(
      doc(db, 'couples', coupleId),
      (snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setCouple(snap.data() as Couple);
        } else if (!snap.metadata.fromCache) {
          setCouple(null);
          setProfile((prev) => (prev ? { ...prev, coupleId: '' } : prev));
          updateDoc(doc(db, 'users', uid), {
            coupleId: '',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      },
      (err) => {
        if (cancelled) return;
        const msg = err.message || '';
        if (
          msg.includes('Missing or insufficient permissions') ||
          msg.includes('permission-denied') ||
          msg.includes('unavailable')
        ) {
          // Transient propagation/token race — keep current couple state and re-subscribe shortly
          retryTimer = window.setTimeout(() => {
            setCoupleRetryTick((t) => t + 1);
          }, 1200);
        } else {
          handleFirestoreError(err, OperationType.GET, `couples/${coupleId}`);
        }
      }
    );

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      unsub();
    };
  }, [authReady, uid, isUserVerified, coupleId, coupleRetryTick]);

  // Shared Couple Real-time Listeners (only when connected)
  const isConnected = couple?.status === 'connected';
  useEffect(() => {
    if (!authReady || !uid || !coupleId || !isConnected) {
      return;
    }

    const qRooms = query(
      collection(db, 'gameRooms'),
      where('coupleId', '==', coupleId),
      where('partnerIds', 'array-contains', uid),
      limit(25)
    );
    const unsubRooms = onSnapshot(
      qRooms,
      (snap) => setActiveRooms(snap.docs.map((d) => d.data() as GameRoom)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'gameRooms')
    );

    const qNotes = query(
      collection(db, 'loveNotes'),
      where('coupleId', '==', coupleId),
      where('partnerIds', 'array-contains', uid),
      limit(50)
    );
    const unsubNotes = onSnapshot(
      qNotes,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as LoveNote);
        items.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setLoveNotes(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loveNotes')
    );

    const qNotifs = query(
      collection(db, 'notifications'),
      where('coupleId', '==', coupleId),
      where('recipientId', '==', uid),
      limit(40)
    );
    const unsubNotifs = onSnapshot(
      qNotifs,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as AppNotification);
        items.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setNotifications(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const todayKey = new Date().toISOString().slice(0, 10);
    const challengeDocId = `dc_${coupleId}_${todayKey}`;
    const unsubChallenge = onSnapshot(
      doc(db, 'dailyChallenges', challengeDocId),
      (snap) => {
        setTodayChallenge(snap.exists() ? (snap.data() as DailyChallenge) : null);
      },
      () => setTodayChallenge(null)
    );

    const qCalls = query(
      collection(db, 'calls'),
      where('coupleId', '==', coupleId),
      where('partnerIds', 'array-contains', uid),
      where('status', '==', 'ringing'),
      limit(10)
    );
    const unsubCalls = onSnapshot(
      qCalls,
      (snap) => {
        const now = Date.now();
        const ringingForMe = snap.docs
          .map((d) => d.data() as CoupleCall)
          .filter((d) => {
            if (d.receiverId !== uid) return false;
            const createdMs = d.createdAt?.toMillis?.() ?? now;
            return now - createdMs < 120000;
          })
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

        if (ringingForMe.length > 0) {
          setIncomingCall(ringingForMe[0]);
        } else {
          setIncomingCall(null);
        }
      },
      () => {}
    );

    return () => {
      unsubRooms();
      unsubNotes();
      unsubNotifs();
      unsubChallenge();
      unsubCalls();
    };
  }, [authReady, uid, coupleId, isConnected]);

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-dvh bg-theme-bg text-theme-text flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-theme-card border border-white/10 p-6 sm:p-8 text-center space-y-4">
          <div className="flex justify-center">
            <FalxLogo size="lg" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Firebase Setup Required</h1>
          <p className="text-sm text-theme-muted leading-relaxed">
            FALEX requires Firebase Authentication and Cloud Firestore credentials in{' '}
            <code className="font-mono text-theme-accent">firebase-applet-config.json</code> to enable real-time couple spaces.
          </p>
        </div>
      </div>
    );
  }

  // 1. Always show animated FALEX splash screen first
  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />;
  }

  // 2. Onboarding screens (before auth if user hasn't seen them yet)
  if (!hasSeenOnboarding && !user) {
    return (
      <OnboardingScreen
        onComplete={() => {
          try {
            localStorage.setItem('falex_onboarded', 'true');
          } catch {
            // Ignore storage errors
          }
          setHasSeenOnboarding(true);
        }}
      />
    );
  }

  // 3. Wait for Auth initialization
  if (!authReady) {
    return (
      <div className="min-h-dvh bg-theme-bg flex items-center justify-center">
        <FalxLogo size="lg" animated />
      </div>
    );
  }

  // 4. Authentication & Email Verification Gate
  if (!user || !isUserVerified) {
    return (
      <>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
        <OfflineIndicator />
        <AuthScreen
          pendingVerificationUser={user && !isUserVerified ? user : null}
          onVerifiedRefresh={() => refreshVerificationStatus(false)}
          onToast={pushToast}
        />
      </>
    );
  }

  // 5. Loading User Profile (with network retry if offline)
  if (!profile) {
    return (
      <div className="min-h-dvh bg-theme-bg text-theme-text flex flex-col items-center justify-center p-6 text-center gap-4">
        <FalxLogo size="lg" animated={!profileLoadFailed} />
        {profileLoadFailed && (
          <div className="space-y-3 max-w-xs">
            <p className="text-sm text-theme-muted">
              Could not load your profile. Check your internet connection and try again.
            </p>
            <button
              type="button"
              onClick={async () => {
                setProfileLoadFailed(false);
                if (auth.currentUser) {
                  const ok = await ensureUserProfileDoc(auth.currentUser);
                  if (!ok) setProfileLoadFailed(true);
                }
              }}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  // 6. Couple Connection / Waiting Room Gate
  if (!couple || couple.status !== 'connected') {
    return (
      <>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
        <OfflineIndicator />
        <CoupleConnectScreen
          profile={profile}
          couple={couple}
          onCoupleReady={(readyCouple) => {
            setCouple(readyCouple);
            setProfile((prev) => (prev ? { ...prev, coupleId: readyCouple.id } : prev));
          }}
          onCoupleCleared={() => {
            setCouple(null);
            setProfile((prev) => (prev ? { ...prev, coupleId: '' } : prev));
          }}
          onToast={pushToast}
        />
      </>
    );
  }

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;
  const unreadNotes = loveNotes.filter((n) => n.authorId !== profile.uid && !n.isRead).length;

  const renderMainContent = () => {
    if (subView.type === 'game_lobby' && subView.roomId) {
      return (
        <GameRoomScreen
          roomId={subView.roomId}
          gameType={subView.gameType}
          profile={profile}
          couple={couple}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'love_questions') {
      return (
        <LoveQuestionsScreen
          profile={profile}
          couple={couple}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'love_notes') {
      return (
        <LoveNotesScreen
          profile={profile}
          couple={couple}
          notes={loveNotes}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'daily_challenge') {
      return (
        <DailyChallengeScreen
          profile={profile}
          couple={couple}
          todayChallenge={todayChallenge}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'our_journey') {
      return (
        <OurJourneyScreen
          profile={profile}
          couple={couple}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'memories') {
      return (
        <MemoriesScreen
          profile={profile}
          couple={couple}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'bucket_list') {
      return (
        <BucketListScreen
          profile={profile}
          couple={couple}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    if (subView.type === 'notifications') {
      return (
        <NotificationsScreen
          notifications={notifications}
          onBack={() => setSubView({ type: 'none' })}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onOpenSubView={(view) => setSubView(view)}
        />
      );
    }

    if (subView.type === 'compatibility_test') {
      return (
        <CompatibilityTestScreen
          profile={profile}
          couple={couple}
          initialTestId={subView.initialTestId}
          initialTab={subView.initialTab}
          onBack={() => setSubView({ type: 'none' })}
          onToast={pushToast}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomeDashboard
            profile={profile}
            couple={couple}
            unreadNotifications={unreadNotifications}
            unreadNotes={unreadNotes}
            todayChallenge={todayChallenge}
            onSelectTab={(tab) => {
              setSubView({ type: 'none' });
              setActiveTab(tab);
            }}
            onOpenSubView={(view) => setSubView(view)}
            onToast={pushToast}
          />
        );
      case 'chat':
        return <ChatScreen profile={profile} couple={couple} onToast={pushToast} />;
      case 'games':
        return (
          <GamesHub
            profile={profile}
            couple={couple}
            activeRooms={activeRooms}
            onOpenSubView={(view) => setSubView(view)}
            onToast={pushToast}
          />
        );
      case 'calendar':
        return <CalendarScreen profile={profile} couple={couple} onToast={pushToast} />;
      case 'profile':
        return <ProfileSettingsScreen profile={profile} couple={couple} onToast={pushToast} />;
    }
  };

  return (
    <div className={`min-h-dvh theme-${activeThemeName} font-${activeFontFamily} bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end text-theme-text pb-24`}>
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
      <OfflineIndicator />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {renderMainContent()}
      </main>

      {/* Incoming Call Dialog (Pops up anywhere across the app) */}
      {incomingCall && (
        <IncomingCallModal
          key={incomingCall.id}
          call={incomingCall}
          profile={profile}
          onAccept={() => {
            const call = incomingCall;
            setIncomingCall(null);
            setCurrentActiveCall(call);
          }}
          onDecline={() => setIncomingCall(null)}
        />
      )}

      {/* Active Audio Call Interface */}
      {currentActiveCall && (
        <CallModal
          key={currentActiveCall.id}
          call={currentActiveCall}
          profile={profile}
          couple={couple}
          onClose={() => setCurrentActiveCall(null)}
          onToast={pushToast}
        />
      )}

      {subView.type === 'none' && (
        <BottomNav
          activeTab={activeTab}
          onSelect={(tab) => {
            triggerHaptic(8, profile.hapticsEnabled);
            setSubView({ type: 'none' });
            setActiveTab(tab);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FalexAppInner />
    </ErrorBoundary>
  );
}
