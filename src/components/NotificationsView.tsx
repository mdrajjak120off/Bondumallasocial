import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { NotificationItem } from '../types/social';
import { formatBanglaTime, toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => Promise<void>;
  onClickNotification: (item: NotificationItem) => Promise<void>;
}

export function NotificationsView({
  notifications,
  onMarkAllRead,
  onClickNotification,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">নোটিফিকেশন</h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {unreadCount > 0
              ? `${toBanglaDigits(unreadCount)}টি অপঠিত বার্তা`
              : 'সব নোটিফিকেশন পড়া হয়েছে'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            <span>সব পড়া হয়েছে</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">কোনো নোটিফিকেশন নেই</p>
            <p className="text-xs text-slate-500">
              কেউ আপনার পোস্টে প্রতিক্রিয়া জানালে বা বন্ধু অনুরোধ পাঠালে এখানে দেখাবে।
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onClickNotification(item)}
              className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                item.read ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/50 hover:bg-blue-50'
              }`}
            >
              <UserAvatar name={item.actorName} photoUrl={item.actorPhoto} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-800 leading-snug">{item.title}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {formatBanglaTime(item.createdAtMs)}
                  {!item.read && ' · নতুন'}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
