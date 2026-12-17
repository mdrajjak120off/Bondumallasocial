import React, { useRef, useState } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import {
  Film,
  Heart,
  Link2,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Share2,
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
  formatBanglaTime,
  makeSafeId,
  toBanglaDigits,
  toSafeHttpUrl,
} from '../lib/bangla';
import { LIMITS, ShortComment, ShortVideo, UserProfile } from '../types/social';
import { UserAvatar } from './Avatar';

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

interface ShortsViewProps {
  shorts: ShortVideo[];
  loading: boolean;
  likedShortIds: Record<string, boolean>;
  commentsByShort: Record<string, ShortComment[]>;
  currentUser: UserProfile;
  isAdmin: boolean;
  onCreateShort: (payload: {
    title: string;
    videoUrl: string;
    sourceType: 'upload' | 'youtube' | 'direct';
  }) => Promise<void>;
  onToggleLike: (short: ShortVideo) => Promise<void>;
  onLoadComments: (shortId: string) => Promise<void>;
  onAddComment: (short: ShortVideo, text: string) => Promise<void>;
  onDeleteShort: (short: ShortVideo) => Promise<void>;
  onShareShort: (short: ShortVideo) => Promise<void>;
  onOpenProfile: (uid: string) => void;
}

function ShortPlayerCard({
  short,
  liked,
  canDelete,
  onToggleLike,
  onOpenComments,
  onShare,
  onDelete,
  onOpenProfile,
}: {
  short: ShortVideo;
  liked: boolean;
  canDelete: boolean;
  onToggleLike: () => Promise<void>;
  onOpenComments: () => Promise<void>;
  onShare: () => Promise<void>;
  onDelete: () => Promise<void>;
  onOpenProfile: (uid: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const ytId = short.sourceType === 'youtube' ? extractYouTubeId(short.videoUrl) : '';
  const safeSrc = toSafeHttpUrl(short.videoUrl);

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
          title={short.title || `${short.authorName}-এর শর্টস`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : videoError || !safeSrc ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white/80 space-y-2">
          <Film className="w-10 h-10 text-blue-400" />
          <p className="text-sm font-semibold">ভিডিওটি লোড করা যায়নি</p>
          <p className="text-xs text-white/60">লিঙ্কটি সঠিক নাও হতে পারে অথবা প্লেব্যাক সমর্থিত নয়।</p>
        </div>
      ) : (
        <div
          onClick={togglePlay}
          className="w-full h-full relative cursor-pointer select-none"
        >
          <video
            ref={videoRef}
            src={safeSrc}
            playsInline
            loop
            muted={muted}
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setVideoError(true)}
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
              aria-label={playing ? 'বিরতি দিন' : 'চালান'}
              className="min-w-[40px] min-h-[40px] rounded-full bg-black/50 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/70"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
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
          <UserAvatar name={short.authorName} photoUrl={short.authorPhoto} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white group-hover:underline truncate">
              {short.authorName}
            </p>
            <p className="text-[11px] text-white/75">{formatBanglaTime(short.createdAtMs)}</p>
          </div>
        </button>
        {short.title && (
          <p className="text-xs sm:text-sm text-white/95 line-clamp-2 leading-snug">
            {short.title}
          </p>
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
            {toBanglaDigits(short.likeCount)}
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
            {toBanglaDigits(short.commentCount)}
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
            {toBanglaDigits(short.shareCount)}
          </span>
        </button>

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label="শর্টস মুছুন"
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
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-5 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            শর্টস মন্তব্য ({toBanglaDigits(short.commentCount)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <p className="text-xs text-slate-500 py-4 text-center">মন্তব্য লোড হচ্ছে...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন!
            </p>
          ) : (
            comments.map((cmt) => (
              <div key={cmt.id} className="flex items-start gap-2.5">
                <UserAvatar name={cmt.authorName} photoUrl={cmt.authorPhoto} size="xs" />
                <div className="flex-1 min-w-0 bg-slate-50 rounded-2xl px-3.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {cmt.authorName}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatBanglaTime(cmt.createdAtMs)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-0.5 break-words">{cmt.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {!currentUser.isBlocked && (
          <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              maxLength={LIMITS.COMMENT_TEXT_MAX}
              placeholder="একটি মন্তব্য লিখুন..."
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={commentSubmitting || !commentInput.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              পাঠান
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FeedShortCard({
  short,
  liked,
  canDelete,
  onToggleLike,
  onOpenComments,
  onShare,
  onDelete,
  onOpenProfile,
  onOpenShortsTab,
}: {
  short: ShortVideo;
  liked: boolean;
  canDelete: boolean;
  onToggleLike: () => Promise<void>;
  onOpenComments: () => Promise<void>;
  onShare: () => Promise<void>;
  onDelete: () => Promise<void>;
  onOpenProfile: (uid: string) => void;
  onOpenShortsTab?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const ytId = short.sourceType === 'youtube' ? extractYouTubeId(short.videoUrl) : '';
  const safeSrc = toSafeHttpUrl(short.videoUrl);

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
    <article className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(short.authorId)}
            className="shrink-0 rounded-full"
          >
            <UserAvatar name={short.authorName} photoUrl={short.authorPhoto} size="md" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(short.authorId)}
                className="text-sm font-semibold text-slate-900 hover:text-blue-700 truncate text-left"
              >
                {short.authorName}
              </button>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <button
                type="button"
                onClick={onOpenShortsTab}
                className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Short ভিডিও</span>
              </button>
            </div>
            <p className="text-xs text-slate-500">{formatBanglaTime(short.createdAtMs)}</p>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label="শর্টস মুছুন"
            className="min-w-[40px] min-h-[40px] rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {short.title && (
        <p className="text-[15px] text-slate-800 leading-relaxed">{short.title}</p>
      )}

      {/* Compact 9:16 Player Frame */}
      <div className="max-w-[300px] sm:max-w-[320px] mx-auto w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 relative aspect-[9/16]">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?playsinline=1&rel=0`}
            title={short.title || `${short.authorName}-এর শর্টস`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : videoError || !safeSrc ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white/80 space-y-2">
            <Film className="w-9 h-9 text-blue-400" />
            <p className="text-sm font-semibold">ভিডিওটি লোড করা যায়নি</p>
          </div>
        ) : (
          <div onClick={togglePlay} className="w-full h-full relative cursor-pointer select-none">
            <video
              ref={videoRef}
              src={safeSrc}
              playsInline
              loop
              muted={muted}
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => setVideoError(true)}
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
                aria-label={playing ? 'বিরতি দিন' : 'চালান'}
                className="min-w-[38px] min-h-[38px] rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                className="min-w-[38px] min-h-[38px] rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="pt-1.5 border-t border-slate-100 flex items-center gap-1 sm:gap-2 tabular-nums">
        <button
          type="button"
          onClick={onToggleLike}
          className={`flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            liked ? 'bg-rose-50 text-rose-600' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          <span>লাইক ({toBanglaDigits(short.likeCount)})</span>
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          className="flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>মন্তব্য ({toBanglaDigits(short.commentCount)})</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          className="flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4" />
          <span>শেয়ার করুন</span>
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
  currentUser,
  isAdmin,
  onCreateShort,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onDeleteShort,
  onShareShort,
  onOpenProfile,
}: ShortsViewProps) {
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
      setUploadError('অনুগ্রহ করে একটি বৈধ ভিডিও ফাইল (MP4, WebM ইত্যাদি) নির্বাচন করুন।');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setUploadError('ভিডিও ফাইলের আকার সর্বোচ্চ ২৫ মেগাবাইটের মধ্যে হতে হবে।');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isBlocked) {
      setUploadError('সীমাবদ্ধ অ্যাকাউন্ট থেকে শর্টস আপলোড করা যাবে না।');
      return;
    }

    const cleanTitle = title.trim().slice(0, LIMITS.SHORT_TITLE_MAX);
    setUploadError('');

    if (sourceMode === 'file') {
      if (!selectedFile) {
        setUploadError('অনুগ্রহ করে একটি ভিডিও ফাইল নির্বাচন করুন।');
        return;
      }
      setSubmitting(true);
      setUploadProgress(0);
      try {
        const safeFileName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
        const fileRefStorage = storageRef(
          storage,
          `shorts/${currentUser.uid}/${makeSafeId('vid')}_${safeFileName}`,
        );
        const task = uploadBytesResumable(fileRefStorage, selectedFile, {
          contentType: selectedFile.type || 'video/mp4',
        });

        const downloadUrl = await new Promise<string>((resolve, reject) => {
          task.on(
            'state_changed',
            (snap) => {
              const pct = snap.totalBytes
                ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
                : 0;
              setUploadProgress(pct);
            },
            (err) => reject(err),
            async () => {
              try {
                const url = await getDownloadURL(task.snapshot.ref);
                resolve(url);
              } catch (err) {
                reject(err);
              }
            },
          );
        });

        await onCreateShort({
          title: cleanTitle,
          videoUrl: downloadUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
          sourceType: 'upload',
        });

        setTitle('');
        setSelectedFile(null);
        setUploadProgress(0);
        setUploadOpen(false);
      } catch {
        setUploadError(
          'Firebase Storage-এ ভিডিও আপলোড করা যায়নি। অনুগ্রহ করে Storage চালু আছে কিনা দেখুন অথবা সরাসরি ভিডিও/YouTube লিঙ্ক ব্যবহার করুন।',
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // URL mode
    const info = detectLinkInfo(rawUrl);
    if (!info.safeUrl) {
      setUploadError('সঠিক YouTube Shorts বা সরাসরি ভিডিও (.mp4/.webm) লিঙ্ক দিন।');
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
      setUploadError(err instanceof Error ? err.message : 'শর্টস প্রকাশ করা যায়নি।');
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
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">শর্টস</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            সংক্ষিপ্ত উল্লম্ব ভিডিও দেখুন ও বন্ধুদের সাথে শেয়ার করুন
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
            <span>শর্টস আপলোড</span>
          </button>
        )}
      </div>

      {/* Vertical Feed */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
          শর্টস ভিডিও লোড হচ্ছে...
        </div>
      ) : shorts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Film className="w-9 h-9 text-blue-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">এখনো কোনো শর্টস ভিডিও নেই।</p>
          <p className="text-xs text-slate-500">
            &ldquo;শর্টস আপলোড&rdquo; বাটনে ক্লিক করে প্রথম শর্টস ভিডিওটি প্রকাশ করুন!
          </p>
        </div>
      ) : (
        <div className="space-y-5 pb-4">
          {shorts.map((short) => (
            <ShortPlayerCard
              key={short.id}
              short={short}
              liked={Boolean(likedShortIds[short.id])}
              canDelete={short.authorId === currentUser.uid || isAdmin}
              onToggleLike={() => onToggleLike(short)}
              onOpenComments={() => openCommentsFor(short)}
              onShare={() => onShareShort(short)}
              onDelete={() => onDeleteShort(short)}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      )}

      {/* Upload Short Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleUploadSubmit}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">নতুন শর্টস আপলোড করুন</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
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
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>ভিডিও / YouTube লিঙ্ক</span>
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
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>ফাইল আপলোড (২৫ MB)</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  শিরোনাম / ক্যাপশন
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={LIMITS.SHORT_TITLE_MAX}
                  placeholder="শর্টস ভিডিও সম্পর্কে সংক্ষেপে লিখুন..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              {sourceMode === 'url' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ভিডিও লিঙ্ক *
                  </label>
                  <input
                    type="url"
                    value={rawUrl}
                    onChange={(e) => setRawUrl(e.target.value)}
                    maxLength={LIMITS.SHORT_VIDEO_URL_MAX}
                    placeholder="https://youtube.com/shorts/... অথবা সরাসরি .mp4 লিঙ্ক"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
                    className="w-full min-h-[88px] rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 p-4 flex flex-col items-center justify-center gap-1.5 text-blue-700 transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    <span className="text-xs font-semibold">
                      {selectedFile
                        ? selectedFile.name
                        : 'ডিভাইস থেকে শর্টস ভিডিও নির্বাচন করুন (সর্বোচ্চ ২৫ মেগাবাইট)'}
                    </span>
                  </button>

                  {submitting && uploadProgress > 0 && (
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 text-right tabular-nums">
                        আপলোড হচ্ছে {toBanglaDigits(uploadProgress)}%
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
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'প্রকাশ হচ্ছে...' : 'প্রকাশ করুন'}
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
