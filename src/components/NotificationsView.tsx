import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { NotificationItem } from '../types/social';
import { useLanguage } from '../lib/i18n';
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
  const { t, formatNumber, formatTime } = useLanguage();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('notificationsTitle')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {unreadCount > 0
              ? t('unreadCountLabel', { count: formatNumber(unreadCount) })
              : t('allNotificationsRead')}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            <span>{t('markAllReadShort')}</span>
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('noNotificationsYet')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('noNotificationsHint')}
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onClickNotification(item)}
              className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                item.read
                  ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  : 'bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-50 dark:hover:bg-blue-950/50'
              }`}
            >
              <UserAvatar name={item.actorName} photoUrl={item.actorPhoto} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-800 dark:text-slate-100 leading-snug">{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {formatTime(item.createdAtMs)}
                  {!item.read && ` · ${t('newBadge')}`}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
