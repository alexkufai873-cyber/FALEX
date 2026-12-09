import React from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { ArrowLeft, Bell, CalendarHeart, CheckCheck, Flame, Gamepad2, Heart, Image, MessageCircleHeart } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { AppNotification, GameType, MainTab, SubView } from '../types/falex';

export const NotificationsScreen: React.FC<{
  notifications: AppNotification[];
  onBack: () => void;
  onNavigateTab: (tab: MainTab) => void;
  onOpenSubView: (view: SubView) => void;
}> = ({ notifications, onBack, onNavigateTab, onOpenSubView }) => {
  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.slice(0, 25).forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), {
          isRead: true,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  };

  const handleOpenNotification = async (item: AppNotification) => {
    if (!item.isRead) {
      try {
        await updateDoc(doc(db, 'notifications', item.id), {
          isRead: true,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${item.id}`);
      }
    }

    if (item.targetRoute.startsWith('game:')) {
      const [, gameType, roomId] = item.targetRoute.split(':');
      if (gameType && roomId) {
        onOpenSubView({ type: 'game_lobby', gameType: gameType as GameType, roomId });
        return;
      }
    }
    if (item.targetRoute === 'memories' || item.targetRoute === 'chat') {
      onOpenSubView({ type: 'none' });
      onNavigateTab('chat');
    } else if (item.targetRoute === 'calendar') {
      onOpenSubView({ type: 'none' });
      onNavigateTab('calendar');
    } else if (item.targetRoute === 'love_notes') {
      onOpenSubView({ type: 'love_notes' });
    } else if (item.targetRoute === 'daily_challenge') {
      onOpenSubView({ type: 'daily_challenge' });
    } else {
      onBack();
    }
  };

  const iconForType = (type: AppNotification['type']) => {
    switch (type) {
      case 'game_invite':
      case 'partner_joined_game':
        return <Gamepad2 className="w-4 h-4 text-[#FF477E]" />;
      case 'memory_added':
        return <Image className="w-4 h-4 text-[#8D4DE8]" />;
      case 'love_note':
        return <MessageCircleHeart className="w-4 h-4 text-[#FF477E]" />;
      case 'important_date':
        return <CalendarHeart className="w-4 h-4 text-[#8D4DE8]" />;
      case 'daily_challenge':
        return <Flame className="w-4 h-4 text-[#FF477E]" />;
      default:
        return <Heart className="w-4 h-4 text-[#FF477E]" />;
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#AAA6B7] hover:text-[#FFF7FA]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/5 text-xs font-medium text-[#FFF7FA] inline-flex items-center gap-1.5 hover:bg-white/10"
          >
            <CheckCheck className="w-4 h-4 text-[#FF477E]" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFF7FA]">
          Notifications
        </h1>
        <p className="mt-1 text-sm text-[#AAA6B7]">
          Real-time invites, shared memories, notes, and reminders.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-3xl bg-[#1A1530] border border-white/10 p-8 text-center">
          <Bell className="w-10 h-10 text-[#AAA6B7]/50 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#FFF7FA]">All caught up</p>
          <p className="mt-1 text-xs text-[#AAA6B7]">
            Notifications from your partner will appear here right away.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenNotification(item)}
              className={`w-full rounded-2xl p-4 text-left border flex items-start gap-3.5 transition-colors ${
                item.isRead
                  ? 'bg-[#1A1530]/75 border-white/10'
                  : 'bg-[#211638] border-[#FF477E]/40'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#101022] border border-white/10 flex items-center justify-center shrink-0">
                {iconForType(item.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#FFF7FA] truncate">{item.title}</h2>
                  {!item.isRead && (
                    <span className="text-[11px] font-semibold text-[#FF477E] shrink-0">New</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#AAA6B7] leading-relaxed">{item.body}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
