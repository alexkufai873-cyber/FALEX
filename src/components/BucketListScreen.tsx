import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Compass,
  Dices,
  Heart,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import type {
  BucketListCategory,
  BucketListItem,
  Couple,
  UserProfile,
} from '../types/falex';
import { ConfirmModal } from './Toast';

interface CuratedDateIdea {
  title: string;
  category: BucketListCategory;
  notes: string;
}

const DATE_NIGHT_IDEAS: CuratedDateIdea[] = [
  {
    title: 'Sunset Picnic with Handwritten Notes',
    category: 'date_night',
    notes: 'Pack favorite snacks, watch golden hour together, and swap short notes.',
  },
  {
    title: 'Cook a 3-Course Dinner Together',
    category: 'cozy',
    notes: 'Pick a cuisine neither of you has cooked before and play your favorite playlist.',
  },
  {
    title: 'Stargazing & Hot Chocolate Night',
    category: 'cozy',
    notes: 'Bring blankets outside or by a window, look up at the stars, and talk without phones.',
  },
  {
    title: 'Sunrise Walk & Breakfast Date',
    category: 'adventure',
    notes: 'Wake up early for a peaceful morning walk followed by coffee and pastries.',
  },
  {
    title: 'Weekend Mystery Day Trip',
    category: 'travel',
    notes: 'Pick a nearby town or scenic spot you have never explored together.',
  },
  {
    title: 'Recreate Your Very First Date',
    category: 'milestone',
    notes: 'Revisit the same place, meal, or activity from the beginning of your story.',
  },
  {
    title: 'At-Home Paint & Sip Night',
    category: 'cozy',
    notes: 'Paint portraits of each other and reveal them at the same time.',
  },
  {
    title: 'Street Food & Dessert Crawl',
    category: 'date_night',
    notes: 'Visit 3 different spots in one evening and share one bite of everything.',
  },
  {
    title: 'No-Phones Candlelight Dinner',
    category: 'date_night',
    notes: 'Light candles at home, dress up a little, and enjoy uninterrupted conversation.',
  },
  {
    title: 'Build a Photo Scrapbook Evening',
    category: 'milestone',
    notes: 'Choose favorite photos together and caption the moments behind each one.',
  },
  {
    title: 'Movie Marathon Fort Night',
    category: 'cozy',
    notes: 'Build a cozy blanket lounge, make popcorn, and watch each other’s comfort movies.',
  },
  {
    title: 'Botanical Garden or Park Adventure',
    category: 'adventure',
    notes: 'Walk slow trails, take candid photos, and find a shady bench to relax.',
  },
  {
    title: 'Bookstore Surprise Gift Challenge',
    category: 'date_night',
    notes: 'Pick a book or small keepsake that reminds you of your partner with a note inside.',
  },
  {
    title: 'Beach or Lakeside Weekend Escape',
    category: 'travel',
    notes: 'Two days near the water with slow mornings and zero alarms.',
  },
  {
    title: 'Learn a Dance Together at Home',
    category: 'adventure',
    notes: 'Follow a beginner salsa or slow-dance tutorial in your living room.',
  },
  {
    title: 'Write Future Anniversary Letters',
    category: 'milestone',
    notes: 'Seal letters to open on your next anniversary together.',
  },
];

const CATEGORY_LABELS: Record<BucketListCategory, string> = {
  date_night: 'Date Night',
  cozy: 'Cozy Time',
  adventure: 'Adventure',
  travel: 'Travel',
  milestone: 'Milestone',
};

export const BucketListScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onBack, onToast }) => {
  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;

  const [items, setItems] = useState<BucketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'todo' | 'done' | 'favorites'>('all');

  // Spinner state
  const [spunIdea, setSpunIdea] = useState<CuratedDateIdea>(() => DATE_NIGHT_IDEAS[0]);
  const [spinning, setSpinning] = useState(false);

  // Add item state
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BucketListCategory>('date_night');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    const qItems = query(
      collection(db, 'bucketListItems'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(100)
    );
    const unsub = onSnapshot(
      qItems,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as BucketListItem);
        list.sort((a, b) => {
          if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
          return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
        });
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'bucketListItems');
      }
    );
    return unsub;
  }, [couple.id, profile.uid]);

  const filteredItems = useMemo(() => {
    if (filter === 'todo') return items.filter((i) => !i.isCompleted);
    if (filter === 'done') return items.filter((i) => i.isCompleted);
    if (filter === 'favorites') return items.filter((i) => i.isFavorite);
    return items;
  }, [filter, items]);

  const completedCount = useMemo(
    () => items.filter((i) => i.isCompleted).length,
    [items]
  );

  const handleSpinIdea = () => {
    setSpinning(true);
    triggerHaptic(12, profile.hapticsEnabled);
    let ticks = 0;
    const timer = window.setInterval(() => {
      const next = DATE_NIGHT_IDEAS[Math.floor(Math.random() * DATE_NIGHT_IDEAS.length)];
      setSpunIdea(next);
      ticks += 1;
      if (ticks >= 7) {
        window.clearInterval(timer);
        setSpinning(false);
        triggerHaptic(18, profile.hapticsEnabled);
      }
    }, 65);
  };

  const addBucketItem = async (
    nextTitle: string,
    nextCategory: BucketListCategory,
    nextNotes: string,
    notifyPartner: boolean
  ) => {
    const cleanedTitle = nextTitle.trim().slice(0, 120);
    if (!cleanedTitle) return;
    setSaving(true);
    try {
      const itemId = `bli_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'bucketListItems', itemId), {
        id: itemId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        authorId: profile.uid,
        title: cleanedTitle,
        category: nextCategory,
        notes: nextNotes.trim().slice(0, 400),
        isCompleted: false,
        completedBy: '',
        completedDate: '',
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (notifyPartner && partnerId) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'bucket_list',
          title: 'New Date Idea Added!',
          body: `${myName} added "${cleanedTitle}" to your shared bucket list.`,
          targetRoute: 'bucket_list',
          targetId: itemId,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      triggerHaptic(14, profile.hapticsEnabled);
      onToast(
        'success',
        notifyPartner
          ? `Added & sent date invite to ${partnerName.split(' ')[0]}!`
          : 'Added to your shared bucket list!'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'bucketListItems');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await addBucketItem(title, category, notes, true);
    setTitle('');
    setNotes('');
    setShowComposer(false);
  };

  const handleToggleCompleted = async (item: BucketListItem) => {
    const nextDone = !item.isCompleted;
    const today = new Date().toISOString().slice(0, 10);
    try {
      await updateDoc(doc(db, 'bucketListItems', item.id), {
        isCompleted: nextDone,
        completedBy: nextDone ? profile.uid : '',
        completedDate: nextDone ? today : '',
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(nextDone ? [18, 30, 18] : 8, profile.hapticsEnabled);
      if (nextDone) {
        const styles = getComputedStyle(document.documentElement);
        const c1 = styles.getPropertyValue('--accent-primary').trim() || '#FF477E';
        const c2 = styles.getPropertyValue('--accent-secondary').trim() || '#8D4DE8';
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 }, colors: [c1, c2] });
        onToast('success', 'Bucket list milestone completed together!');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bucketListItems/${item.id}`);
    }
  };

  const handleToggleFavorite = async (item: BucketListItem) => {
    try {
      await updateDoc(doc(db, 'bucketListItems', item.id), {
        isFavorite: !item.isFavorite,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(8, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bucketListItems/${item.id}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'bucketListItems', deleteId));
      setDeleteId(null);
      onToast('info', 'Bucket list item removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bucketListItems/${deleteId}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pt-safe pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-theme-muted hover:text-theme-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="min-h-[42px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-lg shadow-theme-accent/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Dream</span>
        </button>
      </div>

      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            Bucket List &amp; Date Ideas
          </h1>
          <p className="mt-1 text-sm text-theme-muted">
            Spin for fresh date inspiration or collect places, adventures, and milestones to check off together.
          </p>
        </div>
        {items.length > 0 && (
          <div className="text-xs font-mono text-theme-accent tabular-nums">
            {completedCount}/{items.length} completed together
          </div>
        )}
      </div>

      {/* Date Night Spinner Card */}
      <section className="rounded-3xl bg-gradient-to-br from-theme-elevated via-theme-card to-theme-bg-end border border-theme-accent/30 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-theme-accent">
            <Sparkles className="w-4 h-4" />
            <span>Date Night Idea Spinner · {CATEGORY_LABELS[spunIdea.category]}</span>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpinIdea}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-theme-text inline-flex items-center gap-1.5 hover:bg-white/15 whitespace-nowrap shrink-0"
          >
            <Dices className={`w-4 h-4 text-theme-accent ${spinning ? 'animate-spin' : ''}`} />
            <span>{spinning ? 'Spinning...' : 'Spin Idea'}</span>
          </button>
        </div>

        <motion.div
          key={spunIdea.title}
          initial={{ opacity: 0.6, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1.5"
        >
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-theme-text">
            {spunIdea.title}
          </h2>
          <p className="text-xs sm:text-sm text-theme-muted leading-relaxed">
            {spunIdea.notes}
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={saving || spinning}
            onClick={() => addBucketItem(spunIdea.title, spunIdea.category, spunIdea.notes, false)}
            className="min-h-[44px] px-4 rounded-2xl bg-theme-elevated border border-theme-accent/40 text-xs font-semibold text-theme-text inline-flex items-center gap-2 hover:border-theme-accent"
          >
            <Plus className="w-4 h-4 text-theme-accent" />
            <span>Save to Bucket List</span>
          </button>

          <button
            type="button"
            disabled={saving || spinning}
            onClick={() => addBucketItem(spunIdea.title, spunIdea.category, spunIdea.notes, true)}
            className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-2 shadow-md"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Invite {partnerName.split(' ')[0]}</span>
          </button>
        </div>
      </section>

      {/* Custom Bucket List Composer */}
      {showComposer && (
        <form
          onSubmit={handleSubmitForm}
          className="rounded-3xl bg-theme-card border border-white/15 p-5 space-y-3.5 shadow-xl"
        >
          <h2 className="font-display text-lg font-semibold text-theme-text">
            Add Custom Goal or Date Plan
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What should we do together?"
              className="sm:col-span-2 min-h-[46px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BucketListCategory)}
              className="min-h-[46px] px-3.5 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
            >
              {(Object.keys(CATEGORY_LABELS) as BucketListCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional details (where, when, or why it excites you)..."
            className="w-full min-h-[44px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
          />

          <div className="flex gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white"
            >
              {saving ? 'Adding...' : 'Save & Notify Partner'}
            </button>
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="min-h-[44px] px-4 rounded-2xl bg-white/5 text-xs text-theme-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter Strip */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-theme-card border border-white/10 overflow-x-auto">
        {(
          [
            { id: 'all', label: `All (${items.length})` },
            { id: 'todo', label: `To Do (${items.length - completedCount})` },
            { id: 'done', label: `Done (${completedCount})` },
            { id: 'favorites', label: `Favorites (${items.filter((i) => i.isFavorite).length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filter === tab.id
                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-10 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-theme-accent animate-spin" />
          <p className="text-sm text-theme-muted">Loading your shared bucket list...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-8 text-center space-y-2.5">
          <Compass className="w-9 h-9 text-theme-accent/70 mx-auto" />
          <p className="text-sm font-semibold text-theme-text">
            {filter === 'all' ? 'Your shared bucket list is ready' : 'No matching plans here'}
          </p>
          <p className="text-xs text-theme-muted max-w-md mx-auto">
            Spin the Date Night Idea wheel above or add your own dream adventures to share with {partnerName.split(' ')[0]}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const addedBy = item.authorId === profile.uid ? myName.split(' ')[0] : partnerName.split(' ')[0];
            return (
              <div
                key={item.id}
                className={`rounded-3xl border p-4 sm:p-5 flex items-start justify-between gap-3 transition-colors ${
                  item.isCompleted
                    ? 'bg-theme-card/60 border-theme-accent/25'
                    : 'bg-theme-card border-white/10'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(item)}
                    aria-label={item.isCompleted ? 'Mark not completed' : 'Mark completed'}
                    className="min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center shrink-0"
                  >
                    {item.isCompleted ? (
                      <CheckCircle2 className="w-6 h-6 text-theme-accent" />
                    ) : (
                      <Circle className="w-6 h-6 text-theme-muted hover:text-theme-accent" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-theme-muted">
                      <span className="text-theme-accent2 font-medium">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Added by {addedBy}</span>
                      {item.isCompleted && item.completedDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-theme-accent">Done {item.completedDate}</span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`mt-1 text-sm sm:text-base font-semibold ${
                        item.isCompleted ? 'line-through text-theme-muted' : 'text-theme-text'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {item.notes && (
                      <p className="mt-1 text-xs text-theme-muted leading-relaxed">{item.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(item)}
                    aria-label="Toggle favorite"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-white/5"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        item.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(item.id)}
                    aria-label="Delete bucket list item"
                    className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-accent hover:bg-white/5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Remove Bucket List Item?"
        description="This removes this item from your shared couple bucket list."
        confirmLabel="Remove"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
