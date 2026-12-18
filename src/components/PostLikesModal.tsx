import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Loader2, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { PostReactionEntry, ReactionType, UserProfile } from '../types/social';
import { REACTION_CONFIG, REACTION_ORDER } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

interface ReactionRow extends PostReactionEntry {
  profile: UserProfile | null;
}

export function PostLikesModal({
  postId,
  usersMap,
  onClose,
  onOpenProfile,
}: {
  postId: string;
  usersMap: Map<string, UserProfile>;
  onClose: () => void;
  onOpenProfile: (uid: string) => void;
}) {
  const { t, formatNumber } = useLanguage();
  const [rows, setRows] = useState<ReactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | ReactionType>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);

    (async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'posts', postId, 'reactions'),
            orderBy('updatedAt', 'desc'),
            limit(200),
          ),
        );
        const entries: PostReactionEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            postId,
            userId: String(data.userId || d.id),
            type: (data.type as ReactionType) || 'like',
            createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
            updatedAtMs: data.updatedAt?.toMillis?.() || Date.now(),
          };
        });

        const missingIds = entries
          .map((e) => e.userId)
          .filter((uid) => uid && !usersMap.has(uid));

        const fetchedProfiles = new Map<string, UserProfile>();
        if (missingIds.length > 0) {
          await Promise.all(
            Array.from(new Set(missingIds)).slice(0, 30).map(async (uid) => {
              try {
                const uSnap = await getDoc(doc(db, 'users', uid));
                if (uSnap.exists()) {
                  const u = uSnap.data();
                  fetchedProfiles.set(uid, {
                    uid: u.uid || uid,
                    displayName: u.displayName || t('userBadge'),
                    nameLower: u.nameLower || '',
                    bio: u.bio || '',
                    city: u.city || '',
                    photoUrl: u.photoUrl || '',
                    coverUrl: u.coverUrl || '',
                    isBlocked: Boolean(u.isBlocked),
                    isSample: Boolean(u.isSample),
                    isVerified: Boolean(u.isVerified),
                    createdAtMs: u.createdAt?.toMillis?.() || Date.now(),
                    updatedAtMs: u.updatedAt?.toMillis?.() || Date.now(),
                  });
                }
              } catch {
                // ignore missing/blocked user
              }
            }),
          );
        }

        if (!active) return;
        setRows(
          entries.map((e) => ({
            ...e,
            profile: usersMap.get(e.userId) || fetchedProfiles.get(e.userId) || null,
          })),
        );
      } catch (err) {
        console.error('Failed to load post reactions list', err);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [postId, usersMap]);

  const countsByType = REACTION_ORDER.reduce(
    (acc, type) => {
      acc[type] = rows.filter((r) => r.type === type).length;
      return acc;
    },
    {} as Record<ReactionType, number>,
  );

  const visibleRows = filter === 'all' ? rows : rows.filter((r) => r.type === filter);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
            {t('likesListTitle')} ({formatNumber(rows.length)})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400"
            aria-label={t('close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter tabs */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {t('all')} ({formatNumber(rows.length)})
          </button>
          {REACTION_ORDER.filter((tType) => countsByType[tType] > 0).map((tType) => (
            <button
              key={tType}
              type="button"
              onClick={() => setFilter(tType)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors ${
                filter === tType
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>{REACTION_CONFIG[tType].emoji}</span>
              <span className="tabular-nums">{formatNumber(countsByType[tType])}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span className="text-sm">{t('loading')}</span>
            </div>
          ) : visibleRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('noReactionsYet')}
            </div>
          ) : (
            visibleRows.map((row) => {
              const name = row.profile?.displayName || t('userBadge');
              const city = row.profile?.city || '';
              const cfg = REACTION_CONFIG[row.type] || REACTION_CONFIG.like;
              return (
                <button
                  key={`${row.userId}_${row.type}`}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile(row.userId);
                  }}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <UserAvatar name={name} photoUrl={row.profile?.photoUrl} size="sm" />
                      <span
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[11px] shadow-xs"
                        title={cfg.label}
                      >
                        {cfg.emoji}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {name}
                        </span>
                        {row.profile?.isVerified && <VerifiedBadge size="xs" />}
                      </div>
                      {city && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{city}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400 shrink-0">
                    {t('navProfile')}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
