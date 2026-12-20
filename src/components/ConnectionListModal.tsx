import React, { useState } from 'react';
import { Lock, Search, Users, X } from 'lucide-react';
import { AudienceVisibility, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

export type ConnectionListKind = 'followers' | 'following' | 'friends';

interface ConnectionListModalProps {
  kind: ConnectionListKind | null;
  profileName: string;
  users: UserProfile[];
  visibility: AudienceVisibility;
  canView: boolean;
  onClose: () => void;
  onOpenProfile: (uid: string) => void;
}

export function ConnectionListModal({
  kind,
  profileName,
  users,
  visibility,
  canView,
  onClose,
  onOpenProfile,
}: ConnectionListModalProps) {
  const { t, formatNumber } = useLanguage();
  const [query, setQuery] = useState('');

  if (!kind) return null;

  const titleMap: Record<ConnectionListKind, string> = {
    followers: t('followersLabel'),
    following: t('followingLabel'),
    friends: t('friendsLabel'),
  };

  const filtered = users.filter((u) =>
    query.trim() ? u.displayName.toLowerCase().includes(query.trim().toLowerCase()) : true,
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#111f33] rounded-2xl border border-slate-200 dark:border-[#1c2c42] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-slate-100 dark:border-[#1c2c42] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {profileName} · {titleMap[kind]} ({formatNumber(users.length)})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('connPrivacyLabel')}:{' '}
                {visibility === 'public'
                  ? t('audiencePublic')
                  : visibility === 'friends'
                    ? t('audienceFriends')
                    : t('audienceOnlyMe')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!canView ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('connListHiddenTitle')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {visibility === 'friends' ? t('connListFriendsOnly') : t('connListPrivateOnly')}
            </p>
          </div>
        ) : (
          <>
            <div className="p-3 border-b border-slate-100 dark:border-[#1c2c42]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('searchPeoplePlaceholder')}
                  className="w-full min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  {t('connListEmpty')}
                </p>
              ) : (
                filtered.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile(u.uid);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left transition-colors"
                  >
                    <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {u.displayName}
                        </p>
                        {u.isVerified && <VerifiedBadge size="xs" variant={u.badgeType} />}
                      </div>
                      {u.city && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {u.city}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
