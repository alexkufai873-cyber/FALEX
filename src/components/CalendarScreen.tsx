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
import { BellRing, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Edit2, Plus, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import type { Couple, ImportantDate, UserProfile } from '../types/falex';
import { ConfirmModal } from './Toast';

function daysUntilDate(dateStr: string, recurring: boolean): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 999;

  if (recurring) {
    let next = new Date(today.getFullYear(), target.getMonth(), target.getDate());
    if (next < today) {
      next = new Date(today.getFullYear() + 1, target.getMonth(), target.getDate());
    }
    return Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const CalendarScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const [dates, setDates] = useState<ImportantDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ImportantDate | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ImportantDate['category']>('anniversary');
  const [dateVal, setDateVal] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(3);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ImportantDate | null>(null);

  const isP1 = couple.partner1Id === profile.uid;
  const myName = isP1 ? couple.partner1Name : couple.partner2Name;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;

  useEffect(() => {
    const q = query(
      collection(db, 'importantDates'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setDates(snap.docs.map((d) => d.data() as ImportantDate));
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'importantDates')
    );
    return unsub;
  }, [couple.id, profile.uid]);

  const enrichedDates = useMemo(() => {
    return dates
      .map((d) => ({
        ...d,
        countdown: daysUntilDate(d.date, d.recurring),
      }))
      .sort((a, b) => a.countdown - b.countdown);
  }, [dates]);

  const activeReminders = useMemo(
    () =>
      enrichedDates.filter(
        (d) => d.countdown >= 0 && d.countdown <= d.reminderDaysBefore
      ),
    [enrichedDates]
  );

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    return cells;
  }, [monthCursor]);

  const openCreate = (day?: number) => {
    setEditingItem(null);
    setTitle('');
    setCategory('special');
    if (day) {
      const m = String(monthCursor.getMonth() + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      setDateVal(`${monthCursor.getFullYear()}-${m}-${d}`);
    } else {
      setDateVal(new Date().toISOString().slice(0, 10));
    }
    setNotes('');
    setRecurring(true);
    setReminderDaysBefore(3);
    setModalOpen(true);
  };

  const openEdit = (item: ImportantDate) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setDateVal(item.date);
    setNotes(item.notes);
    setRecurring(item.recurring);
    setReminderDaysBefore(item.reminderDaysBefore);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateVal) return;
    setSaving(true);
    try {
      if (editingItem) {
        await updateDoc(doc(db, 'importantDates', editingItem.id), {
          title: title.trim().slice(0, 100),
          category,
          date: dateVal,
          notes: notes.trim().slice(0, 400),
          recurring,
          reminderDaysBefore,
          updatedAt: serverTimestamp(),
        });
        onToast('success', 'Important date updated.');
      } else {
        const dateId = `dt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const batch = writeBatch(db);
        batch.set(doc(db, 'importantDates', dateId), {
          id: dateId,
          coupleId: couple.id,
          partnerIds: couple.partnerIds,
          authorId: profile.uid,
          title: title.trim().slice(0, 100),
          category,
          date: dateVal,
          notes: notes.trim().slice(0, 400),
          recurring,
          reminderDaysBefore,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          coupleId: couple.id,
          recipientId: partnerId,
          senderId: profile.uid,
          type: 'important_date',
          title: 'New Shared Date Added',
          body: `${myName} saved "${title.trim().slice(0, 80)}" (${dateVal}).`,
          targetRoute: 'calendar',
          targetId: dateId,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        onToast('success', 'Important date saved to your shared calendar.');
      }
      triggerHaptic(14, profile.hapticsEnabled);
      setModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'importantDates');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'importantDates', deleteTarget.id));
      setDeleteTarget(null);
      onToast('info', 'Date removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `importantDates/${deleteTarget.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-theme-text">
            Important Dates
          </h1>
          <p className="mt-1 text-sm text-theme-muted">
            Shared calendar, countdowns &amp; automatic reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreate()}
          className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white inline-flex items-center gap-1.5 shadow-lg shadow-theme-accent/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Date</span>
        </button>
      </div>

      {/* Automatic Reminders Banner */}
      {activeReminders.length > 0 && (
        <div className="rounded-2xl bg-theme-accent/12 border border-theme-accent/35 p-4 flex items-start gap-3">
          <BellRing className="w-5 h-5 text-theme-accent shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-theme-text">Upcoming Reminder</p>
            {activeReminders.map((rem) => (
              <p key={rem.id} className="text-xs text-theme-muted">
                <span className="text-theme-text font-medium">{rem.title}</span> —{' '}
                {rem.countdown === 0 ? 'Happening today!' : `in ${rem.countdown} day${rem.countdown === 1 ? '' : 's'}`}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Month Grid */}
      <div className="rounded-3xl bg-theme-card border border-white/10 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-theme-text">
            {monthCursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
              }
              aria-label="Previous month"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 flex items-center justify-center text-theme-muted hover:text-theme-text"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
              }
              aria-label="Next month"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 flex items-center justify-center text-theme-muted hover:text-theme-text"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-theme-muted mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="h-10" />;
            const mStr = String(monthCursor.getMonth() + 1).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            const yStr = String(monthCursor.getFullYear());
            const fullKey = `${yStr}-${mStr}-${dStr}`;
            const hasEvent = dates.some((ev) => {
              if (ev.recurring) {
                return ev.date.slice(5) === `${mStr}-${dStr}`;
              }
              return ev.date === fullKey;
            });
            const isToday = new Date().toISOString().slice(0, 10) === fullKey;

            return (
              <button
                key={fullKey}
                type="button"
                onClick={() => openCreate(day)}
                className={`h-11 rounded-xl flex flex-col items-center justify-center text-xs font-medium tabular-nums transition-colors ${
                  isToday
                    ? 'bg-gradient-to-br from-theme-accent to-theme-accent2 text-white font-bold'
                    : hasEvent
                      ? 'bg-theme-elevated border border-theme-accent/45 text-theme-text'
                      : 'text-theme-muted hover:bg-white/5 hover:text-theme-text'
                }`}
              >
                <span>{day}</span>
                {hasEvent && !isToday && (
                  <span className="w-1.5 h-1.5 rounded-full bg-theme-accent mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Countdown List */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-theme-muted">
          Countdowns &amp; Occasions
        </h2>
        {loading ? (
          <div className="h-28 rounded-3xl bg-theme-card animate-pulse" />
        ) : enrichedDates.length === 0 ? (
          <div className="rounded-3xl bg-theme-card border border-white/10 p-7 text-center">
            <CalendarIcon className="w-9 h-9 text-theme-accent2 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-theme-text">No saved dates yet</p>
            <p className="mt-1 text-xs text-theme-muted">
              Save your anniversaries, birthdays, and upcoming date nights together.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrichedDates.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-theme-card border border-white/10 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-theme-accent font-medium capitalize">
                    {item.category} · <span className="tabular-nums text-theme-muted">{item.date}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-theme-text truncate">
                    {item.title}
                  </h3>
                  {item.notes && (
                    <p className="mt-1 text-xs text-theme-muted line-clamp-2">{item.notes}</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="font-mono text-sm font-bold text-theme-text tabular-nums">
                    {item.countdown === 0
                      ? 'Today!'
                      : item.countdown > 0
                        ? `${item.countdown}d`
                        : `${Math.abs(item.countdown)}d ago`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label="Edit date"
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-text"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label="Delete date"
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-accent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-3xl bg-theme-card border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-theme-text">
                {editingItem ? 'Edit Important Date' : 'Add Important Date'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-theme-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-theme-muted mb-1">Title</label>
              <input
                type="text"
                maxLength={100}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="E.g. Our Anniversary"
                className="w-full min-h-[46px] px-4 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text focus:outline-none focus:border-theme-accent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-theme-muted mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ImportantDate['category'])}
                  className="w-full min-h-[46px] px-3 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
                >
                  <option value="anniversary">Anniversary</option>
                  <option value="birthday">Birthday</option>
                  <option value="special">Special Occasion</option>
                  <option value="plan">Upcoming Plan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-theme-muted mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={dateVal}
                  onChange={(e) => setDateVal(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="flex items-center gap-2.5 text-xs text-theme-text min-h-[44px]">
                <input
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                  style={{ accentColor: 'var(--accent-primary)' }}
                  className="w-4 h-4"
                />
                <span>Repeat yearly</span>
              </label>

              <div>
                <label className="block text-xs text-theme-muted mb-1">Remind days before</label>
                <select
                  value={reminderDaysBefore}
                  onChange={(e) => setReminderDaysBefore(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
                >
                  <option value={0}>Same day</option>
                  <option value={1}>1 day before</option>
                  <option value={3}>3 days before</option>
                  <option value={7}>7 days before</option>
                  <option value={14}>14 days before</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-theme-muted mb-1">Notes (optional)</label>
              <textarea
                rows={2}
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Plans, gift ideas, or dinner reservations..."
                className="w-full p-3.5 rounded-2xl bg-theme-bg border border-white/10 text-sm text-theme-text"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white"
            >
              {saving ? 'Saving...' : editingItem ? 'Update Date' : 'Save Date'}
            </button>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Remove Date?"
        description="This date will be removed from your shared calendar."
        confirmLabel="Remove"
        destructive
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
