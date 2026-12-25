import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Film,
  Gamepad2,
  Play,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Tv,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Post, ShortVideo, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { extractYouTubeId, toSafeHttpUrl } from '../lib/bangla';
import { appendMediaRetryParam, resolveTelegramMediaUrl } from '../lib/telegramMedia';
import { UserAvatar, UserBadges } from './Avatar';

interface WatchVideoViewProps {
  posts: Post[];
  shorts: ShortVideo[];
  usersMap: Record<string, UserProfile>;
  savedPostIds: string[];
  onToggleSavePost: (postId: string) => void;
  onViewPost: (postId: string) => void;
  onOpenShorts: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenCompose: () => void;
}

type WatchTab = 'for-you' | 'reels' | 'live' | 'gaming' | 'saved';

export function WatchVideoView({
  posts,
  shorts,
  usersMap,
  savedPostIds,
  onToggleSavePost,
  onViewPost,
  onOpenShorts,
  onOpenProfile,
  onOpenCompose,
}: WatchVideoViewProps) {
  const { language, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [tab, setTab] = useState<WatchTab>('for-you');
  const [query, setQuery] = useState('');
  const [autoplay, setAutoplay] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bm_watch_autoplay') !== '0';
    } catch {
      return true;
    }
  });
  const [muted, setMuted] = useState(true);
  const [quality, setQuality] = useState<'auto' | 'hd' | 'data_saver'>('auto');
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [retryNonces, setRetryNonces] = useState<Record<string, number>>({});

  const toggleAutoplay = () => {
    setAutoplay((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bm_watch_autoplay', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const videoPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.visibility === 'draft') return false;
      return (
        p.linkType === 'youtube' ||
        p.linkType === 'video' ||
        p.telegramMediaType === 'video' ||
        p.telegramMediaType === 'short' ||
        (p.linkUrl &&
          (/\.(mp4|webm|mov)(\?|$)/i.test(p.linkUrl) ||
            /^\/api\/telegram\/file\//.test(p.linkUrl.trim())))
      );
    });
  }, [posts]);

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videoPosts.filter((p) => {
      if (tab === 'saved' && !savedPostIds.includes(p.id)) return false;
      if (tab === 'live') {
        const txt = `${p.text} ${p.linkUrl}`.toLowerCase();
        if (!txt.includes('live') && !txt.includes('লাইভ')) return false;
      }
      if (tab === 'gaming') {
        const author = usersMap[p.authorId];
        const txt = `${p.text}`.toLowerCase();
        const isGaming =
          author?.badgeType === 'gaming' ||
          txt.includes('game') ||
          txt.includes('gaming') ||
          txt.includes('esports') ||
          txt.includes('গেম');
        if (!isGaming) return false;
      }
      if (!q) return true;
      return `${p.text} ${p.authorName}`.toLowerCase().includes(q);
    });
  }, [videoPosts, tab, savedPostIds, usersMap, query]);

  const filteredShorts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shorts;
    return shorts.filter((s) => `${s.title} ${s.authorName}`.toLowerCase().includes(q));
  }, [shorts, query]);

  const tabs: { id: WatchTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'for-you', label: isBn ? 'আপনার জন্য' : 'For You', icon: Tv },
    { id: 'reels', label: isBn ? 'রিলস / শর্টস' : 'Reels / Shorts', icon: Film },
    { id: 'live', label: isBn ? 'লাইভ' : 'Live', icon: Radio },
    { id: 'gaming', label: isBn ? 'গেমিং ভিডিও' : 'Gaming Videos', icon: Gamepad2 },
    { id: 'saved', label: isBn ? 'সেভ করা ভিডিও' : 'Saved Videos', icon: Bookmark },
  ];

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] flex items-center justify-center">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'ওয়াচ / ভিডিও ও লাইভ' : 'Watch / Video & Live'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'ভিডিও, রিলস, লাইভ স্ট্রিম এবং সেভ করা ভিডিও দেখুন'
                  : 'Explore videos, reels, live streams, shows, and saved videos'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCompose}
            className="min-h-[36px] px-4 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isBn ? 'ভিডিও পোস্ট করুন' : 'Share Video'}</span>
          </button>
        </div>

        {/* Search & Playback Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBn ? 'ভিডিও খুঁজুন...' : 'Search videos or creators...'}
              className="w-full h-9 rounded-xl bg-slate-100 dark:bg-[#142338] border border-slate-200 dark:border-[#1c2c42] pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <button
            type="button"
            onClick={toggleAutoplay}
            className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
              autoplay
                ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
            }`}
          >
            {isBn ? `অটোপ্লে: ${autoplay ? 'চালু' : 'বন্ধ'}` : `Autoplay: ${autoplay ? 'On' : 'Off'}`}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Unmute' : 'Mute'}
            className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-slate-700 dark:text-slate-200 flex items-center gap-1 text-xs font-semibold"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as 'auto' | 'hd' | 'data_saver')}
            aria-label={isBn ? 'ভিডিও কোয়ালিটি' : 'Video quality'}
            className="min-h-[36px] rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <option value="auto">{isBn ? 'কোয়ালিটি: অটো' : 'Quality: Auto'}</option>
            <option value="hd">{isBn ? 'কোয়ালিটি: HD' : 'Quality: HD'}</option>
            <option value="data_saver">{isBn ? 'ডেটা সেভার' : 'Data Saver'}</option>
          </select>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                    : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42] hover:bg-slate-100 dark:hover:bg-[#1b2e49]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shorts / Reels Grid */}
      {tab === 'reels' ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <span>
                {isBn
                  ? `রিলস ও শর্টস (${formatNumber(filteredShorts.length)})`
                  : `Reels & Shorts (${formatNumber(filteredShorts.length)})`}
              </span>
            </h2>
            <button
              type="button"
              onClick={onOpenShorts}
              className="text-xs font-semibold text-blue-600 dark:text-[#60a5fa] hover:underline"
            >
              {isBn ? 'ফুল স্ক্রিনে দেখুন' : 'Open Reels Feed'}
            </button>
          </div>
          {filteredShorts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              {isBn ? 'কোনো শর্ট ভিডিও পাওয়া যায়নি।' : 'No reels or shorts found yet.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredShorts.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={onOpenShorts}
                  className="group relative aspect-[9/14] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-[#1c2c42] text-left"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-fuchsia-950 flex items-center justify-center">
                    <Play className="w-9 h-9 text-white/80 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent space-y-0.5">
                    <p className="text-xs font-bold text-white line-clamp-2">{s.title}</p>
                    <p className="text-[11px] text-slate-300 truncate">{s.authorName}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredVideos.length === 0 ? (
            <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center space-y-2">
              <Tv className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {tab === 'saved'
                  ? isBn
                    ? 'কোনো সেভ করা ভিডিও নেই'
                    : 'No saved videos yet'
                  : tab === 'live'
                    ? isBn
                      ? 'এখন কোনো লাইভ ভিডিও চলছে না'
                      : 'No live videos right now'
                    : isBn
                      ? 'এখনো কোনো ভিডিও পোস্ট নেই'
                      : 'No video posts yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'YouTube বা সরাসরি ভিডিও লিংক দিয়ে প্রথম ভিডিও শেয়ার করুন।'
                  : 'Share a YouTube or direct video link post to appear in Watch.'}
              </p>
              <button
                type="button"
                onClick={onOpenShorts}
                className="mt-2 min-h-[36px] px-4 rounded-xl bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] text-xs font-semibold"
              >
                {isBn ? 'শর্টস ভিডিও দেখুন' : 'Browse Shorts / Reels'}
              </button>
            </div>
          ) : (
            filteredVideos.map((post) => {
              const author = usersMap[post.authorId];
              const isSaved = savedPostIds.includes(post.id);
              const resolvedVideo = resolveTelegramMediaUrl(
                post.linkUrl,
                post.telegramMediaType === 'video' || post.telegramMediaType === 'short'
                  ? post.telegramFileId
                  : undefined,
                { id: post.id, kind: 'watch_video' },
              );
              const baseSafeUrl = resolvedVideo.url ? toSafeHttpUrl(resolvedVideo.url) : '';
              const retryNonce = retryNonces[post.id] || 0;
              const safeUrl = appendMediaRetryParam(baseSafeUrl, retryNonce);
              const isVideoFailed = Boolean(failedVideos[post.id]);
              const ytId = post.linkType === 'youtube' ? extractYouTubeId(baseSafeUrl) : '';
              const ytEmbed = ytId ? `https://www.youtube.com/embed/${ytId}` : '';
              return (
                <article
                  key={post.id}
                  className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] overflow-hidden"
                >
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(post.authorId)}
                      className="flex items-center gap-2.5 min-w-0 text-left"
                    >
                      <UserAvatar
                        name={author?.displayName || post.authorName}
                        photoUrl={author?.photoUrl || post.authorPhoto}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1 truncate">
                          <span className="truncate">{author?.displayName || post.authorName}</span>
                          <UserBadges user={author} size="xs" />
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatTime(post.createdAtMs)} ·{' '}
                          {formatNumber(post.viewCount || 0)} {isBn ? 'ভিউ' : 'views'}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSavePost(post.id)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors ${
                        isSaved
                          ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                          : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isSaved ? (isBn ? 'সেভড' : 'Saved') : isBn ? 'সেভ' : 'Save'}</span>
                    </button>
                  </div>

                  {post.text && (
                    <p className="px-3.5 pb-2.5 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap line-clamp-3">
                      {post.text}
                    </p>
                  )}

                  <div className="bg-black aspect-video relative">
                    {ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        title={post.text || 'Video'}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : isVideoFailed || !safeUrl ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white/90 space-y-2.5">
                        <Film className="w-8 h-8 text-blue-400" />
                        <p className="text-xs sm:text-sm font-semibold">
                          {resolvedVideo.isLegacyExpired
                            ? isBn
                              ? 'পুরোনো ভিডিও লিংকটির মেয়াদ শেষ হয়েছে।'
                              : 'This legacy video link expired.'
                            : isBn
                              ? 'ভিডিও লোড করা যায়নি।'
                              : 'Unable to load video.'}
                        </p>
                        {!resolvedVideo.isLegacyExpired && baseSafeUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setFailedVideos((prev) => ({ ...prev, [post.id]: false }));
                              setRetryNonces((prev) => ({ ...prev, [post.id]: (prev[post.id] || 0) + 1 }));
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <video
                        key={`${post.id}_${retryNonce}`}
                        src={safeUrl}
                        controls
                        muted={muted}
                        autoPlay={false}
                        preload={quality === 'data_saver' ? 'none' : 'metadata'}
                        onError={(e) => {
                          const mediaErr = e.currentTarget.error;
                          console.error('[WatchVideoView] Video playback failed', {
                            postId: post.id,
                            fileId: post.telegramFileId || '',
                            src: safeUrl,
                            mediaErrorCode: mediaErr?.code ?? null,
                            mediaErrorMessage: mediaErr?.message || 'Unable to load video stream',
                          });
                          setFailedVideos((prev) => ({ ...prev, [post.id]: true }));
                        }}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>

                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {formatNumber(
                        (post.likeCount || 0) +
                          (post.loveCount || 0) +
                          (post.hahaCount || 0) +
                          (post.wowCount || 0) +
                          (post.sadCount || 0),
                      )}{' '}
                      {isBn ? 'রিয়েকশন' : 'reactions'} · {formatNumber(post.commentCount || 0)}{' '}
                      {isBn ? 'কমেন্ট' : 'comments'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewPost(post.id)}
                      className="font-semibold text-blue-600 dark:text-[#60a5fa] hover:underline"
                    >
                      {isBn ? 'বিস্তারিত দেখুন' : 'Open Post'}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
