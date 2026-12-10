import React, { useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Camera, Mail, Lock, User as UserIcon, RefreshCw, LogOut, ArrowRight } from 'lucide-react';
import { auth, db, resizeImageToBlob, storage } from '../lib/firebase';
import { FalxLogo } from './FalxLogo';
import { PWAInstallButton } from './PWAInstallBanner';

type AuthMode = 'login' | 'register' | 'forgot';

const AVATAR_PRESETS = [
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#211638"/><circle cx="60" cy="46" r="22" fill="#FF477E"/><path d="M24 106c6-22 22-32 36-32s30 10 36 32" fill="#FF477E" fill-opacity="0.7"/></svg>`
    ),
  'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#211638"/><circle cx="60" cy="46" r="22" fill="#8D4DE8"/><path d="M24 106c6-22 22-32 36-32s30 10 36 32" fill="#8D4DE8" fill-opacity="0.7"/></svg>`
    ),
];

export async function ensureUserProfileDoc(
  user: User,
  customName?: string,
  customPhoto?: string
): Promise<boolean> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return true;
    }

    let draftName = customName;
    let draftPhoto = customPhoto;
    try {
      const rawDraft = sessionStorage.getItem(`falex_pending_profile_${user.uid}`);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as { displayName?: string; photoURL?: string };
        draftName = draftName || parsed.displayName;
        draftPhoto = draftPhoto || parsed.photoURL;
        sessionStorage.removeItem(`falex_pending_profile_${user.uid}`);
      }
    } catch {
      // Ignore sessionStorage errors
    }

    const displayName = (draftName || user.displayName || user.email?.split('@')[0] || 'Partner').slice(0, 80);
    const photoURL = (draftPhoto || user.photoURL || AVATAR_PRESETS[0]).slice(0, 1000);
    await setDoc(userRef, {
      uid: user.uid,
      displayName,
      email: (user.email || '').slice(0, 200),
      photoURL,
      coupleId: '',
      notifGames: true,
      notifMemories: true,
      notifNotes: true,
      notifDates: true,
      themeAccent: 'pink',
      themeName: 'midnight',
      fontFamily: 'playfair',
      hapticsEnabled: true,
      privacyHidePreviews: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    console.error('Failed to ensure user profile doc:', error);
    return false;
  }
}

export const AuthScreen: React.FC<{
  pendingVerificationUser: User | null;
  onVerifiedRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ pendingVerificationUser, onVerifiedRefresh, onToast }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string>(AVATAR_PRESETS[0]);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showEmailProviderHint, setShowEmailProviderHint] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    setSelectedPreset('');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowEmailProviderHint(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        onToast('success', 'Password reset email sent. Check your inbox.');
        setMode('login');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to send reset link.';
        setErrorMsg(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register' && !displayName.trim()) {
      setErrorMsg('Please enter your display name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const chosenName = displayName.trim().slice(0, 80);
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        let photoURL = selectedPreset || AVATAR_PRESETS[0];
        if (avatarFile) {
          try {
            const blob = await resizeImageToBlob(avatarFile, 320, 0.85);
            const avatarRef = ref(storage, `users/${cred.user.uid}/avatar.jpg`);
            await uploadBytes(avatarRef, blob, { contentType: 'image/jpeg' });
            photoURL = await getDownloadURL(avatarRef);
          } catch {
            // Storage may require rules configuration; fall back gracefully to preset avatar
            onToast('info', 'Profile created with preset avatar.');
          }
        }
        try {
          sessionStorage.setItem(
            `falex_pending_profile_${cred.user.uid}`,
            JSON.stringify({ displayName: chosenName, photoURL })
          );
        } catch {
          // Ignore storage errors
        }
        await updateProfile(cred.user, {
          displayName: chosenName,
          photoURL,
        });
        try {
          await sendEmailVerification(cred.user);
          onToast('success', 'Verification link sent! Check your inbox or spam folder.');
        } catch {
          onToast('info', 'Account created. Tap Resend Verification Email if needed.');
        }
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (cred.user.emailVerified) {
          await ensureUserProfileDoc(cred.user);
          onToast('success', 'Welcome back to FALEX');
        } else {
          onToast('info', 'Please verify your email link to continue.');
        }
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setShowEmailProviderHint(true);
        setErrorMsg('Email/Password sign-in is not yet enabled in Firebase Authentication.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg('Incorrect email or password.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('An account already exists with that email. Try signing in.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (pendingVerificationUser) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end text-theme-text flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-theme-card/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex justify-center mb-5">
            <FalxLogo size="lg" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-center text-theme-text">
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm text-center text-theme-muted leading-relaxed">
            We sent a verification link to{' '}
            <span className="text-theme-text font-medium">{pendingVerificationUser.email}</span>.
            Open the link (check Spam/Junk too), then return here to generate your couple code or connect.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                try {
                  await onVerifiedRefresh();
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>I Have Verified — Continue</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                try {
                  await sendEmailVerification(pendingVerificationUser);
                  onToast('success', 'Verification email resent.');
                } catch (err: unknown) {
                  onToast('error', err instanceof Error ? err.message : 'Unable to resend email.');
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text hover:bg-white/10"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full min-h-[44px] rounded-2xl text-sm text-theme-muted hover:text-theme-text inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Use a different account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-theme-bg via-theme-bg-mid to-theme-bg-end text-theme-text flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
        <FalxLogo size="sm" />
        <PWAInstallButton />
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-3xl bg-theme-card/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            {mode === 'login'
              ? 'Welcome Back'
              : mode === 'register'
                ? 'Create Your Account'
                : 'Reset Password'}
          </h1>
          <p className="mt-1.5 text-sm text-theme-muted">
            {mode === 'login'
              ? 'Sign in to reconnect with your partner.'
              : mode === 'register'
                ? 'Set up your profile before pairing with your partner.'
                : 'Enter your email and we will send a reset link.'}
          </p>

          <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div className="space-y-3">
                <label className="block text-xs font-medium text-theme-muted">Choose Avatar</label>
                <div className="flex items-center gap-3">
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(preset);
                        setAvatarPreview('');
                        setAvatarFile(null);
                      }}
                      className={`w-14 h-14 rounded-2xl overflow-hidden border-2 transition-all ${
                        selectedPreset === preset && !avatarPreview
                          ? 'border-theme-accent scale-105 shadow-lg'
                          : 'border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={preset} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-14 h-14 rounded-2xl bg-theme-elevated border-2 flex items-center justify-center overflow-hidden transition-all ${
                      avatarPreview ? 'border-theme-accent scale-105 shadow-lg' : 'border-white/10 hover:border-theme-accent/60'
                    }`}
                    title="Upload custom photo"
                  >
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-theme-muted" />
                    )}
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-theme-muted mb-1.5" htmlFor="falex-name">
                  Display name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="falex-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-theme-bg/80 border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-theme-muted mb-1.5" htmlFor="falex-email">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="falex-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-theme-bg/80 border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-theme-muted mb-1.5" htmlFor="falex-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="falex-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-theme-bg/80 border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-theme-accent/12 border border-theme-accent/30 px-3.5 py-2.5 text-xs text-theme-text leading-relaxed">
                {errorMsg}
                {showEmailProviderHint && (
                  <p className="mt-1.5 text-theme-muted">
                    In Firebase Console → Authentication → Sign-in method, enable Email/Password.
                  </p>
                )}
              </div>
            )}

            {mode === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-theme-accent hover:underline py-1"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white shadow-lg shadow-theme-accent/20 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/10 text-center text-xs text-theme-muted">
            {mode === 'login' ? (
              <>
                New to FALEX?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('register');
                  }}
                  className="text-theme-accent font-semibold hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('login');
                  }}
                  className="text-theme-accent font-semibold hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-theme-muted/70 pb-safe">
        Private space encrypted &amp; scoped to two partners.
      </p>
    </div>
  );
};
