import React, { useEffect, useRef, useState } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import {
  Eye,
  Film,
  Heart,
  Link2,
  Megaphone,
  MessageCircle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { storage } from '../lib/firebase';
import {
  detectLinkInfo,
  extractYouTubeId,
  parseMentionSegments,
  toSafeHttpUrl,
} from '../lib/bangla';
import {
  appendMediaRetryParam,
  extractVideoMetadata,
  resolveTelegramMediaUrl,
  TELEGRAM_MAX_FILE_BYTES,
  TelegramBackupStatus,
  uploadMediaToTelegram,
} from '../lib/telegramMedia';
import { useLanguage } from '../lib/i18n';
import { AdCampaign, LIMITS, ShortComment, ShortVideo, UserProfile } from '../types/social';
import { UserAvatar, VerifiedBadge } from './Avatar';

const MAX_VIDEO_BYTES = TELEGRAM_MAX_FILE_BYTES; // 50 MB

interface ShortsViewProps {
  shorts: ShortVideo[];
  loading: boolean;
  likedShortIds: Record<string, boolean>;
  commentsByShort: Record<string, ShortComment[]>;
  usersMap?: Record<string, UserProfile>;
  currentUser: UserProfile;
  isAdmin: boolean;
  onCreateShort: (payload: {
    title: string;
    videoUrl: string;
    sourceType: 'upload' | 'youtube' | 'direct';
    mentions?: string[];
    telegramFileId?: string;
    telegramFileUniqueId?: string;
    telegramMessageId?: number;
    telegramMessageUrl?: string;
    telegramFileSize?: number;
    telegramBackupStatus?: TelegramBackupStatus;
  }) => Promise<void>;
  onToggleLike: (short: ShortVideo) => Promise<void>;
  onLoadComments: (shortId: string) => Promise<void>;
  onAddComment: (short: ShortVideo, text: string) => Promise<void>;
  onDeleteShort: (short: ShortVideo) => Promise<void>;
  onShareShort: (short: ShortVideo) => Promise<void>;
  onViewShort?: (short: ShortVideo) => void;
  onOpenProfile: (uid: string) => void;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, short: ShortVideo) => void;
  onReportCopyright?: (payload: {
    targetType: 'post' | 'short' | 'image';
    targetId: string;
    accusedUserId: string;
    accusedUserName: string;
    targetPreview: string;
    targetMediaUrl?: string;
  }) => void;
}

function ShortPlayerCard({
  short,
  authorProfile,
  liked,
  canDelete,
  onToggleLike,
  onOpenComments,
  onShare,
  onDelete,
  onViewShort,
  onOpenProfile,
  sponsoredAd = null,
  onAdEvent,
  onReportCopyright,
  isOwner = false,
}: {
  short: ShortVideo;
  authorProfile?: UserProfile;
  liked: boolean;
  canDelete: boolean;
  onToggleLike: () => Promise<void>;
  onOpenComments: () => Promise<void>;
  onShare: () => Promise<void>;
  onDelete: () => Promise<void>;
  onViewShort?: (short: ShortVideo) => void;
  onOpenProfile: (uid: string) => void;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, short: ShortVideo) => void;
  onReportCopyright?: ShortsViewProps['onReportCopyright'];
  isOwner?: boolean;
}) {
  const { t, formatNumber, formatTime, language } = useLanguage();
  const isBn = language === 'bn';
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    onViewShort?.(short);
  }, [short.id]);

  const ytId = short.sourceType === 'youtube' ? extractYouTubeId(short.videoUrl) : '';
  const resolvedVideo = resolveTelegramMediaUrl(short.videoUrl, short.telegramFileId, {
    id: short.id,
    kind: 'short',
  });
  const baseSafeSrc = resolvedVideo.url ? toSafeHttpUrl(resolvedVideo.url) : '';
  const safeSrc = appendMediaRetryParam(baseSafeSrc, retryNonce);
  const posterPhoto = authorProfile?.photoUrl || short.authorPhoto || '';
  const viewCount = Number(short.viewCount || 0);
  const titleSegments = parseMentionSegments(short.title);

  useEffect(() => {
    setVideoError(false);
    setRetryNonce(0);
  }, [short.id, baseSafeSrc]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    const next = !muted;
    vid.muted = next;
    setMuted(next);
  };

  return (
    <article className="max-w-[380px] mx-auto w-full rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 shadow-sm relative aspect-[9/16]">
      {ytId ? (
        <iframe
          src={`https://www.youtube.com/embed/${ytId}?playsinline=1&rel=0`}
          title={short.title || (isBn ? `${short.authorName}-এর শর্টস` : `${short.authorName}'s Short`)}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : videoError || !safeSrc ? (
        <div className="w-full h-full relative flex flex-col items-center justify-center p-6 text-center text-white/90 space-y-3 overflow-hidden">
          {posterPhoto && (
            <img
              src={posterPhoto}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md scale-110 pointer-events-none"
            />
          )}
          <div className="relative z-10 flex flex-col items-center space-y-2.5">
            <Film className="w-10 h-10 text-blue-400" />
            <p className="text-sm font-semibold">{t('shortLoadFail')}</p>
            <p className="text-xs text-white/70 max-w-[240px]">
              {resolvedVideo.isLegacyExpired
                ? isBn
                  ? 'পুরোনো ভিডিও লিংকটির মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় আপলোড করুন।'
                  : 'This legacy video link expired. Please re-upload it to restore playback.'
                : t('shortLoadFailHint')}
            </p>
            {!resolvedVideo.isLegacyExpired && baseSafeSrc && (
              <button
                type="button"
                onClick={() => {
                  setVideoError(false);
                  setRetryNonce((n) => n + 1);
                }}
                className="mt-1 inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          onClick={togglePlay}
          className="w-full h-full relative cursor-pointer select-none"
        >
          <video
            key={`${short.id}_${retryNonce}`}
            ref={videoRef}
            src={safeSrc}
            playsInline
            loop
            muted={muted}
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={(e) => {
              const mediaErr = e.currentTarget.error;
              console.error('[ShortsReelCard] Video playback failed', {
                shortId: short.id,
                fileId: short.telegramFileId || '',
                src: safeSrc,
                mediaErrorCode: mediaErr?.code ?? null,
                mediaErrorMessage: mediaErr?.message || 'Unable to load video stream',
              });
              setVideoError(true);
            }}
            className="w-full h-full object-cover"
          />

          {/* Center play badge when paused */}
          {!playing && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
              <div className="w-14 h-14 rounded-full bg-white/90 text-blue-700 flex items-center justify-center shadow-lg">
                <Play className="w-6 h-6 ml-0.5 fill-current" />
              </div>
            </div>
          )}

          {/* Top Controls: Play/Pause & Mute */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              aria-label={playing ? (isBn ? 'বিরতি দিন' : 'Pause') : (isBn ? 'চালান' : 'Play')}
              className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/70"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? (isBn ? 'শব্দ চালু করুন' : 'Unmute') : (isBn ? 'শব্দ বন্ধ করুন' : 'Mute')}
              className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/70"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Gradient Info Overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-black/85 via-black/45 to-transparent" />

      {/* Bottom-left Author & Title */}
      <div className="absolute bottom-4 left-4 right-20 text-white space-y-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={() => onOpenProfile(short.authorId)}
          className="flex items-center gap-2 text-left group"
        >
          <UserAvatar
            name={authorProfile?.displayName || short.authorName}
            photoUrl={authorProfile?.photoUrl || short.authorPhoto}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="text-sm font-bold text-white group-hover:underline truncate">
                {authorProfile?.displayName || short.authorName}
              </p>
              {authorProfile?.isVerified && <VerifiedBadge size="xs" />}
            </div>
            <p className="text-[11px] text-white/75 flex items-center gap-2 tabular-nums">
              <span>{formatTime(short.createdAtMs)}</span>
              {viewCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Eye className="w-3 h-3" />
                  {formatNumber(viewCount)}
                </span>
              )}
            </p>
          </div>
        </button>
        {short.title && (
          <p className="text-xs sm:text-sm text-white/95 line-clamp-2 leading-snug">
            {titleSegments.map((seg, i) =>
              seg.type === 'mention' ? (
                <span
                  key={i}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenProfile(seg.userId);
                  }}
                  className="font-semibold text-blue-300 hover:underline cursor-pointer"
                >
                  @{seg.displayName}
                </span>
              ) : (
                <React.Fragment key={i}>{seg.text}</React.Fragment>
              ),
            )}
          </p>
        )}
        {authorProfile?.monetizationStatus === 'approved' && sponsoredAd && (
          <button
            type="button"
            onClick={() => onAdEvent?.(sponsoredAd, short)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-blue-600/90 hover:bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white"
          >
            <Megaphone className="w-3 h-3" />
            <span className="truncate max-w-[180px]">{sponsoredAd.title}</span>
          </button>
        )}
      </div>

      {/* Bottom-right Vertical Action Rail */}
      <div className="absolute bottom-4 right-3 flex flex-col items-center gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleLike}
          className="flex flex-col items-center gap-1 text-white"
        >
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-xs transition-colors ${
              liked ? 'bg-rose-600 text-white' : 'bg-black/50 hover:bg-black/70 text-white'
            }`}
          >
            <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
          </span>
          <span className="text-[11px] font-semibold tabular-nums">
            {formatNumber(short.likeCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          className="flex flex-col items-center gap-1 text-white"
        >
          <span className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-xs flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold tabular-nums">
            {formatNumber(short.commentCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={onShare}
          className="flex flex-col items-center gap-1 text-white"
        >
          <span className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-xs flex items-center justify-center">
            <Share2 className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold tabular-nums">
            {formatNumber(short.shareCount)}
          </span>
        </button>

        {!isOwner && onReportCopyright && (
          <button
            type="button"
            onClick={() =>
              onReportCopyright({
                targetType: 'short',
                targetId: short.id,
                accusedUserId: short.authorId,
                accusedUserName: authorProfile?.displayName || short.authorName,
                targetPreview: short.title || 'Short video',
                targetMediaUrl: short.videoUrl,
              })
            }
            aria-label={t('reportCopyrightBtn')}
            title={t('reportCopyrightBtn')}
            className="w-11 h-11 rounded-full bg-black/50 hover:bg-rose-600 text-white backdrop-blur-xs flex items-center justify-center transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
          </button>
        )}

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={t('delete')}
            className="w-11 h-11 rounded-full bg-black/50 hover:bg-rose-600 text-white backdrop-blur-xs flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
}

export function ShortCommentsModal({
  short,
  comments,
  loading,
  currentUser,
  onClose,
  onAddComment,
}: {
  short: ShortVideo | null;
  comments: ShortComment[];
  loading: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onAddComment: (short: ShortVideo, text: string) => Promise<void>;
}) {
  const { t, formatNumber, formatTime } = useLanguage();
  const [commentInput, setCommentInput] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  if (!short) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isBlocked) return;
    const clean = commentInput.trim().slice(0, LIMITS.COMMENT_TEXT_MAX);
    if (!clean) return;
    setCommentSubmitting(true);
    try {
      await onAddComment(short, clean);
      setCommentInput('');
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('shortCommentsTitle', { count: formatNumber(short.commentCount) })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">{t('shortCommentsLoading')}</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              {t('noCommentsYet')}
            </p>
          ) : (
            comments.map((cmt) => (
              <div key={cmt.id} className="flex items-start gap-2.5">
                <UserAvatar name={cmt.authorName} photoUrl={cmt.authorPhoto} size="xs" />
                <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 rounded-2xl px-3.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {cmt.authorName}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatTime(cmt.createdAtMs)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5 break-words">{cmt.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {!currentUser.isBlocked && (
          <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              maxLength={LIMITS.COMMENT_TEXT_MAX}
              placeholder={t('writeCommentPlaceholder')}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={commentSubmitting || !commentInput.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {t('sendBtn')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FeedShortCard({
  short,
  authorProfile,
  liked,
  canDelete,
  onToggleLike,
  onOpenComments,
  onShare,
  onDelete,
  onViewShort,
  onOpenProfile,
  onOpenShortsTab,
  sponsoredAd = null,
  onAdEvent,
}: {
  short: ShortVideo;
  authorProfile?: UserProfile;
  liked: boolean;
  canDelete: boolean;
  onToggleLike: () => Promise<void>;
  onOpenComments: () => Promise<void>;
  onShare: () => Promise<void>;
  onDelete: () => Promise<void>;
  onViewShort?: (short: ShortVideo) => void;
  onOpenProfile: (uid: string) => void;
  onOpenShortsTab?: () => void;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, short: ShortVideo) => void;
}) {
  const { t, formatNumber, formatTime, language } = useLanguage();
  const isBn = language === 'bn';
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    onViewShort?.(short);
  }, [short.id]);

  const ytId = short.sourceType === 'youtube' ? extractYouTubeId(short.videoUrl) : '';
  const resolvedVideo = resolveTelegramMediaUrl(short.videoUrl, short.telegramFileId, {
    id: short.id,
    kind: 'short',
  });
  const baseSafeSrc = resolvedVideo.url ? toSafeHttpUrl(resolvedVideo.url) : '';
  const safeSrc = appendMediaRetryParam(baseSafeSrc, retryNonce);
  const posterPhoto = authorProfile?.photoUrl || short.authorPhoto || '';
  const viewCount = Number(short.viewCount || 0);
  const titleSegments = parseMentionSegments(short.title);

  useEffect(() => {
    setVideoError(false);
    setRetryNonce(0);
  }, [short.id, baseSafeSrc]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    const next = !muted;
    vid.muted = next;
    setMuted(next);
  };

  return (
    <article className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(short.authorId)}
            className="shrink-0 rounded-full"
          >
            <UserAvatar
              name={authorProfile?.displayName || short.authorName}
              photoUrl={authorProfile?.photoUrl || short.authorPhoto}
              size="md"
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(short.authorId)}
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate text-left"
              >
                {authorProfile?.displayName || short.authorName}
              </button>
              {authorProfile?.isVerified && <VerifiedBadge size="xs" />}
              <span aria-hidden="true" className="text-slate-400">·</span>
              <button
                type="button"
                onClick={onOpenShortsTab}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <Film className="w-3.5 h-3.5" />
                <span>{t('shortFeedLabel')}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 tabular-nums">
              <span>{formatTime(short.createdAtMs)}</span>
              {viewCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  · <Eye className="w-3.5 h-3.5" /> {formatNumber(viewCount)} {t('viewCountLabel')}
                </span>
              )}
            </p>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={t('delete')}
            className="min-w-[40px] min-h-[40px] rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {short.title && (
        <p className="text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed">
          {titleSegments.map((seg, i) =>
            seg.type === 'mention' ? (
              <button
                key={i}
                type="button"
                onClick={() => onOpenProfile(seg.userId)}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline"
              >
                @{seg.displayName}
              </button>
            ) : (
              <React.Fragment key={i}>{seg.text}</React.Fragment>
            ),
          )}
        </p>
      )}

      {/* Compact 9:16 Player Frame */}
      <div className="max-w-[300px] sm:max-w-[320px] mx-auto w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 relative aspect-[9/16]">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?playsinline=1&rel=0`}
            title={short.title || (isBn ? `${short.authorName}-এর শর্টস` : `${short.authorName}'s Short`)}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : videoError || !safeSrc ? (
          <div className="w-full h-full relative flex flex-col items-center justify-center p-5 text-center text-white/90 space-y-2.5 overflow-hidden">
            {posterPhoto && (
              <img
                src={posterPhoto}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-20 blur-md scale-110 pointer-events-none"
              />
            )}
            <div className="relative z-10 flex flex-col items-center space-y-2">
              <Film className="w-9 h-9 text-blue-400" />
              <p className="text-sm font-semibold">{t('shortLoadFail')}</p>
              <p className="text-xs text-white/70 max-w-[220px]">
                {resolvedVideo.isLegacyExpired
                  ? isBn
                    ? 'পুরোনো ভিডিও লিংকটির মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় আপলোড করুন।'
                    : 'This legacy video link expired. Please re-upload it.'
                  : t('shortLoadFailHint')}
              </p>
              {!resolvedVideo.isLegacyExpired && baseSafeSrc && (
                <button
                  type="button"
                  onClick={() => {
                    setVideoError(false);
                    setRetryNonce((n) => n + 1);
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div onClick={togglePlay} className="w-full h-full relative cursor-pointer select-none">
            <video
              key={`${short.id}_${retryNonce}`}
              ref={videoRef}
              src={safeSrc}
              playsInline
              loop
              muted={muted}
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={(e) => {
                const mediaErr = e.currentTarget.error;
                console.error('[ShortFeedCard] Video playback failed', {
                  shortId: short.id,
                  fileId: short.telegramFileId || '',
                  src: safeSrc,
                  mediaErrorCode: mediaErr?.code ?? null,
                  mediaErrorMessage: mediaErr?.message || 'Unable to load video stream',
                });
                setVideoError(true);
              }}
              className="w-full h-full object-cover"
            />
            {!playing && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
                <div className="w-12 h-12 rounded-full bg-white/90 text-blue-700 flex items-center justify-center shadow-lg">
                  <Play className="w-5 h-5 ml-0.5 fill-current" />
                </div>
              </div>
            )}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                className="min-w-[38px] min-h-[38px] rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="min-w-[38px] min-h-[38px] rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Monetization Sponsored In-Content Ad (50/50 Revenue Share) */}
      {authorProfile?.monetizationStatus === 'approved' && sponsoredAd && (
        <div className="rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/25 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                {t('shortSponsoredRevenueTag')}
              </p>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {sponsoredAd.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onAdEvent?.(sponsoredAd, short)}
            className="min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0 whitespace-nowrap"
          >
            {sponsoredAd.ctaLabel || t('detailsLabel')}
          </button>
        </div>
      )}

      {/* Action Bar */}
      <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1 sm:gap-2 tabular-nums">
        <button
          type="button"
          onClick={onToggleLike}
          className={`flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            liked ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          <span>{t('like')} ({formatNumber(short.likeCount)})</span>
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          className="flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t('comment')} ({formatNumber(short.commentCount)})</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          className="flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4" />
          <span>{t('share')}</span>
        </button>
      </div>
    </article>
  );
}

export function ShortsView({
  shorts,
  loading,
  likedShortIds,
  commentsByShort,
  usersMap,
  currentUser,
  isAdmin,
  onCreateShort,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onDeleteShort,
  onShareShort,
  onViewShort,
  onOpenProfile,
  sponsoredAd = null,
  onAdEvent,
  onReportCopyright,
}: ShortsViewProps) {
  const { t, formatNumber, language } = useLanguage();
  const isBn = language === 'bn';
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sourceMode, setSourceMode] = useState<'url' | 'file'>('url');
  const [title, setTitle] = useState('');
  const [rawUrl, setRawUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [activeCommentShort, setActiveCommentShort] = useState<ShortVideo | null>(null);
  const [commentLoading, setCommentLoading] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (!file.type.startsWith('video/')) {
      setUploadError(
        isBn
          ? 'অনুগ্রহ করে একটি বৈধ ভিডিও ফাইল (MP4, WebM ইত্যাদি) নির্বাচন করুন।'
          : 'Please select a valid video file (MP4, WebM, etc.).',
      );
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setUploadError(
        isBn
          ? 'ভিডিও ফাইলের আকার সর্বোচ্চ ৫০ মেগাবাইটের মধ্যে হতে হবে।'
          : 'Video file size must be within 50 MB.',
      );
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isBlocked) {
      setUploadError(
        isBn
          ? 'সীমাবদ্ধ অ্যাকাউন্ট থেকে শর্টস আপলোড করা যাবে না।'
          : 'Blocked accounts cannot upload Shorts.',
      );
      return;
    }

    const cleanTitle = title.trim().slice(0, LIMITS.SHORT_TITLE_MAX);
    setUploadError('');

    if (sourceMode === 'file') {
      if (!selectedFile) {
        setUploadError(isBn ? 'অনুগ্রহ করে একটি ভিডিও ফাইল নির্বাচন করুন।' : 'Please select a video file.');
        return;
      }
      setSubmitting(true);
      setUploadProgress(5);
      try {
        const { duration, thumbnailFile } = await extractVideoMetadata(selectedFile);
        const tgRes = await uploadMediaToTelegram({
          file: selectedFile,
          mediaType: 'short',
          username: currentUser.displayName,
          postId: 'pending',
          duration,
          thumbnailFile,
          onProgress: (pct) => setUploadProgress(pct),
        });

        await onCreateShort({
          title: cleanTitle,
          videoUrl: tgRes.proxyUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
          sourceType: 'upload',
          telegramFileId: tgRes.fileId,
          telegramFileUniqueId: tgRes.fileUniqueId,
          telegramMessageId: tgRes.messageId,
          telegramMessageUrl: tgRes.messageUrl,
          telegramFileSize: tgRes.fileSize,
          telegramBackupStatus: 'synced',
        });

        setTitle('');
        setSelectedFile(null);
        setUploadProgress(0);
        setUploadOpen(false);
      } catch (err: unknown) {
        setUploadError(
          err instanceof Error
            ? err.message
            : isBn
              ? 'Telegram-এ ভিডিও আপলোড করা যায়নি। অনুগ্রহ করে সার্ভার কনফিগারেশন যাচাই করুন অথবা সরাসরি ভিডিও/YouTube লিঙ্ক ব্যবহার করুন।'
              : 'Could not upload video to Telegram. Please verify server configuration or use a direct video/YouTube link.',
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // URL mode
    const info = detectLinkInfo(rawUrl);
    if (!info.safeUrl) {
      setUploadError(
        isBn
          ? 'সঠিক YouTube Shorts বা সরাসরি ভিডিও (.mp4/.webm) লিঙ্ক দিন।'
          : 'Please enter a valid YouTube Shorts or direct video (.mp4/.webm) link.',
      );
      return;
    }

    const sourceType: 'youtube' | 'direct' = info.linkType === 'youtube' ? 'youtube' : 'direct';
    setSubmitting(true);
    try {
      await onCreateShort({
        title: cleanTitle,
        videoUrl: info.safeUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
        sourceType,
      });
      setTitle('');
      setRawUrl('');
      setUploadOpen(false);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : isBn ? 'শর্টস প্রকাশ করা যায়নি।' : 'Could not publish Short.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openCommentsFor = async (short: ShortVideo) => {
    setActiveCommentShort(short);
    setCommentLoading(true);
    try {
      await onLoadComments(short.id);
    } finally {
      setCommentLoading(false);
    }
  };

  const activeComments = activeCommentShort ? commentsByShort[activeCommentShort.id] || [] : [];

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">{t('shortsTitle')}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('shortsSubtitle')}
          </p>
        </div>

        {!currentUser.isBlocked && (
          <button
            type="button"
            onClick={() => {
              setUploadError('');
              setUploadOpen(true);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t('uploadShortBtn')}</span>
          </button>
        )}
      </div>

      {/* Vertical Feed */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('shortsLoading')}
        </div>
      ) : shorts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2">
          <Film className="w-9 h-9 text-blue-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('noShortsYet')}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('shortsEmptyHint')}
          </p>
        </div>
      ) : (
        <div className="space-y-5 pb-4">
          {shorts.map((short) => (
            <ShortPlayerCard
              key={short.id}
              short={short}
              authorProfile={usersMap?.[short.authorId]}
              liked={Boolean(likedShortIds[short.id])}
              canDelete={short.authorId === currentUser.uid || isAdmin}
              onToggleLike={() => onToggleLike(short)}
              onOpenComments={() => openCommentsFor(short)}
              onShare={() => onShareShort(short)}
              onDelete={() => onDeleteShort(short)}
              onViewShort={onViewShort}
              onOpenProfile={onOpenProfile}
              sponsoredAd={sponsoredAd}
              onAdEvent={onAdEvent}
              isOwner={short.authorId === currentUser.uid}
              onReportCopyright={onReportCopyright}
            />
          ))}
        </div>
      )}

      {/* Upload Short Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleUploadSubmit}
            className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('uploadShortModalTitle')}</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label={t('close')}
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('url');
                  setUploadError('');
                }}
                className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                  sourceMode === 'url'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>{t('shortLinkTab')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('file');
                  setUploadError('');
                }}
                className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                  sourceMode === 'file'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{t('shortFileTab')}</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('shortCaptionLabel')}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={LIMITS.SHORT_TITLE_MAX}
                  placeholder={t('shortTitlePlaceholder')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              {sourceMode === 'url' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('shortVideoLinkLabel')}
                  </label>
                  <input
                    type="url"
                    value={rawUrl}
                    onChange={(e) => setRawUrl(e.target.value)}
                    maxLength={LIMITS.SHORT_VIDEO_URL_MAX}
                    placeholder={t('shortUrlPlaceholder')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full min-h-[88px] rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-50 p-4 flex flex-col items-center justify-center gap-1.5 text-blue-700 dark:text-blue-300 transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    <span className="text-xs font-semibold">
                      {selectedFile ? selectedFile.name : t('shortPickFileBtn')}
                    </span>
                  </button>

                  {submitting && uploadProgress > 0 && (
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 text-right tabular-nums">
                        {t('uploadingLabel')} {formatNumber(uploadProgress)}%
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {uploadError && (
              <p className="text-xs text-rose-600 font-medium leading-relaxed">{uploadError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setUploadOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? t('publishingLabel') : t('publishBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Short Comments Modal */}
      <ShortCommentsModal
        short={activeCommentShort}
        comments={activeComments}
        loading={commentLoading}
        currentUser={currentUser}
        onClose={() => setActiveCommentShort(null)}
        onAddComment={onAddComment}
      />
    </div>
  );
}
