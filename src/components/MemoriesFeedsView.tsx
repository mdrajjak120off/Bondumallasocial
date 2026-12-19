import React, { useMemo, useState } from 'react';
import { Clock, Compass, Flag, Layers, Sparkles, Star, Users } from 'lucide-react';
import { Post, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, UserBadges } from './Avatar';

interface MemoriesFeedsViewProps {
  mode: 'memories' | 'feeds';
  currentUser: UserProfile;
  posts: Post[];
  friendIds: string[];
  usersMap: Record<string, UserProfile>;
  onViewPost: (postId: string) => void;
  onOpenProfile: (uid: string) => void;
}

type FeedFilter = 'recent' | 'favorites' | 'friends' | 'pages' | 'groups';

export function MemoriesFeedsView({
  mode,
  currentUser,
  posts,
  friendIds,
  usersMap,
  onViewPost,
  onOpenProfile,
}: MemoriesFeedsViewProps) {
  const { language, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('recent');

  const memories = useMemo(() => {
    const now = new Date();
    const todayM = now.getMonth();
    const todayD = now.getDate();
    const mine = posts.filter((p) => p.authorId === currentUser.uid && p.visibility !== 'draft');
    const onThisDay = mine.filter((p) => {
      const d = new Date(p.createdAtMs);
      return d.getMonth() === todayM && d.getDate() === todayD && d.getFullYear() < now.getFullYear();
    });
    return onThisDay.length > 0 ? { exact: true, items: onThisDay } : { exact: false, items: mine.slice(0, 15) };
  }, [posts, currentUser.uid]);

  const filteredFeed = useMemo(() => {
    const list = posts.filter((p) => p.visibility === 'public');
    return list.filter((p) => {
      if (feedFilter === 'friends') return friendIds.includes(p.authorId);
      if (feedFilter === 'favorites') return Boolean(usersMap[p.authorId]?.isVerified);
      if (feedFilter === 'pages') return p.communityType === 'page';
      if (feedFilter === 'groups') return p.communityType === 'group';
      return true;
    });
  }, [posts, feedFilter, friendIds, usersMap]);

  if (mode === 'memories') {
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-500 dark:text-sky-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'স্মৃতিসমূহ (Memories)' : 'Memories · On This Day'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {memories.exact
                ? isBn
                  ? 'আগের বছরগুলোতে আজকের দিনে আপনার শেয়ার করা পোস্ট'
                  : 'Your posts from this exact day in previous years'
                : isBn
                  ? 'আপনার সাম্প্রতিক ও পুরোনো পোস্টগুলো ফিরে দেখুন'
                  : 'Look back at your recent and past moments'}
            </p>
          </div>
        </div>

        {memories.items.length === 0 ? (
          <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center space-y-2">
            <Sparkles className="w-9 h-9 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'এখনো কোনো স্মৃতি জমা হয়নি' : 'No memories yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'আপনি যখন পোস্ট করবেন, সেগুলো এখানে স্মৃতি হিসেবে সংরক্ষিত হবে।'
                : 'Posts you share will appear here as throwback memories.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {memories.items.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onViewPost(p.id)}
                className="w-full bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] hover:border-blue-500/40 p-4 text-left space-y-2 transition-colors"
              >
                <p className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                  {new Date(p.createdAtMs).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}{' '}
                  · {formatTime(p.createdAtMs)}
                </p>
                {p.text && (
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap line-clamp-4">
                    {p.text}
                  </p>
                )}
                {p.photoUrl && (
                  <img
                    src={p.photoUrl}
                    alt=""
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                    className="max-h-56 rounded-xl object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const tabs: { id: FeedFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'recent', label: isBn ? 'সাম্প্রতিক' : 'Most Recent', icon: Compass },
    { id: 'favorites', label: isBn ? 'ফেভারিট / ভেরিফায়েড' : 'Favorites', icon: Star },
    { id: 'friends', label: isBn ? 'বন্ধুরা' : 'Friends', icon: Users },
    { id: 'pages', label: isBn ? 'পেজ' : 'Pages', icon: Flag },
    { id: 'groups', label: isBn ? 'গ্রুপ' : 'Groups', icon: Layers },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'ফিডস এক্সপ্লোরার' : 'Feeds'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'সাম্প্রতিক, ফেভারিট, বন্ধু, পেজ ও গ্রুপের পোস্ট আলাদাভাবে দেখুন'
                : 'Browse Most Recent, Favorites, Friends, Pages, and Groups feeds'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFeedFilter(item.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border ${
                  feedFilter === item.id
                    ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                    : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredFeed.length === 0 ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {isBn ? 'এই ফিডে এখনো কোনো পোস্ট নেই।' : 'No posts in this feed category yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFeed.map((p) => {
            const author = usersMap[p.authorId];
            return (
              <div
                key={p.id}
                className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-2.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile(p.authorId)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <UserAvatar
                    name={author?.displayName || p.authorName}
                    photoUrl={author?.photoUrl || p.authorPhoto}
                    size="sm"
                  />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                      <span>{author?.displayName || p.authorName}</span>
                      <UserBadges user={author} size="xs" />
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatTime(p.createdAtMs)}
                      {p.communityName ? ` · ${p.communityName}` : ''}
                    </p>
                  </div>
                </button>
                {p.text && (
                  <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap line-clamp-4">
                    {p.text}
                  </p>
                )}
                {p.photoUrl && (
                  <img
                    src={p.photoUrl}
                    alt=""
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                    className="max-h-60 rounded-xl object-cover"
                  />
                )}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span>
                    {formatNumber(p.commentCount || 0)} {isBn ? 'কমেন্ট' : 'comments'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewPost(p.id)}
                    className="font-semibold text-blue-600 dark:text-[#60a5fa] hover:underline"
                  >
                    {isBn ? 'পোস্ট দেখুন' : 'View Post'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
