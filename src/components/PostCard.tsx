import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  Bookmark,
  Check,
  CornerDownRight,
  ExternalLink,
  Eye,
  Film,
  Flag,
  Globe,
  Handshake,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Repeat2,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  AdsControlConfig,
  CommentItem,
  LIMITS,
  ModerationRuleSettings,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import {
  detectLinkInfo,
  parseMentionSegments,
  REACTION_CONFIG,
  REACTION_ORDER,
  toSafeHttpUrl,
} from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { appendMediaRetryParam, resolveTelegramMediaUrl } from '../lib/telegramMedia';
import { FollowButton, isUserActive, UserAvatar, UserBadges } from './Avatar';
import { NetworkAdEventPayload, NetworkAdSlot } from './NetworkAdSlot';
import { YandexFeedAd } from './YandexAds';

interface PostCardProps {
  post: Post;
  authorProfile?: UserProfile;
  usersMap?: Record<string, UserProfile>;
  currentUser: UserProfile;
  isAdmin: boolean;
  canModerate?: boolean;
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
  onOpenLikesList?: (post: Post) => void;
  onViewPost?: (post: Post) => void;
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
  highlighted?: boolean;
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
  hideReactionCounts?: boolean;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
  isSaved?: boolean;
  onToggleSave?: (postId: string) => void;
  isFollowingAuthor?: boolean;
  onToggleFollow?: (targetUser: UserProfile) => Promise<void>;
  isFriendWithAuthor?: boolean;
  onUpdateCommentAudience?: (
    post: Post,
    audience: 'public' | 'friends' | 'mentioned',
  ) => Promise<void>;
  onReportCopyright?: (payload: {
    targetType: 'post' | 'short' | 'image';
    targetId: string;
    accusedUserId: string;
    accusedUserName: string;
    targetPreview: string;
    targetMediaUrl?: string;
  }) => void;
  adsControlConfig?: AdsControlConfig;
  isMonetizedPostEligible?: boolean;
  showMonetizedBannerSlot?: boolean;
  showMonetizedVideoSlot?: boolean;
  onTrackNetworkAdEvent?: (payload: NetworkAdEventPayload) => void;
}

export function PostCard({
  post,
  authorProfile,
  usersMap,
  currentUser,
  isAdmin,
  canModerate = false,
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
  onOpenLikesList,
  onViewPost,
  onOpenCommunity,
  highlighted = false,
  moderationRules,
  topFanIds = [],
  hideReactionCounts = false,
  sponsoredAd = null,
  onAdEvent,
  isSaved = false,
  onToggleSave,
  isFollowingAuthor = false,
  onToggleFollow,
  isFriendWithAuthor = false,
  onUpdateCommentAudience,
  onReportCopyright,
  adsControlConfig,
  isMonetizedPostEligible,
  showMonetizedBannerSlot = false,
  showMonetizedVideoSlot = false,
  onTrackNetworkAdEvent,
}: PostCardProps) {
  const { t, formatNumber, formatTime, language } = useLanguage();
  const isBn = language === 'bn';
  const reactionLabelMap: Record<ReactionType, string> = {
    like: t('reactionLike'),
    love: t('reactionLove'),
    haha: t('reactionHaha'),
    wow: t('reactionWow'),
    sad: t('reactionSad'),
  };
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
  const [sharedImgFailed, setSharedImgFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoRetryNonce, setVideoRetryNonce] = useState(0);
  const [showModeratedComments, setShowModeratedComments] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [post.photoUrl, post.telegramFileId]);

  useEffect(() => {
    setSharedImgFailed(false);
  }, [post.sharedPost?.originalPhotoUrl]);

  useEffect(() => {
    setVideoFailed(false);
    setVideoRetryNonce(0);
  }, [post.id, post.linkUrl, post.telegramFileId]);

  const resolvedAuthor = authorProfile || usersMap?.[post.authorId];
  const authorName = resolvedAuthor?.displayName || post.authorName;
  const authorPhoto = resolvedAuthor?.photoUrl || post.authorPhoto;
  const isOwner = post.authorId === currentUser.uid;
  const canDelete = isOwner || isAdmin || canModerate;

  const totalReactions =
    post.likeCount + post.loveCount + post.hahaCount + post.wowCount + post.sadCount;

  useEffect(() => {
    onViewPost?.(post);
  }, [post.id]);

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
  const resolvedPhoto = resolveTelegramMediaUrl(
    post.photoUrl,
    post.telegramMediaType === 'video' ? undefined : post.telegramFileId,
    { id: post.id, kind: 'post_image' },
  );
  const resolvedSharedPhoto = resolveTelegramMediaUrl(post.sharedPost?.originalPhotoUrl, undefined, {
    id: post.id,
    kind: 'shared_post_image',
  });
  const isTelegramVideoPost =
    post.telegramMediaType === 'video' || post.telegramMediaType === 'short';
  const resolvedVideo = resolveTelegramMediaUrl(
    post.linkUrl,
    isTelegramVideoPost ? post.telegramFileId : undefined,
    { id: post.id, kind: 'post_video' },
  );
  const rawLinkCandidate = resolvedVideo.url || (isTelegramVideoPost ? '' : post.linkUrl || '');
  const linkMeta = rawLinkCandidate ? detectLinkInfo(rawLinkCandidate) : null;
  const baseExternalUrl =
    linkMeta?.safeUrl || (rawLinkCandidate ? toSafeHttpUrl(rawLinkCandidate) : '');
  const safeExternalUrl =
    linkMeta?.linkType === 'video' || isTelegramVideoPost
      ? appendMediaRetryParam(baseExternalUrl, videoRetryNonce)
      : baseExternalUrl;
  const shouldRenderVideo =
    linkMeta?.linkType === 'video' || (isTelegramVideoPost && (Boolean(safeExternalUrl) || resolvedVideo.isLegacyExpired));
  const shareCount = Number(post.shareCount || 0);
  const viewCount = Number(post.viewCount || 0);
  const isMonetizedCreator = resolvedAuthor?.monetizationStatus === 'approved';
  const textSegments = parseMentionSegments(post.text);

  return (
    <article
      id={`post-${post.id}`}
      className={`bg-white dark:bg-[#0e1a2b] rounded-[14px] border p-4 sm:p-5 space-y-3.5 transition-shadow ${
        highlighted
          ? 'border-blue-500 ring-2 ring-blue-500/20'
          : 'border-slate-200 dark:border-[#1c2c42]'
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
            <UserAvatar
              name={authorName}
              photoUrl={authorPhoto}
              size="md"
              online={isUserActive(resolvedAuthor)}
              pictureGuard={Boolean(resolvedAuthor?.isPictureGuardOn)}
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(post.authorId)}
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors truncate block text-left"
              >
                {authorName}
              </button>
              <UserBadges user={resolvedAuthor} size="xs" />
              {!isOwner && onToggleFollow && resolvedAuthor && !resolvedAuthor.isBlocked && (
                <FollowButton
                  isFollowing={isFollowingAuthor}
                  compact
                  onToggle={() => onToggleFollow(resolvedAuthor)}
                />
              )}
              {post.sharedPost && (
                <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <Repeat2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>{t('share')}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              <Link
                to={`/post/${post.id}`}
                className="hover:text-blue-600 dark:hover:text-[#60a5fa] hover:underline transition-colors"
              >
                {formatTime(post.createdAtMs)}
              </Link>
              <span aria-hidden="true">·</span>
              <Globe className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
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
                      {t('brandedContentLabel')}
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
            aria-label={t('navMenu')}
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center transition-colors"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 z-20 w-52 bg-white dark:bg-[#111f33] rounded-2xl border border-slate-200 dark:border-[#1c2c42] shadow-xl py-1.5">
              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleSave(post.id);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#182a42] flex items-center gap-2.5"
                >
                  <Bookmark
                    className={`w-4 h-4 ${isSaved ? 'text-purple-500 fill-purple-500' : 'text-purple-400'}`}
                  />
                  <span>
                    {isSaved
                      ? isBn
                        ? 'আনসেভ করুন'
                        : 'Unsave post'
                      : isBn
                        ? 'পোস্ট সেভ করুন'
                        : 'Save post'}
                  </span>
                </button>
              )}
              <Link
                to={`/post/${post.id}`}
                onClick={() => setMenuOpen(false)}
                className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#182a42] flex items-center gap-2.5"
              >
                <ExternalLink className="w-4 h-4 text-blue-500" />
                <span>{t('viewDetailsBtn')}</span>
              </Link>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Pencil className="w-4 h-4 text-blue-600" />
                  <span>{t('editPostBtn')}</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeletePost(post);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t('deletePostBtn')}</span>
                </button>
              )}
              {isOwner && onUpdateCommentAudience && (
                <div className="px-3.5 py-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t('whoCanCommentPostMenu')}
                  </p>
                  <div className="flex gap-1">
                    {(['public', 'friends', 'mentioned'] as const).map((aud) => (
                      <button
                        key={aud}
                        type="button"
                        onClick={() => {
                          onUpdateCommentAudience(post, aud);
                          setMenuOpen(false);
                        }}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                          (post.commentAudience || 'public') === aud
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {aud === 'public'
                          ? t('audiencePublic')
                          : aud === 'friends'
                            ? t('audienceFriends')
                            : t('audienceMentionedShort')}
                      </button>
                    ))}
                  </div>
                </div>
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
                        targetPreview: post.text.slice(0, 120) || t('composeAddPhoto'),
                      });
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                  >
                    <Flag className="w-4 h-4 text-amber-600" />
                    <span>{t('reportPostBtn')}</span>
                  </button>
                  {onReportCopyright && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onReportCopyright({
                          targetType: post.photoUrl ? 'image' : 'post',
                          targetId: post.id,
                          accusedUserId: post.authorId,
                          accusedUserName: authorName,
                          targetPreview: post.text.slice(0, 140) || 'Image post',
                          targetMediaUrl: post.photoUrl || undefined,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>{t('reportCopyrightBtn')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onBlockUser(post.authorId, authorName);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5"
                  >
                    <Ban className="w-4 h-4" />
                    <span>{t('profileBlockUser')}</span>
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
            className="w-full rounded-xl border border-blue-300 dark:border-blue-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingPost(false);
                setEditPostText(post.text);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('cancel')}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSavePostEdit}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t('saveChanges')}</span>
            </button>
          </div>
        </div>
      ) : (
        post.text && (
          <p className="text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            {textSegments.map((seg, idx) =>
              seg.type === 'mention' ? (
                <button
                  key={`${seg.userId}_${idx}`}
                  type="button"
                  onClick={() => onOpenProfile(seg.userId)}
                  className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline"
                >
                  @{seg.displayName}
                </button>
              ) : (
                <React.Fragment key={idx}>{seg.text}</React.Fragment>
              ),
            )}
          </p>
        )
      )}

      {/* Optional Photo */}
      {resolvedPhoto.url && !imgFailed ? (
        <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
          <img
            src={resolvedPhoto.url}
            alt={isBn ? `${authorName}-এর পোস্টের ছবি` : `${authorName}'s post photo`}
            referrerPolicy="no-referrer"
            onError={() => {
              console.error('[PostCard] Image failed to load', {
                postId: post.id,
                fileId: post.telegramFileId || '',
                src: resolvedPhoto.url,
              });
              setImgFailed(true);
            }}
            className="w-full max-h-[420px] object-cover"
          />
        </div>
      ) : (resolvedPhoto.isLegacyExpired || (resolvedPhoto.url && imgFailed)) ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
          {resolvedPhoto.isLegacyExpired
            ? isBn
              ? 'পুরোনো ছবির লিংকটির মেয়াদ শেষ হয়েছে।'
              : 'This legacy photo link expired and is unavailable.'
            : isBn
              ? 'ছবিটি লোড করা যায়নি।'
              : 'Image could not be loaded.'}
        </div>
      ) : null}

      {/* Optional Link / YouTube / Direct Video Embed */}
      {(safeExternalUrl || shouldRenderVideo) && (
        linkMeta?.linkType === 'youtube' && linkMeta.youtubeId ? (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black aspect-video">
            <iframe
              src={`https://www.youtube.com/embed/${linkMeta.youtubeId}`}
              title={isBn ? `${authorName}-এর শেয়ার করা YouTube ভিডিও` : `${authorName}'s shared YouTube video`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : shouldRenderVideo ? (
          videoFailed || !safeExternalUrl ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 text-white/90 py-10 px-4 flex flex-col items-center justify-center text-center space-y-2.5">
              <Film className="w-8 h-8 text-blue-400" />
              <p className="text-sm font-semibold">
                {resolvedVideo.isLegacyExpired
                  ? isBn
                    ? 'পুরোনো ভিডিও লিংকটির মেয়াদ শেষ হয়েছে।'
                    : 'This legacy video link expired.'
                  : isBn
                    ? 'ভিডিও লোড করা যায়নি।'
                    : 'Unable to load video.'}
              </p>
              {!resolvedVideo.isLegacyExpired && baseExternalUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setVideoFailed(false);
                    setVideoRetryNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black">
              <video
                key={`${post.id}_${videoRetryNonce}`}
                src={safeExternalUrl}
                controls
                playsInline
                preload="metadata"
                onError={(e) => {
                  const mediaErr = e.currentTarget.error;
                  console.error('[PostCard] Video playback failed', {
                    postId: post.id,
                    fileId: post.telegramFileId || '',
                    src: safeExternalUrl,
                    mediaErrorCode: mediaErr?.code ?? null,
                    mediaErrorMessage: mediaErr?.message || 'Unable to load video stream',
                  });
                  setVideoFailed(true);
                }}
                className="w-full max-h-[420px]"
              />
            </div>
          )
        ) : (
          <a
            href={safeExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 hover:bg-blue-50/50 dark:hover:bg-slate-800 hover:border-blue-200 dark:hover:border-blue-800 p-3.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wide truncate">
                    {linkMeta?.domain || (isBn ? 'ওয়েব লিঙ্ক' : 'Web Link')}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">{safeExternalUrl}</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
          </a>
        )
      )}

      {/* Optional Reposted / Shared Post Quote */}
      {post.sharedPost && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <Repeat2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{post.sharedPost.originalAuthor}</span>
          </div>
          {post.sharedPost.originalContent && (
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {post.sharedPost.originalContent}
            </p>
          )}
          {resolvedSharedPhoto.url && !sharedImgFailed && (
            <div className="rounded-lg overflow-hidden border border-slate-200/70 dark:border-[#1c2c42] bg-slate-100 dark:bg-[#142338]">
              <img
                src={resolvedSharedPhoto.url}
                alt={isBn ? `${post.sharedPost.originalAuthor}-এর মূল পোস্টের ছবি` : `${post.sharedPost.originalAuthor}'s original post photo`}
                referrerPolicy="no-referrer"
                onError={() => setSharedImgFailed(true)}
                className="w-full max-h-72 object-cover"
              />
            </div>
          )}
        </div>
      )}

      {/* Counts strip (unboxed zero-pill metadata) */}
      {(totalReactions > 0 || post.commentCount > 0 || shareCount > 0 || viewCount > 0) && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
          <div className="flex items-center gap-1.5">
            {!hideReactionCounts && totalReactions > 0 && (
              <button
                type="button"
                onClick={() => onOpenLikesList?.(post)}
                className="flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-blue-400 hover:underline transition-colors"
              >
                {activeReactionTypes.length > 0 && (
                  <span className="flex items-center -space-x-0.5">
                    {activeReactionTypes.slice(0, 3).map((rType) => (
                      <span key={rType} className="text-sm leading-none">
                        {REACTION_CONFIG[rType].emoji}
                      </span>
                    ))}
                  </span>
                )}
                <span>{formatNumber(totalReactions)}</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            {viewCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-slate-400" />
                <span>{formatNumber(viewCount)} {t('viewCountLabel')}</span>
              </span>
            )}
            {post.commentCount > 0 && (
              <button
                type="button"
                onClick={toggleComments}
                className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
              >
                {formatNumber(post.commentCount)} {t('comment')}
              </button>
            )}
            {shareCount > 0 && <span>{formatNumber(shareCount)} {t('share')}</span>}
          </div>
        </div>
      )}

      {/* Monetized Account Ad Slots (only for approved monetized profiles/pages) */}
      {(isMonetizedPostEligible ?? isMonetizedCreator) && (
        <div className="space-y-2">
          {sponsoredAd && (
            <div className="rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/25 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                    {t('sponsoredLabel')} · {t('monetizationTab')}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {sponsoredAd.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAdEvent?.(sponsoredAd, post)}
                className="min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0 whitespace-nowrap"
              >
                {sponsoredAd.ctaLabel || t('viewDetailsBtn')}
              </button>
            </div>
          )}

          {adsControlConfig && showMonetizedBannerSlot && (
            <NetworkAdSlot
              config={adsControlConfig}
              placement="feedBanner"
              targetType={post.communityId && post.communityType === 'page' ? 'page' : 'profile'}
              targetId={post.communityId && post.communityType === 'page' ? post.communityId : post.authorId}
              contentId={post.id}
              compact
              onTrackEvent={onTrackNetworkAdEvent}
            />
          )}

          {adsControlConfig && showMonetizedVideoSlot && (
            <NetworkAdSlot
              config={adsControlConfig}
              placement="postVideo"
              targetType={post.communityId && post.communityType === 'page' ? 'page' : 'profile'}
              targetId={post.communityId && post.communityType === 'page' ? post.communityId : post.authorId}
              contentId={post.id}
              onTrackEvent={onTrackNetworkAdEvent}
            />
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="relative pt-1.5 border-t border-slate-100 dark:border-[#1c2c42] flex items-center gap-1 sm:gap-2">
        <div className="relative flex-1">
          <button
            type="button"
            disabled={currentUser.isBlocked}
            onClick={() => setPickerOpen((prev) => !prev)}
            className={`w-full min-h-[44px] rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap ${
              currentReactMeta
                ? `${currentReactMeta.bgTint} ${currentReactMeta.textColor}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {currentReactMeta && myReaction ? (
              <>
                <span className="text-base leading-none">{currentReactMeta.emoji}</span>
                <span>{reactionLabelMap[myReaction]}</span>
              </>
            ) : (
              <>
                <ThumbsUp className="w-4 h-4" />
                <span>{t('like')}</span>
              </>
            )}
          </button>

          {pickerOpen && (
            <div className="absolute left-0 bottom-12 z-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg p-1.5 flex items-center gap-1">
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
                      selected ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-lg leading-none">{cfg.emoji}</span>
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {reactionLabelMap[rType]}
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
          className="flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t('comment')}</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(post)}
          className="flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4" />
          <span>{t('share')}</span>
        </button>
      </div>

      {/* Comments & Replies */}
      {commentsOpen && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {hiddenModeratedCount > 0 && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isBn
                    ? `${formatNumber(hiddenModeratedCount)}টি কমেন্ট মডারেশনের কারণে লুকানো আছে`
                    : `${formatNumber(hiddenModeratedCount)} comment(s) hidden by moderation`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowModeratedComments((prev) => !prev)}
                className="font-semibold text-blue-700 dark:text-blue-400 hover:underline shrink-0"
              >
                {showModeratedComments ? t('close') : t('viewDetailsBtn')}
              </button>
            </div>
          )}
          {loadingComments ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('loading')}</p>
          ) : topLevelComments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('noCommentsYet')}</p>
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
                      <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 rounded-2xl px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenProfile(comment.authorId)}
                              className="text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate"
                            >
                              {comment.authorName}
                            </button>
                            {usersMap?.[comment.authorId] && (
                              <UserBadges user={usersMap[comment.authorId]} size="xs" />
                            )}
                            {isTopFan && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400 shrink-0">
                                <Sparkles className="w-3 h-3" />
                                {isBn ? 'টপ ফ্যান' : 'Top Fan'}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {formatTime(comment.createdAtMs)}
                          </span>
                        </div>

                        {editingCommentId === comment.id ? (
                          <div className="mt-2 space-y-2">
                            <input
                              type="text"
                              value={editCommentText}
                              onChange={(e) => setEditCommentText(e.target.value)}
                              maxLength={LIMITS.COMMENT_TEXT_MAX}
                              className="w-full rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveCommentEdit(comment.id)}
                                className="text-xs font-semibold text-blue-600 hover:underline"
                              >
                                {t('save')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                                className="text-xs text-slate-500 hover:underline"
                              >
                                {t('cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 leading-relaxed break-words">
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
                              {t('replyBtn')}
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
                              {t('edit')}
                            </button>
                          )}
                          {canDeleteC && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(post, comment)}
                              className="hover:text-rose-600"
                            >
                              {t('delete')}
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
                              {t('reportPostBtn')}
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
                              <div className="flex-1 min-w-0 bg-blue-50/60 dark:bg-slate-800/80 rounded-2xl px-3 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => onOpenProfile(reply.authorId)}
                                      className="text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate"
                                    >
                                      {reply.authorName}
                                    </button>
                                    {usersMap?.[reply.authorId] && (
                                      <UserBadges user={usersMap[reply.authorId]} size="xs" />
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-400 shrink-0">
                                    {formatTime(reply.createdAtMs)}
                                  </span>
                                </div>
                                {editingCommentId === reply.id ? (
                                  <div className="mt-1.5 space-y-1.5">
                                    <input
                                      type="text"
                                      value={editCommentText}
                                      onChange={(e) => setEditCommentText(e.target.value)}
                                      maxLength={LIMITS.COMMENT_TEXT_MAX}
                                      className="w-full rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100"
                                    />
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveCommentEdit(reply.id)}
                                        className="text-xs font-semibold text-blue-600"
                                      >
                                        {t('save')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingCommentId(null)}
                                        className="text-xs text-slate-500"
                                      >
                                        {t('cancel')}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-0.5 break-words">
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
                                      {t('edit')}
                                    </button>
                                  )}
                                  {canDeleteR && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteComment(post, reply)}
                                      className="hover:text-rose-600"
                                    >
                                      {t('delete')}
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

          {!isAdmin && (
            <YandexFeedAd variant="comments" slotId={post.id} isAdmin={isAdmin} />
          )}

          {!currentUser.isBlocked &&
            (() => {
              const effAud =
                post.commentAudience ||
                authorProfile?.settings?.publicContent?.publicPostComments ||
                'public';
              const isMentioned = Boolean(post.mentions?.includes(currentUser.uid));
              const canComment =
                isOwner ||
                isAdmin ||
                effAud === 'public' ||
                (effAud === 'friends' && isFriendWithAuthor) ||
                (effAud === 'mentioned' && isMentioned);
              if (!canComment) {
                return (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3 py-2 text-center">
                    {effAud === 'friends'
                      ? t('commentsFriendsOnlyNotice')
                      : t('commentsMentionedOnlyNotice')}
                  </p>
                );
              }
              return (
                <form onSubmit={handleSubmitComment} className="space-y-2 pt-1">
                  {replyTo && (
                    <div className="flex items-center justify-between text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-3 py-1.5 rounded-lg">
                      <span>{replyTo.authorName}</span>
                      <button
                        type="button"
                        onClick={() => setReplyTo(null)}
                        className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        {t('cancel')}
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
                      placeholder={replyTo ? t('replyPlaceholder') : t('writeCommentPlaceholder')}
                      className="flex-1 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                    <button
                      type="submit"
                      disabled={busy || !commentText.trim()}
                      className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      {t('sendBtn')}
                    </button>
                  </div>
                </form>
              );
            })()}
        </div>
      )}
    </article>
  );
}
