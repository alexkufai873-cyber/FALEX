import React, { useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Camera, Mail, Lock, User as UserIcon, RefreshCw, LogOut, ArrowRight } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, resizeImageToBlob, storage } from '../lib/firebase';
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

export async function ensureUserProfileDoc(user: User, customName?: string, customPhoto?: string) {
  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return;
    }
    const displayName = (customName || user.displayName || user.email?.split('@')[0] || 'Partner').slice(0, 80);
    const photoURL = (customPhoto || user.photoURL || AVATAR_PRESETS[0]).slice(0, 1000);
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
      hapticsEnabled: true,
      privacyHidePreviews: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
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
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setShowEmailProviderHint(false);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await ensureUserProfileDoc(result.user);
      onToast('success', 'Welcome to FALEX');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const message = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Google sign-in popup was blocked by your browser. Please use Email & Password sign-in below.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg('This domain is not authorized for Google sign-in in Firebase Console. Please use Email & Password sign-in below.');
      } else {
        setErrorMsg(message);
      }
    } finally {
      setLoading(false);
    }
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
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        let photoURL = AVATAR_PRESETS[0];
        if (avatarFile) {
          try {
            const blob = await resizeImageToBlob(avatarFile, 320, 0.85);
            const avatarRef = ref(storage, `users/${cred.user.uid}/avatar.jpg`);
            await uploadBytes(avatarRef, blob, { contentType: 'image/jpeg' });
            photoURL = await getDownloadURL(avatarRef);
          } catch {
            // Storage may require rules configuration; fall back gracefully to preset avatar
            onToast('info', 'Profile created. You can update your avatar later in Profile Settings.');
          }
        }
        await updateProfile(cred.user, {
          displayName: displayName.trim().slice(0, 80),
          photoURL,
        });
        await sendEmailVerification(cred.user);
        onToast('success', 'Verification link sent to your email.');
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (cred.user.emailVerified) {
          await ensureUserProfileDoc(cred.user);
          onToast('success', 'Welcome back to FALEX');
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
      <div className="min-h-dvh bg-gradient-to-b from-[#101022] via-[#17122D] to-[#211638] text-[#FFF7FA] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-[#191430]/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex justify-center mb-5">
            <FalxLogo size="lg" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-center text-[#FFF7FA]">
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm text-center text-[#AAA6B7] leading-relaxed">
            We sent a verification link to{' '}
            <span className="text-[#FFF7FA] font-medium">{pendingVerificationUser.email}</span>.
            Open the link to unlock your private couple space.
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
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] inline-flex items-center justify-center gap-2 hover:opacity-95"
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
              className="w-full min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-[#FFF7FA] hover:bg-white/10"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full min-h-[44px] rounded-2xl text-sm text-[#AAA6B7] hover:text-[#FFF7FA] inline-flex items-center justify-center gap-2"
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
    <div className="min-h-dvh bg-gradient-to-b from-[#101022] via-[#16112B] to-[#211638] text-[#FFF7FA] flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-safe">
        <FalxLogo size="sm" />
        <PWAInstallButton />
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-3xl bg-[#191430]/90 border border-white/10 p-6 sm:p-8 shadow-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
            {mode === 'login'
              ? 'Welcome Back'
              : mode === 'register'
                ? 'Create Your Account'
                : 'Reset Password'}
          </h1>
          <p className="mt-1.5 text-sm text-[#AAA6B7]">
            {mode === 'login'
              ? 'Sign in to reconnect with your partner.'
              : mode === 'register'
                ? 'Set up your profile before pairing with your partner.'
                : 'Enter your email and we will send a reset link.'}
          </p>

          {/* Google Sign-In Primary Option */}
          {mode !== 'forgot' && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="mt-5 w-full min-h-[48px] px-4 rounded-2xl bg-[#FFF7FA] text-[#101022] text-sm font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-white transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.25 0-6.01-2.19-6.99-5.14H1.01v3.14C3.05 21.22 7.24 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.01 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.89 0 10.42s.37 2.97 1.01 4.25l4-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.78 1.01 6.83l4 3.14C5.99 7.02 8.75 4.75 12 4.75z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-[#AAA6B7]">
                <span className="h-px flex-1 bg-white/10" />
                <span>or with email</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>
            </>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="flex items-center gap-4 pb-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-16 h-16 rounded-2xl bg-[#211638] border border-white/15 flex items-center justify-center overflow-hidden shrink-0 hover:border-[#FF477E]/60 transition-colors"
                  aria-label="Upload profile picture"
                >
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-5 h-5 text-[#AAA6B7]" />
                  )}
                </button>
                <div className="text-xs text-[#AAA6B7]">
                  <p className="font-medium text-[#FFF7FA]">Profile photo</p>
                  <p className="mt-0.5">Optional — tap to pick a photo from your device.</p>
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
                <label className="block text-xs font-medium text-[#AAA6B7] mb-1.5" htmlFor="falex-name">
                  Display name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#AAA6B7] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="falex-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[#101022]/80 border border-white/10 text-sm text-[#FFF7FA] placeholder:text-[#AAA6B7]/50 focus:outline-none focus:border-[#FF477E]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#AAA6B7] mb-1.5" htmlFor="falex-email">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#AAA6B7] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="falex-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[#101022]/80 border border-white/10 text-sm text-[#FFF7FA] placeholder:text-[#AAA6B7]/50 focus:outline-none focus:border-[#FF477E]"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-[#AAA6B7] mb-1.5" htmlFor="falex-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#AAA6B7] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="falex-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-[#101022]/80 border border-white/10 text-sm text-[#FFF7FA] placeholder:text-[#AAA6B7]/50 focus:outline-none focus:border-[#FF477E]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-[#FF477E]/12 border border-[#FF477E]/30 px-3.5 py-2.5 text-xs text-[#FFF7FA] leading-relaxed">
                {errorMsg}
                {showEmailProviderHint && (
                  <p className="mt-1.5 text-[#AAA6B7]">
                    In Firebase Console → Authentication → Sign-in method, enable Email/Password, or use Continue with Google above.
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
                  className="text-xs font-medium text-[#FF477E] hover:underline py-1"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] shadow-lg shadow-[#FF477E]/20 inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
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

          <div className="mt-5 pt-4 border-t border-white/10 text-center text-xs text-[#AAA6B7]">
            {mode === 'login' ? (
              <>
                New to FALEX?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMode('register');
                  }}
                  className="text-[#FF477E] font-semibold hover:underline"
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
                  className="text-[#FF477E] font-semibold hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#AAA6B7]/70 pb-safe">
        Private space encrypted &amp; scoped to two partners.
      </p>
    </div>
  );
};
