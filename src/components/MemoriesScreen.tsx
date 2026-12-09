import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Camera, FolderPlus, Heart, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType, resizeImageToBlob, storage, triggerHaptic } from '../lib/firebase';
import type { Album, Couple, Memory, UserProfile } from '../types/falex';
import { ConfirmModal } from './Toast';

export const MemoriesScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAlbumId, setActiveAlbumId] = useState<string>('all');
  const [showAddMemory, setShowAddMemory] = useState(false);
  const [showAddAlbum, setShowAddAlbum] = useState(false);

  const [caption, setCaption] = useState('');
  const [memoryDate, setMemoryDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoUrlFallback, setPhotoUrlFallback] = useState('');
  const [saving, setSaving] = useState(false);

  const [albumTitle, setAlbumTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Memory | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;

  useEffect(() => {
    const qMem = query(
      collection(db, 'memories'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(100)
    );
    const unsub1 = onSnapshot(
      qMem,
      (snap) => {
        setMemories(snap.docs.map((d) => d.data() as Memory));
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
    );

    const qAlb = query(
      collection(db, 'albums'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(40)
    );
    const unsub2 = onSnapshot(
      qAlb,
      (snap) => setAlbums(snap.docs.map((d) => d.data() as Album)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'albums')
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [couple.id, profile.uid]);

  const filteredMemories = useMemo(() => {
    const sorted = [...memories].sort((a, b) => b.memoryDate.localeCompare(a.memoryDate));
    if (activeAlbumId === 'favorites') return sorted.filter((m) => m.isFavorite);
    if (activeAlbumId === 'all') return sorted;
    return sorted.filter((m) => m.albumId === activeAlbumId);
  }, [memories, activeAlbumId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = albumTitle.trim().slice(0, 80);
    if (!cleaned) return;
    setSaving(true);
    try {
      const albumId = `alb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'albums', albumId), {
        id: albumId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        createdBy: profile.uid,
        title: cleaned,
        coverUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAlbumTitle('');
      setShowAddAlbum(false);
      triggerHaptic(12, profile.hapticsEnabled);
      onToast('success', `Album "${cleaned}" created.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'albums');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      onToast('error', 'Please add a caption for this memory.');
      return;
    }

    setSaving(true);
    try {
      const memoryId = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let finalPhotoUrl = photoUrlFallback.trim().slice(0, 1000);

      if (photoFile) {
        try {
          const blob = await resizeImageToBlob(photoFile, 960, 0.82);
          const storageRef = ref(storage, `couples/${couple.id}/memories/${memoryId}.jpg`);
          await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
          finalPhotoUrl = await getDownloadURL(storageRef);
        } catch {
          onToast(
            'error',
            'Photo upload to Firebase Storage requires Storage rules enabled in Firebase Console. You can still paste an image URL or save a text memory.'
          );
          if (!finalPhotoUrl) {
            setSaving(false);
            return;
          }
        }
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'memories', memoryId), {
        id: memoryId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        authorId: profile.uid,
        albumId: selectedAlbumId,
        photoUrl: finalPhotoUrl,
        caption: caption.trim().slice(0, 500),
        memoryDate,
        isFavorite: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        coupleId: couple.id,
        recipientId: partnerId,
        senderId: profile.uid,
        type: 'memory_added',
        title: 'New Shared Memory',
        body: `${myName} added a memory: "${caption.trim().slice(0, 90)}"`,
        targetRoute: 'memories',
        targetId: memoryId,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setCaption('');
      setPhotoFile(null);
      setPhotoPreview('');
      setPhotoUrlFallback('');
      setShowAddMemory(false);
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', 'Memory added to your timeline!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'memories');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (memory: Memory) => {
    try {
      await updateDoc(doc(db, 'memories', memory.id), {
        isFavorite: !memory.isFavorite,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `memories/${memory.id}`);
    }
  };

  const handleDeleteMemory = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'memories', deleteTarget.id));
      setDeleteTarget(null);
      onToast('info', 'Memory deleted.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `memories/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
            Our Memories
          </h1>
          <p className="mt-1 text-sm text-[#AAA6B7]">
            Your private photo timeline and curated albums.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddAlbum(true)}
            className="min-h-[44px] px-3.5 rounded-2xl border border-white/15 bg-white/5 text-xs font-semibold text-[#FFF7FA] inline-flex items-center gap-1.5 hover:bg-white/10"
          >
            <FolderPlus className="w-4 h-4 text-[#8D4DE8]" />
            <span>New Album</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddMemory(true)}
            className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-xs font-semibold text-[#FFF7FA] inline-flex items-center gap-1.5 shadow-lg shadow-[#FF477E]/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Memory</span>
          </button>
        </div>
      </div>

      {/* Album & Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `All (${memories.length})` },
          { id: 'favorites', label: `Favourites (${memories.filter((m) => m.isFavorite).length})` },
          ...albums.map((a) => ({ id: a.id, label: a.title })),
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveAlbumId(tab.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeAlbumId === tab.id
                ? 'bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-[#FFF7FA]'
                : 'bg-[#1A1530] border border-white/10 text-[#AAA6B7] hover:text-[#FFF7FA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Timeline Feed */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 rounded-3xl bg-[#1A1530] animate-pulse border border-white/10" />
          ))}
        </div>
      ) : filteredMemories.length === 0 ? (
        <div className="rounded-3xl bg-[#1A1530] border border-white/10 p-8 text-center">
          <ImageIcon className="w-10 h-10 text-[#FF477E]/70 mx-auto mb-3" />
          <h2 className="font-display text-lg font-semibold text-[#FFF7FA]">
            No memories here yet
          </h2>
          <p className="mt-1 text-xs text-[#AAA6B7] max-w-sm mx-auto">
            Capture your favourite photos, dates, and moments together so you can look back anytime.
          </p>
          <button
            type="button"
            onClick={() => setShowAddMemory(true)}
            className="mt-5 min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA]"
          >
            Add First Memory
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMemories.map((memory) => {
            const album = albums.find((a) => a.id === memory.albumId);
            return (
              <article
                key={memory.id}
                className="rounded-3xl bg-[#1A1530] border border-white/10 overflow-hidden flex flex-col justify-between"
              >
                {memory.photoUrl ? (
                  <div className="aspect-[4/3] w-full bg-[#101022] overflow-hidden">
                    <img
                      src={memory.photoUrl}
                      alt={memory.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-32 w-full bg-gradient-to-br from-[#211638] to-[#101022] flex items-center justify-center">
                    <Heart className="w-8 h-8 text-[#FF477E]/40" />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#AAA6B7]">
                      <span className="tabular-nums">{memory.memoryDate}</span>
                      {album && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#FF477E]">{album.title}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-[#FFF7FA] leading-relaxed">
                      {memory.caption}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(memory)}
                      aria-label="Toggle favourite memory"
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-white/5"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          memory.isFavorite ? 'text-[#FF477E] fill-[#FF477E]' : 'text-[#AAA6B7]'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(memory)}
                      aria-label="Delete memory"
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#AAA6B7] hover:text-[#FF477E] hover:bg-white/5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Memory Modal */}
      {showAddMemory && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveMemory}
            className="w-full max-w-md rounded-3xl bg-[#1A1530] border border-white/10 p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#FFF7FA]">Add Memory</h2>
              <button
                type="button"
                onClick={() => setShowAddMemory(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#AAA6B7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full aspect-[16/9] rounded-2xl bg-[#101022] border border-dashed border-white/20 flex flex-col items-center justify-center overflow-hidden hover:border-[#FF477E]/60 transition-colors"
            >
              {photoPreview ? (
                <img src={photoPreview} alt="Selected memory" className="w-full h-full object-cover" />
              ) : (
                <>
                  <Camera className="w-7 h-7 text-[#FF477E] mb-2" />
                  <span className="text-xs font-medium text-[#FFF7FA]">Tap to choose a photo</span>
                  <span className="text-[11px] text-[#AAA6B7] mt-0.5">Stored privately in your couple space</span>
                </>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div>
              <label className="block text-xs text-[#AAA6B7] mb-1">Or paste an image URL (optional)</label>
              <input
                type="url"
                maxLength={1000}
                value={photoUrlFallback}
                onChange={(e) => setPhotoUrlFallback(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#101022] border border-white/10 text-sm text-[#FFF7FA] focus:outline-none focus:border-[#FF477E]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#AAA6B7] mb-1">Caption</label>
              <textarea
                rows={3}
                maxLength={500}
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="What made this moment unforgettable?"
                className="w-full p-3.5 rounded-2xl bg-[#101022] border border-white/10 text-sm text-[#FFF7FA] focus:outline-none focus:border-[#FF477E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#AAA6B7] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-[#101022] border border-white/10 text-sm text-[#FFF7FA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#AAA6B7] mb-1">Album</label>
                <select
                  value={selectedAlbumId}
                  onChange={(e) => setSelectedAlbumId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-[#101022] border border-white/10 text-sm text-[#FFF7FA]"
                >
                  <option value="">No album</option>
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
              disabled={saving}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] disabled:opacity-60"
            >
              {saving ? 'Saving Memory...' : 'Save Memory'}
            </button>
          </form>
        </div>
      )}

      {/* New Album Modal */}
      {showAddAlbum && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateAlbum}
            className="w-full max-w-sm rounded-3xl bg-[#1A1530] border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#FFF7FA]">Create Memory Album</h2>
              <button
                type="button"
                onClick={() => setShowAddAlbum(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#AAA6B7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              maxLength={80}
              required
              value={albumTitle}
              onChange={(e) => setAlbumTitle(e.target.value)}
              placeholder="E.g. Summer Coastline Trip"
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[#101022] border border-white/10 text-sm text-[#FFF7FA] focus:outline-none focus:border-[#FF477E]"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA]"
            >
              Create Album
            </button>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Memory?"
        description="This memory will be permanently removed for both you and your partner."
        confirmLabel="Delete"
        destructive
        loading={saving}
        onConfirm={handleDeleteMemory}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
