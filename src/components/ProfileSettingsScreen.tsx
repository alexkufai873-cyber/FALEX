import React, { useRef, useState } from 'react';
import { deleteUser, sendPasswordResetEmail, signOut, updateProfile } from 'firebase/auth';
import { deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  Camera,
  KeyRound,
  LogOut,
  Palette,
  Shield,
  Trash2,
  UserX,
  Bell,
  Save,
  Type,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, resizeImageToBlob, storage, triggerHaptic } from '../lib/firebase';
import type { Couple, FontFamily, ThemeName, UserProfile } from '../types/falex';
import { PWAInstallButton } from './PWAInstallBanner';
import { ConfirmModal } from './Toast';

const THEMES: { id: ThemeName; label: string; swatch: string }[] = [
  { id: 'midnight', label: 'Midnight Navy', swatch: 'bg-[#101022]' },
  { id: 'rose', label: 'Romantic Rose', swatch: 'bg-[#FF2E79]' },
  { id: 'violet', label: 'Velvet Violet', swatch: 'bg-[#9B5DE5]' },
  { id: 'emerald', label: 'Emerald Romance', swatch: 'bg-[#10B981]' },
  { id: 'sunset', label: 'Sunset Gold', swatch: 'bg-[#F97316]' },
];

const FONTS: { id: FontFamily; label: string; previewClass: string }[] = [
  { id: 'playfair', label: 'Playfair Display (Editorial)', previewClass: 'font-playfair' },
  { id: 'inter', label: 'Inter (Modern Sans)', previewClass: 'font-inter' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', previewClass: 'font-jakarta' },
  { id: 'lora', label: 'Lora (Classic Serif)', previewClass: 'font-lora' },
  { id: 'cinzel', label: 'Cinzel (Romantic Classic)', previewClass: 'font-cinzel' },
];

export const ProfileSettingsScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [photoURL, setPhotoURL] = useState(profile.photoURL);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dangerLoading, setDangerLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const isP1 = couple.partner1Id === profile.uid;
  const partnerName = isP1 ? couple.partner2Name || 'Partner' : couple.partner1Name;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const blob = await resizeImageToBlob(file, 360, 0.85);
      const storageRef = ref(storage, `users/${profile.uid}/avatar.jpg`);
      await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
      const url = await getDownloadURL(storageRef);
      setPhotoURL(url);
      await saveProfileUpdates(displayName, url);
    } catch {
      onToast('error', 'Failed to upload profile picture. Try another image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveProfileUpdates = async (nextName: string, nextPhoto: string) => {
    const cleanedName = nextName.trim().slice(0, 80);
    const cleanedPhoto = nextPhoto.trim().slice(0, 1000);
    if (!cleanedName) {
      onToast('error', 'Display name cannot be empty.');
      return;
    }

    setSavingProfile(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', profile.uid), {
        displayName: cleanedName,
        photoURL: cleanedPhoto,
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'couples', couple.id), {
        ...(isP1
          ? { partner1Name: cleanedName, partner1Photo: cleanedPhoto }
          : { partner2Name: cleanedName, partner2Photo: cleanedPhoto }),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: cleanedName,
          photoURL: cleanedPhoto,
        });
      }
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', 'Profile updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePref = async (
    field:
      | 'notifGames'
      | 'notifMemories'
      | 'notifNotes'
      | 'notifDates'
      | 'hapticsEnabled'
      | 'privacyHidePreviews',
    nextVal: boolean
  ) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(8, field === 'hapticsEnabled' ? nextVal : profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const handleThemeChange = async (themeName: ThemeName) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        themeName,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
      onToast('success', `Theme switched to ${themeName}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const handleFontChange = async (fontFamily: FontFamily) => {
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        fontFamily,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
      onToast('success', `Font switched successfully`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const handlePasswordReset = async () => {
    if (!profile.email) return;
    try {
      await sendPasswordResetEmail(auth, profile.email);
      onToast('success', `Password reset link sent to ${profile.email}`);
    } catch (err: unknown) {
      onToast('error', err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  const handleDisconnectPartner = async () => {
    setDangerLoading(true);
    try {
      await deleteDoc(doc(db, 'couples', couple.id));
      await updateDoc(doc(db, 'users', profile.uid), {
        coupleId: '',
        updatedAt: serverTimestamp(),
      });
      setConfirmDisconnect(false);
      onToast('info', 'Disconnected from couple space.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `couples/${couple.id}`);
    } finally {
      setDangerLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!auth.currentUser) return;
    setDangerLoading(true);
    try {
      try {
        await deleteDoc(doc(db, 'couples', couple.id));
      } catch {
        // Couple may already be deleted
      }
      await deleteDoc(doc(db, 'users', profile.uid));
      await deleteUser(auth.currentUser);
      setConfirmDelete(false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        onToast('error', 'For security, please sign out and sign back in right before deleting your account.');
      } else {
        onToast('error', err instanceof Error ? err.message : 'Failed to delete account.');
      }
    } finally {
      setDangerLoading(false);
    }
  };

  return (
    <div className="space-y-6 pt-safe pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          Customize your profile, themes, typography, and couple preferences.
        </p>
      </div>

      {/* PWA Install Card */}
      <PWAInstallButton variant="card" />

      {/* Edit Profile Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveProfileUpdates(displayName, photoURL);
        }}
        className="rounded-3xl bg-theme-card border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingPhoto}
            className="relative w-20 h-20 rounded-3xl overflow-hidden border-2 border-theme-accent/60 shrink-0 group shadow-lg"
            aria-label="Change profile picture"
          >
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Camera className="w-5 h-5 text-theme-text" />
            </div>
          </button>
          <div>
            <h2 className="font-semibold text-base text-theme-text">{profile.displayName}</h2>
            <p className="text-xs text-theme-muted">{profile.email}</p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1.5 text-xs font-medium text-theme-accent hover:underline"
            >
              {uploadingPhoto ? 'Uploading photo...' : 'Change profile picture'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />
        </div>

        <div>
          <label className="block text-xs text-theme-muted mb-1">Display name</label>
          <input
            type="text"
            maxLength={80}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text focus:outline-none focus:border-theme-accent"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center gap-2 hover:opacity-95 shadow-md"
        >
          <Save className="w-4 h-4" />
          <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </form>

      {/* Theme Settings */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-5 sm:p-6 space-y-3 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-theme-text">
          <Palette className="w-4 h-4 text-theme-accent2" />
          <span>Couple App Themes</span>
        </div>
        <p className="text-xs text-theme-muted">Choose a custom color palette for your FALEX world.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleThemeChange(t.id)}
              className={`min-h-[50px] px-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-medium transition-all ${
                (profile.themeName || 'midnight') === t.id
                  ? 'border-theme-accent bg-theme-elevated text-theme-text shadow-md ring-1 ring-theme-accent/50'
                  : 'border-white/10 bg-theme-bg/70 text-theme-muted hover:border-white/20'
              }`}
            >
              <span className={`w-4 h-4 rounded-full ${t.swatch} border border-white/20 shrink-0`} />
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Font Typography Settings */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-5 sm:p-6 space-y-3 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-theme-text">
          <Type className="w-4 h-4 text-theme-accent" />
          <span>App Typography &amp; Fonts</span>
        </div>
        <p className="text-xs text-theme-muted">Select a font style to personalize your reading experience.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleFontChange(f.id)}
              className={`min-h-[52px] px-4 rounded-2xl border flex items-center justify-between text-xs font-medium transition-all ${
                (profile.fontFamily || 'playfair') === f.id
                  ? 'border-theme-accent bg-theme-elevated text-theme-text shadow-md ring-1 ring-theme-accent/50'
                  : 'border-white/10 bg-theme-bg/70 text-theme-muted hover:border-white/20'
              }`}
            >
              <span className={`text-sm ${f.previewClass}`}>{f.label}</span>
              {(profile.fontFamily || 'playfair') === f.id && (
                <span className="w-2 h-2 rounded-full bg-theme-accent" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notification & Privacy Toggles */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-theme-text">
          <Bell className="w-4 h-4 text-theme-accent" />
          <span>Notification &amp; Experience Settings</span>
        </div>

        {[
          { key: 'notifGames' as const, label: 'Game invitations & partner joins', value: profile.notifGames },
          { key: 'notifMemories' as const, label: 'New shared memories', value: profile.notifMemories },
          { key: 'notifNotes' as const, label: 'Love notes & surprises', value: profile.notifNotes },
          { key: 'notifDates' as const, label: 'Important date reminders', value: profile.notifDates },
          { key: 'hapticsEnabled' as const, label: 'Tactile haptic feedback', value: profile.hapticsEnabled },
          { key: 'privacyHidePreviews' as const, label: 'Hide love note previews in alerts', value: profile.privacyHidePreviews },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-4 min-h-[44px] cursor-pointer"
          >
            <span className="text-sm text-theme-text/90">{item.label}</span>
            <input
              type="checkbox"
              checked={item.value}
              onChange={(e) => handleTogglePref(item.key, e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-5 h-5 shrink-0"
            />
          </label>
        ))}
      </div>

      {/* Security & Account Actions */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-5 sm:p-6 space-y-3 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-theme-text mb-1">
          <Shield className="w-4 h-4 text-theme-accent" />
          <span>Account &amp; Couple Security</span>
        </div>

        <button
          type="button"
          onClick={handlePasswordReset}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm font-medium text-theme-text flex items-center gap-3 hover:border-white/25"
        >
          <KeyRound className="w-4 h-4 text-theme-accent2" />
          <span>Send Password Reset Email</span>
        </button>

        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm font-medium text-theme-text flex items-center gap-3 hover:border-white/25"
        >
          <LogOut className="w-4 h-4 text-theme-muted" />
          <span>Log Out</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDisconnect(true)}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-theme-danger-bg/70 border border-theme-accent/30 text-sm font-medium text-theme-accent flex items-center gap-3 hover:bg-theme-danger-bg"
        >
          <UserX className="w-4 h-4" />
          <span>Disconnect from {partnerName}</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-theme-danger-bg/70 border border-theme-accent/30 text-sm font-medium text-theme-accent flex items-center gap-3 hover:bg-theme-danger-bg"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </div>

      <ConfirmModal
        open={confirmDisconnect}
        title="Disconnect Partner?"
        description={`Disconnecting removes the shared link between you and ${partnerName}. You will return to the partner pairing screen.`}
        confirmLabel="Disconnect"
        destructive
        loading={dangerLoading}
        onConfirm={handleDisconnectPartner}
        onCancel={() => setConfirmDisconnect(false)}
      />

      <ConfirmModal
        open={confirmDelete}
        title="Delete Your Account?"
        description="This permanently removes your FALEX profile and disconnects your couple space. This cannot be undone."
        confirmLabel="Delete Account"
        destructive
        loading={dangerLoading}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};
