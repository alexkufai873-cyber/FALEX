import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { ArrowLeft, CalendarHeart, Heart } from 'lucide-react';
import { db, handleFirestoreError, OperationType, triggerHaptic } from '../lib/firebase';
import type { Couple, UserProfile } from '../types/falex';

function computeJourneyMetrics(startDateStr: string, now: Date) {
  if (!startDateStr) return null;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const diffMs = Math.max(0, now.getTime() - start.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const totalHours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const totalMinutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const totalSeconds = Math.floor((diffMs / 1000) % 60);

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  if (now.getDate() < start.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalMonths = Math.max(0, years * 12 + months);

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextAnniv = new Date(now.getFullYear(), start.getMonth(), start.getDate());
  if (nextAnniv < today) {
    nextAnniv = new Date(now.getFullYear() + 1, start.getMonth(), start.getDate());
  }
  const daysToNextAnniv = Math.round(
    (nextAnniv.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    totalDays,
    totalMonths,
    years: Math.max(0, years),
    monthsRemainder: Math.max(0, months),
    totalHours,
    totalMinutes,
    totalSeconds,
    daysToNextAnniv,
  };
}

export const OurJourneyScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onBack, onToast }) => {
  const [now, setNow] = useState(() => new Date());
  const [dateInput, setDateInput] = useState(couple.relationshipStartDate || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const metrics = computeJourneyMetrics(couple.relationshipStartDate, now);

  const handleSaveStartDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateInput) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'couples', couple.id), {
        relationshipStartDate: dateInput,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('success', 'Relationship start date saved!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `couples/${couple.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
          Our Journey
        </h1>
        <p className="mt-1 text-sm text-[#AAA6B7]">
          Every day, month, and year counted together.
        </p>
      </div>

      {metrics ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-gradient-to-br from-[#211638] to-[#17122B] border border-[#FF477E]/30 p-6 sm:p-8 text-center space-y-6 shadow-2xl"
        >
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF477E]">
            <Heart className="w-4 h-4 fill-[#FF477E]" />
            <span>Together Since {couple.relationshipStartDate}</span>
          </div>

          <div>
            <div className="font-mono text-5xl sm:text-6xl font-bold text-[#FFF7FA] tabular-nums">
              {metrics.totalDays.toLocaleString()}
            </div>
            <div className="mt-1 text-sm text-[#AAA6B7]">Total Days Together</div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-4">
              <div className="font-mono text-2xl font-bold text-[#FF477E] tabular-nums">
                {metrics.years}
              </div>
              <div className="text-xs text-[#AAA6B7]">Years</div>
            </div>
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-4">
              <div className="font-mono text-2xl font-bold text-[#8D4DE8] tabular-nums">
                {metrics.totalMonths}
              </div>
              <div className="text-xs text-[#AAA6B7]">Months</div>
            </div>
            <div className="rounded-2xl bg-[#101022]/80 border border-white/10 p-4">
              <div className="font-mono text-2xl font-bold text-[#FFF7FA] tabular-nums">
                {metrics.daysToNextAnniv === 0 ? 'Today!' : `${metrics.daysToNextAnniv}d`}
              </div>
              <div className="text-xs text-[#AAA6B7]">Next Anniversary</div>
            </div>
          </div>

          <div className="font-mono text-xs text-[#AAA6B7] tabular-nums">
            +{String(metrics.totalHours).padStart(2, '0')}h :{' '}
            {String(metrics.totalMinutes).padStart(2, '0')}m :{' '}
            {String(metrics.totalSeconds).padStart(2, '0')}s
          </div>
        </motion.div>
      ) : (
        <div className="rounded-3xl bg-[#1A1530] border border-white/10 p-8 text-center">
          <CalendarHeart className="w-10 h-10 text-[#FF477E] mx-auto mb-3" />
          <h2 className="font-display text-lg font-semibold text-[#FFF7FA]">
            When did your story begin?
          </h2>
          <p className="mt-1 text-xs text-[#AAA6B7]">
            Add your relationship start date below to activate your live anniversary counter.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSaveStartDate}
        className="rounded-3xl bg-[#1A1530] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label htmlFor="rel-start" className="block text-xs font-medium text-[#AAA6B7] mb-1.5">
            Relationship start date
          </label>
          <input
            id="rel-start"
            type="date"
            required
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#101022] border border-white/15 text-sm text-[#FFF7FA]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] px-6 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-sm font-semibold text-[#FFF7FA] whitespace-nowrap"
        >
          {saving ? 'Saving...' : 'Save Date'}
        </button>
      </form>
    </div>
  );
};
