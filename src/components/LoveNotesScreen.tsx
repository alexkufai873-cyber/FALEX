import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { ArrowLeft, Heart, MessageCircleHeart, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import type { Couple, LoveNote, UserProfile } from '../types/falex';

export const LoveNotesScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  notes: LoveNote[];
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, notes, onBack, onToast }) => {
  const [category, setCategory] = useState<LoveNote['category']>('romantic');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;

  // Mark incoming unread notes as read when opened
  useEffect(() => {
    const unreadIncoming = notes.filter((n) => n.authorId !== profile.uid && !n.isRead);
    if (unreadIncoming.length === 0) return;

    const batch = writeBatch(db);
    unreadIncoming.slice(0, 20).forEach((n) => {
      batch.update(doc(db, 'loveNotes', n.id), {
        isRead: true,
        updatedAt: serverTimestamp(),
      });
    });
    batch.commit().catch((err) => handleFirestoreError(err, OperationType.UPDATE, 'loveNotes'));
  }, [notes, profile.uid]);

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = message.trim().slice(0, 800);
    if (!cleaned) return;
    setSending(true);
    try {
      const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const batch = writeBatch(db);

      batch.set(doc(db, 'loveNotes', noteId), {
        id: noteId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        authorId: profile.uid,
        authorName: myName.slice(0, 80),
        category,
        message: cleaned,
        isFavorite: false,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: partnerId,
        senderId: profile.uid,
        type: 'love_note',
        title: `New ${category} note from ${myName}`,
        body: profile.privacyHidePreviews ? 'Open FALEX to read your private love note.' : cleaned.slice(0, 120),
        targetRoute: 'love_notes',
        targetId: noteId,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setMessage('');
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', `Love note sent to ${partnerName}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'loveNotes');
    } finally {
      setSending(false);
    }
  };

  const handleToggleFavorite = async (note: LoveNote) => {
    try {
      await updateDoc(doc(db, 'loveNotes', note.id), {
        isFavorite: !note.isFavorite,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `loveNotes/${note.id}`);
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Love Notes
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          Leave romantic notes, appreciation messages, and sweet surprises for {partnerName}.
        </p>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSendNote}
        className="rounded-3xl bg-theme-card border border-white/10 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          {(['romantic', 'appreciation', 'surprise'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium capitalize transition-colors ${
                category === cat
                  ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white'
                  : 'bg-theme-bg text-theme-muted hover:text-theme-text'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          maxLength={800}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={`Write a ${category} note for ${partnerName}...`}
          className="w-full p-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
        />

        <button
          type="submit"
          disabled={sending || !message.trim()}
          className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{sending ? 'Sending...' : 'Send Love Note'}</span>
        </button>
      </form>

      {/* Notes Feed */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center">
            <MessageCircleHeart className="w-10 h-10 text-theme-accent/65 mx-auto mb-3" />
            <p className="text-sm font-semibold text-theme-text">No love notes yet</p>
            <p className="mt-1 text-xs text-theme-muted">
              Send the first note above to surprise {partnerName}.
            </p>
          </div>
        ) : (
          notes.map((note) => {
            const mine = note.authorId === profile.uid;
            return (
              <div
                key={note.id}
                className={`rounded-3xl p-5 border ${
                  mine
                    ? 'bg-gradient-to-br from-theme-elevated to-theme-card border-theme-accent/30'
                    : 'bg-theme-card border-theme-accent2/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-theme-muted">
                    <span className="font-semibold text-theme-text">{note.authorName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="capitalize text-theme-accent">{note.category}</span>
                    {note.createdAt && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {note.createdAt.toDate().toLocaleDateString()}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(note)}
                    aria-label="Favourite note"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-white/5"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        note.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-2.5 text-sm sm:text-base text-theme-text leading-relaxed whitespace-pre-wrap">
                  {note.message}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
