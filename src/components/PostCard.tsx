import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Check,
  CornerDownRight,
  ExternalLink,
  Flag,
  Globe,
  Handshake,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Share2,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  CommentItem,
  LIMITS,
  ModerationRuleSettings,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import {
  detectLinkInfo,
  formatBanglaTime,
  REACTION_CONFIG,
  REACTION_ORDER,
  toBanglaDigits,
  toSafeHttpUrl,
} from '../lib/bangla';
import { UserAvatar } from './Avatar';

interface PostCardProps {
  post: Post;
  authorProfile?: UserProfile;
  currentUser: UserProfile;
  isAdmin: boolean;
  myReaction: ReactionType | null;
  comments: CommentItem[];
  onOpenProfile: (uid: string) => void;
  onReact: (post: Post, type: ReactionType) => Promise<void>;
  onEditPost: (post: Post, newText: string) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: Post, text: string, parentCommentId?: string) => Promise<void>;
  onEditComment: (postId: string, commentId: string, text: string) => Promise<void>;
  onDeleteComment: (post: Post, comment: CommentItem) => Promise<void>;
  onReport: (payload: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    postId: string;
    targetAuthorId: string;
    targetPreview: string;
  }) => void;
  onBlockUser: (targetUid: string, targetName: string) => Promise<void>;
  onShare: (post: Post) => void;
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
  highlighted?: boolean;
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
}

export function PostCard({
  post,
  authorProfile,
  currentUser,
  isAdmin,
  myReaction,
  comments,
  onOpenProfile,
  onReact,
  onEditPost,
  onDeletePost,
  onLoadComments,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onReport,
  onBlockUser,
  onShare,
  onOpenCommunity,
  highlighted = false,
  moderationRules,
  topFanIds = [],
}: PostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [editingPost, setEditingPost] = useState(false);
  const [editPostText, setEditPostText] = useState(post.text);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [showModeratedComments, setShowModeratedComments] = useState(false);
  const [busy, setBusy] = useState(false);

  const authorName = authorProfile?.displayName || post.authorName;
  const authorPhoto = authorProfile?.photoUrl || post.authorPhoto;
  const isOwner = post.authorId === currentUser.uid;
  const canDelete = isOwner || isAdmin;

  const totalReactions =
    post.likeCount + post.loveCount + post.hahaCount + post.wowCount + post.sadCount;

  const activeReactionTypes = REACTION_ORDER.filter((type) => {
    const map: Record<ReactionType, number> = {
      like: post.likeCount,
      love: post.loveCount,
      haha: post.hahaCount,
      wow: post.wowCount,
      sad: post.sadCount,
    };
    return map[type] > 0;
  });

  useEffect(() => {
    setEditPostText(post.text);
  }, [post.text]);

  const toggleComments = async () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next) {
      setLoadingComments(true);
      try {
        await onLoadComments(post.id);
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleSavePostEdit = async () => {
    const clean = editPostText.trim().slice(0, LIMITS.POST_TEXT_MAX);
    if (!clean && !post.photoUrl && !post.linkUrl && !post.sharedPost) return;
    setBusy(true);
    try {
      await onEditPost(post, clean);
      setEditingPost(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim().slice(0, LIMITS.COMMENT_TEXT_MAX);
    if (!clean || currentUser.isBlocked) return;
    setBusy(true);
    try {
      await onAddComment(post, clean, replyTo?.id || '');
      setCommentText('');
      setReplyTo(null);
      if (!commentsOpen) setCommentsOpen(true);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    const clean = editCommentText.trim().slice(0, LIMITS.COMMENT_TEXT_MAX);
    if (!clean) return;
    setBusy(true);
    try {
      await onEditComment(post.id, commentId, clean);
      setEditingCommentId(null);
    } finally {
      setBusy(false);
    }
  };

  const isCommentFlagged = (textValue: string) => {
    if (!moderationRules?.enabled) return false;
    const lower = textValue.toLowerCase();
    if (
      moderationRules.blockedWords.some(
        (w) => w.trim().length > 0 && lower.includes(w.trim().toLowerCase()),
      )
    ) {
      return true;
    }
    if (moderationRules.blockLinks && /(https?:\/\/|www\.)/i.test(textValue)) {
      return true;
    }
    if (moderationRules.hideSpam && /(.)\1{4,}/.test(textValue)) {
      return true;
    }
    return false;
  };

  const allTopLevelComments = comments.filter((c) => !c.parentCommentId);
  const hiddenModeratedCount = allTopLevelComments.filter((c) => isCommentFlagged(c.text)).length;
  const topLevelComments = showModeratedComments
    ? allTopLevelComments
    : allTopLevelComments.filter((c) => !isCommentFlagged(c.text));

  const repliesByParent = comments.reduce<Record<string, CommentItem[]>>((acc, item) => {
    if (item.parentCommentId) {
      if (!acc[item.parentCommentId]) acc[item.parentCommentId] = [];
      acc[item.parentCommentId].push(item);
    }
    return acc;
  }, {});

  const currentReactMeta = myReaction ? REACTION_CONFIG[myReaction] : null;
  const linkMeta = post.linkUrl ? detectLinkInfo(post.linkUrl) : null;
  const safeExternalUrl = linkMeta?.safeUrl || (post.linkUrl ? toSafeHttpUrl(post.linkUrl) : '');
  const shareCount = Number(post.shareCount || 0);

  return (
    <article
      id={`post-${post.id}`}
      className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-shadow ${
        highlighted ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200/80'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(post.authorId)}
            className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <UserAvatar name={authorName} photoUrl={authorPhoto} size="md" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(post.authorId)}
                className="text-sm font-semibold text-slate-900 hover:text-blue-700 transition-colors truncate block text-left"
              >
                {authorName}
              </button>
              {post.sharedPost && (
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Repeat2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>একটি পোস্ট শেয়ার করেছেন</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
              <Link
                to={`/post/${post.id}`}
                className="hover:text-blue-700 hover:underline transition-colors"
              >
                {formatBanglaTime(post.createdAtMs)}
              </Link>
              {authorProfile?.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{authorProfile.city}</span>
                </>
              )}
              {post.communityName && post.communityId && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCommunity?.(
                        post.communityId!,
                        post.communityType === 'group' || post.communityType === 'page'
                          ? post.communityType
                          : undefined,
                      )
                    }
                    className="font-semibold text-blue-700 hover:underline truncate"
                  >
                    {post.communityName}
                  </button>
                </>
              )}
              {post.isBranded && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                    <Handshake className="w-3 h-3" />
                    <span>
                      পেইড পার্টনারশিপ
                      {post.brandPartnerName ? ` (${post.brandPartnerName})` : ''}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="পোস্টের অপশন"
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center transition-colors"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 z-20 w-48 bg-white rounded-2xl border border-slate-200 shadow-lg py-1.5">
              <Link
                to={`/post/${post.id}`}
                onClick={() => setMenuOpen(false)}
                className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
              >
                <ExternalLink className="w-4 h-4 text-blue-600" />
                <span>পোস্ট বিস্তারিত দেখুন</span>
              </Link>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                >
                  <Pencil className="w-4 h-4 text-blue-600" />
                  <span>পোস্ট সম্পাদনা</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeletePost(post);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>পোস্ট মুছুন</span>
                </button>
              )}
              {!isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport({
                        targetType: 'post',
                        targetId: post.id,
                        postId: post.id,
                        targetAuthorId: post.authorId,
                        targetPreview: post.text.slice(0, 120) || 'ছবি পোস্ট',
                      });
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
                  >
                    <Flag className="w-4 h-4 text-amber-600" />
                    <span>রিপোর্ট করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onBlockUser(post.authorId, authorName);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                  >
                    <Ban className="w-4 h-4" />
                    <span>ব্যবহারকারীকে ব্লক করুন</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Body text or editor */}
      {editingPost ? (
        <div className="space-y-2.5">
          <textarea
            value={editPostText}
            onChange={(e) => setEditPostText(e.target.value)}
            maxLength={LIMITS.POST_TEXT_MAX}
            rows={3}
            className="w-full rounded-xl border border-blue-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingPost(false);
                setEditPostText(post.text);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>বাতিল</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSavePostEdit}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      ) : (
        post.text && (
          <p className="text-[15px] text-slate-800 leading-relaxed whitespace-pre-line">
            {post.text}
          </p>
        )
      )}

      {/* Optional Photo */}
      {post.photoUrl && !imgFailed && (
        <div className="rounded-xl overflow-hidden bg-slate-100 border border-slate-200/60">
          <img
            src={post.photoUrl}
            alt={`${authorName}-এর পোস্টের ছবি`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full max-h-[420px] object-cover"
          />
        </div>
      )}

      {/* Optional Link / YouTube / Direct Video Embed */}
      {safeExternalUrl && (
        linkMeta?.linkType === 'youtube' && linkMeta.youtubeId ? (
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video">
            <iframe
              src={`https://www.youtube.com/embed/${linkMeta.youtubeId}`}
              title={`${authorName}-এর শেয়ার করা YouTube ভিডিও`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : linkMeta?.linkType === 'video' ? (
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-black">
            <video
              src={safeExternalUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[420px]"
            />
          </div>
        ) : (
          <a
            href={safeExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/50 hover:border-blue-200 p-3.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wide truncate">
                    {linkMeta?.domain || 'ওয়েব লিঙ্ক'}
                  </p>
                  <p className="text-xs text-slate-600 truncate mt-0.5">{safeExternalUrl}</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
          </a>
        )
      )}

      {/* Optional Reposted / Shared Post Quote */}
      {post.sharedPost && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Repeat2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>{post.sharedPost.originalAuthor}</span>
          </div>
          {post.sharedPost.originalContent && (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {post.sharedPost.originalContent}
            </p>
          )}
          {post.sharedPost.originalPhotoUrl && (
            <div className="rounded-lg overflow-hidden border border-slate-200/70 bg-slate-100">
              <img
                src={post.sharedPost.originalPhotoUrl}
                alt={`${post.sharedPost.originalAuthor}-এর মূল পোস্টের ছবি`}
                referrerPolicy="no-referrer"
                className="w-full max-h-72 object-cover"
              />
            </div>
          )}
        </div>
      )}

      {/* Counts strip (unboxed zero-pill metadata) */}
      {(totalReactions > 0 || post.commentCount > 0 || shareCount > 0) && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pt-1 tabular-nums">
          <div className="flex items-center gap-1.5">
            {activeReactionTypes.length > 0 && (
              <span className="flex items-center -space-x-0.5">
                {activeReactionTypes.slice(0, 3).map((t) => (
                  <span key={t} className="text-sm leading-none">
                    {REACTION_CONFIG[t].emoji}
                  </span>
                ))}
              </span>
            )}
            <span>
              {totalReactions > 0 ? `${toBanglaDigits(totalReactions)}টি প্রতিক্রিয়া` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {post.commentCount > 0 && (
              <button
                type="button"
                onClick={toggleComments}
                className="hover:text-blue-700 transition-colors"
              >
                {toBanglaDigits(post.commentCount)}টি মন্তব্য
              </button>
            )}
            {shareCount > 0 && (
              <span>{toBanglaDigits(shareCount)}টি শেয়ার</span>
            )}
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="relative pt-1.5 border-t border-slate-100 flex items-center gap-1 sm:gap-2">
        <div className="relative flex-1">
          <button
            type="button"
            disabled={currentUser.isBlocked}
            onClick={() => setPickerOpen((prev) => !prev)}
            className={`w-full min-h-[44px] rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap ${
              currentReactMeta
                ? `${currentReactMeta.bgTint} ${currentReactMeta.textColor}`
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {currentReactMeta ? (
              <>
                <span className="text-base leading-none">{currentReactMeta.emoji}</span>
                <span>{currentReactMeta.label}</span>
              </>
            ) : (
              <>
                <ThumbsUp className="w-4 h-4" />
                <span>প্রতিক্রিয়া</span>
              </>
            )}
          </button>

          {pickerOpen && (
            <div className="absolute left-0 bottom-12 z-20 bg-white rounded-2xl border border-slate-200 shadow-lg p-1.5 flex items-center gap-1">
              {REACTION_ORDER.map((rType) => {
                const cfg = REACTION_CONFIG[rType];
                const selected = myReaction === rType;
                return (
                  <button
                    key={rType}
                    type="button"
                    onClick={async () => {
                      setPickerOpen(false);
                      await onReact(post, rType);
                    }}
                    className={`min-h-[44px] px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-transform hover:scale-105 ${
                      selected ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-lg leading-none">{cfg.emoji}</span>
                    <span className="text-[11px] font-medium text-slate-700 whitespace-nowrap">
                      {cfg.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleComments}
          className="flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>মন্তব্য</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(post)}
          className="flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4" />
          <span>শেয়ার করুন</span>
        </button>
      </div>

      {/* Comments & Replies */}
      {commentsOpen && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          {hiddenModeratedCount > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-xs text-amber-800">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>
                  মডারেশন অ্যাসিস্ট দ্বারা {toBanglaDigits(hiddenModeratedCount)}টি মন্তব্য লুকানো হয়েছে
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowModeratedComments((prev) => !prev)}
                className="font-semibold text-blue-700 hover:underline shrink-0"
              >
                {showModeratedComments ? 'আবার লুকান' : 'দেখুন'}
              </button>
            </div>
          )}
          {loadingComments ? (
            <p className="text-xs text-slate-500">মন্তব্য লোড হচ্ছে...</p>
          ) : topLevelComments.length === 0 ? (
            <p className="text-xs text-slate-500">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন!</p>
          ) : (
            <div className="space-y-3">
              {topLevelComments.map((comment) => {
                const replies = repliesByParent[comment.id] || [];
                const canEditC = comment.authorId === currentUser.uid;
                const canDeleteC = canEditC || isAdmin;
                const isTopFan = topFanIds.includes(comment.authorId);

                return (
                  <div key={comment.id} className="space-y-2">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(comment.authorId)}
                        className="shrink-0 mt-0.5"
                      >
                        <UserAvatar
                          name={comment.authorName}
                          photoUrl={comment.authorPhoto}
                          size="xs"
                        />
                      </button>
                      <div className="flex-1 min-w-0 bg-slate-50 rounded-2xl px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenProfile(comment.authorId)}
                              className="text-xs font-semibold text-slate-900 hover:text-blue-700 truncate"
                            >
                              {comment.authorName}
                            </button>
                            {isTopFan && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 shrink-0">
                                <Sparkles className="w-3 h-3" />
                                টপ ফ্যান
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {formatBanglaTime(comment.createdAtMs)}
                          </span>
                        </div>

                        {editingCommentId === comment.id ? (
                          <div className="mt-2 space-y-2">
                            <input
                              type="text"
                              value={editCommentText}
                              onChange={(e) => setEditCommentText(e.target.value)}
                              maxLength={LIMITS.COMMENT_TEXT_MAX}
                              className="w-full rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveCommentEdit(comment.id)}
                                className="text-xs font-semibold text-blue-600 hover:underline"
                              >
                                সংরক্ষণ
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                                className="text-xs text-slate-500 hover:underline"
                              >
                                বাতিল
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-700 mt-1 leading-relaxed break-words">
                            {comment.text}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-1.5 text-[11px] font-medium text-slate-500">
                          {!currentUser.isBlocked && (
                            <button
                              type="button"
                              onClick={() => setReplyTo(comment)}
                              className="hover:text-blue-700"
                            >
                              উত্তর দিন
                            </button>
                          )}
                          {canEditC && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(comment.id);
                                setEditCommentText(comment.text);
                              }}
                              className="hover:text-blue-700"
                            >
                              সম্পাদনা
                            </button>
                          )}
                          {canDeleteC && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(post, comment)}
                              className="hover:text-rose-600"
                            >
                              মুছুন
                            </button>
                          )}
                          {!canEditC && (
                            <button
                              type="button"
                              onClick={() =>
                                onReport({
                                  targetType: 'comment',
                                  targetId: comment.id,
                                  postId: post.id,
                                  targetAuthorId: comment.authorId,
                                  targetPreview: comment.text.slice(0, 120),
                                })
                              }
                              className="hover:text-amber-600"
                            >
                              রিপোর্ট
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Replies */}
                    {replies.length > 0 && (
                      <div className="pl-8 space-y-2">
                        {replies.map((reply) => {
                          const canEditR = reply.authorId === currentUser.uid;
                          const canDeleteR = canEditR || isAdmin;
                          return (
                            <div key={reply.id} className="flex items-start gap-2">
                              <CornerDownRight className="w-3.5 h-3.5 text-slate-400 mt-2 shrink-0" />
                              <button
                                type="button"
                                onClick={() => onOpenProfile(reply.authorId)}
                                className="shrink-0 mt-0.5"
                              >
                                <UserAvatar
                                  name={reply.authorName}
                                  photoUrl={reply.authorPhoto}
                                  size="xs"
                                />
                              </button>
                              <div className="flex-1 min-w-0 bg-blue-50/60 rounded-2xl px-3 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onOpenProfile(reply.authorId)}
                                    className="text-xs font-semibold text-slate-900 hover:text-blue-700 truncate"
                                  >
                                    {reply.authorName}
                                  </button>
                                  <span className="text-[11px] text-slate-400 shrink-0">
                                    {formatBanglaTime(reply.createdAtMs)}
                                  </span>
                                </div>
                                {editingCommentId === reply.id ? (
                                  <div className="mt-1.5 space-y-1.5">
                                    <input
                                      type="text"
                                      value={editCommentText}
                                      onChange={(e) => setEditCommentText(e.target.value)}
                                      maxLength={LIMITS.COMMENT_TEXT_MAX}
                                      className="w-full rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs"
                                    />
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveCommentEdit(reply.id)}
                                        className="text-xs font-semibold text-blue-600"
                                      >
                                        সংরক্ষণ
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingCommentId(null)}
                                        className="text-xs text-slate-500"
                                      >
                                        বাতিল
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-xs sm:text-sm text-slate-700 mt-0.5 break-words">
                                    {reply.text}
                                  </p>
                                )}
                                <div className="flex items-center gap-3 mt-1 text-[11px] font-medium text-slate-500">
                                  {canEditR && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCommentId(reply.id);
                                        setEditCommentText(reply.text);
                                      }}
                                      className="hover:text-blue-700"
                                    >
                                      সম্পাদনা
                                    </button>
                                  )}
                                  {canDeleteR && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteComment(post, reply)}
                                      className="hover:text-rose-600"
                                    >
                                      মুছুন
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!currentUser.isBlocked && (
            <form onSubmit={handleSubmitComment} className="space-y-2 pt-1">
              {replyTo && (
                <div className="flex items-center justify-between text-xs text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg">
                  <span>{replyTo.authorName}-এর মন্তব্যের উত্তর দিচ্ছেন</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    বাতিল
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <UserAvatar
                  name={currentUser.displayName}
                  photoUrl={currentUser.photoUrl}
                  size="xs"
                />
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={LIMITS.COMMENT_TEXT_MAX}
                  placeholder={replyTo ? 'আপনার উত্তর লিখুন...' : 'একটি মন্তব্য লিখুন...'}
                  className="flex-1 min-h-[42px] rounded-xl bg-slate-50 border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <button
                  type="submit"
                  disabled={busy || !commentText.trim()}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  পাঠান
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
