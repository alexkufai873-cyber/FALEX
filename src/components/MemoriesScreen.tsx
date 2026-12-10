import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  FolderPlus,
  Heart,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  db,
  fileToCompressedDataUrl,
  handleFirestoreError,
  OperationType,
  triggerHaptic,
} from '../lib/firebase';
import type { Album, Couple, Memory, UserProfile } from '../types/falex';
import { ConfirmModal } from './Toast';

export const MemoriesScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onBack, onToast }) => {
  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name : couple.partner1Name;

  const [albums, setAlbums] = useState<Album[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'favorites' | string>('all');

  // Create Album state
  const [showNewAlbum, setShowNewAlbum] = useState(false);
  const [albumTitle, setAlbumTitle] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);

  // Add Memory state
  const [showAddMemory, setShowAddMemory] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [memoryDate, setMemoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [savingMemory, setSavingMemory] = useState(false);

  // Lightbox & Delete state
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    const qAlbums = query(
      collection(db, 'albums'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(25)
    );
    const unsubAlbums = onSnapshot(
      qAlbums,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Album);
        list.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setAlbums(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'albums')
    );

    const qMemories = query(
      collection(db, 'memories'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(80)
    );
    const unsubMemories = onSnapshot(
      qMemories,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Memory);
        list.sort((a, b) => {
          const dDiff = b.memoryDate.localeCompare(a.memoryDate);
          if (dDiff !== 0) return dDiff;
          return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
        });
        setMemories(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'memories');
      }
    );

    return () => {
      unsubAlbums();
      unsubMemories();
    };
  }, [couple.id, profile.uid]);

  const filteredMemories = useMemo(() => {
    if (activeFilter === 'all') return memories;
    if (activeFilter === 'favorites') return memories.filter((m) => m.isFavorite);
    return memories.filter((m) => m.albumId === activeFilter);
  }, [activeFilter, memories]);

  const albumMap = useMemo(() => {
    const map = new Map<string, Album>();
    albums.forEach((a) => map.set(a.id, a));
    return map;
  }, [albums]);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressingPhoto(true);
    try {
      const compressed = await fileToCompressedDataUrl(file, 720, 0.8, 450000);
      setPhotoDataUrl(compressed);
    } catch {
      onToast('error', 'Could not prepare this photo. Please pick a smaller image.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = albumTitle.trim().slice(0, 80);
    if (!cleaned) return;
    setCreatingAlbum(true);
    try {
      const albumId = `alb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'albums', albumId), {
        id: albumId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        createdBy: profile.uid,
        title: cleaned,
        coverUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setAlbumTitle('');
      setShowNewAlbum(false);
      setActiveFilter(albumId);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', `Album "${cleaned}" created.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'albums');
    } finally {
      setCreatingAlbum(false);
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCaption = caption.trim().slice(0, 500);
    if (!photoDataUrl) {
      onToast('info', 'Please select a photo for this memory.');
      return;
    }
    if (!cleanedCaption) {
      onToast('info', 'Add a short caption or story for this photo.');
      return;
    }

    setSavingMemory(true);
    try {
      const memId = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'memories', memId), {
        id: memId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        authorId: profile.uid,
        albumId: selectedAlbumId.slice(0, 128),
        photoUrl: photoDataUrl.slice(0, 1000000),
        caption: cleanedCaption,
        memoryDate: memoryDate || new Date().toISOString().slice(0, 10),
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (partnerId) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'memory_added',
          title: 'New Shared Memory',
          body: `${myName} saved a new photo memory: "${cleanedCaption.slice(0, 90)}"`,
          targetRoute: 'memories',
          targetId: memId,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setPhotoDataUrl('');
      setCaption('');
      setShowAddMemory(false);
      triggerHaptic(16, profile.hapticsEnabled);
      onToast('success', 'Memory preserved in your shared vault.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'memories');
      onToast('error', 'Failed to save memory. Try a slightly smaller photo.');
    } finally {
      setSavingMemory(false);
    }
  };

  const handleToggleFavorite = async (mem: Memory, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await updateDoc(doc(db, 'memories', mem.id), {
        isFavorite: !mem.isFavorite,
        updatedAt: serverTimestamp(),
      });
      if (selectedMemory?.id === mem.id) {
        setSelectedMemory({ ...mem, isFavorite: !mem.isFavorite });
      }
      triggerHaptic(10, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `memories/${mem.id}`);
    }
  };

  const handleDeleteMemory = async () => {
    if (!confirmDeleteId) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'memories', confirmDeleteId));
      if (selectedMemory?.id === confirmDeleteId) {
        setSelectedMemory(null);
      }
      setConfirmDeleteId(null);
      onToast('info', 'Memory removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `memories/${confirmDeleteId}`);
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewAlbum((v) => !v)}
            className="min-h-[42px] px-3.5 rounded-2xl bg-theme-elevated border border-white/10 text-xs font-semibold text-theme-text inline-flex items-center gap-1.5 hover:border-theme-accent/40 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-4 h-4 text-theme-accent2" />
            <span>New Album</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddMemory(true)}
            className="min-h-[42px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-lg shadow-theme-accent/20 hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Memory</span>
          </button>
        </div>
      </div>

      {/* Heading */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
          Shared Memories
        </h1>
        <p className="mt-1 text-sm text-theme-muted">
          Preserve favorite photos, dates, and little moments between you and {partnerName.split(' ')[0]}.
        </p>
      </div>

      {/* Inline New Album Form */}
      {showNewAlbum && (
        <form
          onSubmit={handleCreateAlbum}
          className="rounded-3xl bg-theme-card border border-theme-accent2/30 p-4 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            maxLength={80}
            required
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
            placeholder="Album title (e.g. Weekend Getaways, Date Nights)..."
            className="flex-1 min-h-[44px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/55 focus:outline-none focus:border-theme-accent"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={creatingAlbum}
              className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white whitespace-nowrap"
            >
              {creatingAlbum ? 'Creating...' : 'Create Album'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewAlbum(false)}
              className="min-h-[44px] px-4 rounded-2xl bg-white/5 text-xs text-theme-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-theme-card border border-white/10 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveFilter('all')}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeFilter === 'all'
              ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
              : 'text-theme-muted hover:text-theme-text'
          }`}
        >
          All ({memories.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('favorites')}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeFilter === 'favorites'
              ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
              : 'text-theme-muted hover:text-theme-text'
          }`}
        >
          Favorites ({memories.filter((m) => m.isFavorite).length})
        </button>
        {albums.map((alb) => (
          <button
            key={alb.id}
            type="button"
            onClick={() => setActiveFilter(alb.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeFilter === alb.id
                ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white shadow'
                : 'text-theme-muted hover:text-theme-text'
            }`}
          >
            {alb.title}
          </button>
        ))}
      </div>

      {/* Add Memory Composer Modal */}
      {showAddMemory && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveMemory}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-theme-card border border-white/15 p-6 space-y-4 max-h-[90dvh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-theme-text">
                Add a Shared Memory
              </h2>
              <button
                type="button"
                onClick={() => setShowAddMemory(false)}
                aria-label="Close memory composer"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 flex items-center justify-center text-theme-muted hover:text-theme-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoPick}
              className="hidden"
            />

            {photoDataUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-theme-bg aspect-[4/3]">
                <img
                  src={photoDataUrl}
                  alt="Selected memory preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-3 right-3 min-h-[40px] px-3.5 rounded-xl bg-black/70 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={compressingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[160px] rounded-2xl border-2 border-dashed border-theme-accent/40 bg-theme-bg/60 flex flex-col items-center justify-center gap-2 text-theme-muted hover:border-theme-accent hover:text-theme-text transition-colors"
              >
                {compressingPhoto ? (
                  <Loader2 className="w-7 h-7 text-theme-accent animate-spin" />
                ) : (
                  <ImagePlus className="w-8 h-8 text-theme-accent" />
                )}
                <span className="text-sm font-medium text-theme-text">
                  {compressingPhoto ? 'Preparing photo...' : 'Choose photo from device'}
                </span>
                <span className="text-xs text-theme-muted">Automatically optimized for instant sync</span>
              </button>
            )}

            <div>
              <label className="block text-xs text-theme-muted mb-1">Caption or story</label>
              <textarea
                rows={3}
                maxLength={500}
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="What made this moment special?"
                className="w-full px-4 py-3 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-theme-muted mb-1">Memory date</label>
                <input
                  type="date"
                  required
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
                />
              </div>
              <div>
                <label className="block text-xs text-theme-muted mb-1">Album (optional)</label>
                <select
                  value={selectedAlbumId}
                  onChange={(e) => setSelectedAlbumId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
                >
                  <option value="">No specific album</option>
                  {albums.map((alb) => (
                    <option key={alb.id} value={alb.id}>
                      {alb.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingMemory || compressingPhoto}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white shadow-lg disabled:opacity-60"
            >
              {savingMemory ? 'Saving Memory...' : 'Save to Shared Vault'}
            </button>
          </form>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-theme-accent animate-spin" />
          <p className="text-sm text-theme-muted">Loading your shared photo vault...</p>
        </div>
      ) : filteredMemories.length === 0 ? (
        <div className="rounded-3xl bg-theme-card border border-white/10 p-10 text-center space-y-3">
          <Camera className="w-10 h-10 text-theme-accent/70 mx-auto" />
          <h2 className="font-display text-xl font-semibold text-theme-text">
            {activeFilter === 'all' ? 'Start Your Shared Photo Vault' : 'Nothing here yet'}
          </h2>
          <p className="text-xs sm:text-sm text-theme-muted max-w-md mx-auto">
            Capture date nights, selfies, trips, and sweet everyday moments together—both phones stay synced in real time.
          </p>
          <button
            type="button"
            onClick={() => setShowAddMemory(true)}
            className="min-h-[44px] px-5 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Add First Memory</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMemories.map((mem, idx) => {
            const albumName = mem.albumId ? albumMap.get(mem.albumId)?.title : undefined;
            const authorLabel = mem.authorId === profile.uid ? myName.split(' ')[0] : partnerName.split(' ')[0];
            return (
              <motion.article
                key={mem.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.25), duration: 0.25 }}
                onClick={() => setSelectedMemory(mem)}
                className="group cursor-pointer rounded-3xl bg-theme-card border border-white/10 overflow-hidden hover:border-theme-accent/45 transition-colors flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-gradient-to-br from-theme-elevated to-theme-bg overflow-hidden">
                  <img
                    src={mem.photoUrl}
                    alt={mem.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <button
                    type="button"
                    onClick={(e) => handleToggleFavorite(mem, e)}
                    aria-label={mem.isFavorite ? 'Remove favorite' : 'Favorite memory'}
                    className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white hover:scale-105 transition-transform"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        mem.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-white'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                  <p className="text-sm text-theme-text leading-relaxed line-clamp-2">
                    {mem.caption}
                  </p>
                  <div className="flex items-center justify-between text-xs text-theme-muted">
                    <span>
                      {mem.memoryDate} · by {authorLabel}
                    </span>
                    {albumName && <span className="text-theme-accent2 truncate max-w-[110px]">{albumName}</span>}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {selectedMemory && (
        <div
          onClick={() => setSelectedMemory(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-3xl bg-theme-card border border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="relative bg-black aspect-[4/3] max-h-[60dvh]">
              <img
                src={selectedMemory.photoUrl}
                alt={selectedMemory.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedMemory(null)}
                aria-label="Close photo view"
                className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-black/65 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-theme-muted">
                <span>
                  {selectedMemory.memoryDate} · Added by{' '}
                  {selectedMemory.authorId === profile.uid ? myName : partnerName}
                </span>
                {selectedMemory.albumId && albumMap.get(selectedMemory.albumId) && (
                  <span className="text-theme-accent2">
                    {albumMap.get(selectedMemory.albumId)?.title}
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-theme-text leading-relaxed">
                {selectedMemory.caption}
              </p>
              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(selectedMemory)}
                  className="min-h-[44px] px-4 rounded-2xl bg-theme-elevated border border-white/10 text-xs font-semibold text-theme-text inline-flex items-center gap-2"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      selectedMemory.isFavorite ? 'text-theme-accent fill-theme-accent' : 'text-theme-muted'
                    }`}
                  />
                  <span>{selectedMemory.isFavorite ? 'Favorited' : 'Favorite'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedMemory.id)}
                  className="min-h-[44px] px-4 rounded-2xl bg-theme-danger-bg/70 border border-theme-accent/30 text-xs font-semibold text-theme-accent inline-flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        title="Delete Memory?"
        description="This removes the photo memory for both partners. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDeleteMemory}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
