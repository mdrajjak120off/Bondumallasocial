import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BarChart3,
  Briefcase,
  Calendar,
  Camera,
  Check,
  Coins,
  ExternalLink,
  Film,
  Flag,
  Gift,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  Info,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  PlaySquare,
  Settings,
  ShieldCheck,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  CommentItem,
  Friendship,
  LIMITS,
  LinkedAccounts,
  ModerationRuleSettings,
  Post,
  ReactionType,
  ShortVideo,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl, toSafeHttpUrl } from '../lib/bangla';
import {
  compressImageToFile,
  uploadMediaToTelegram,
  validateTelegramFileSize,
} from '../lib/telegramMedia';
import { useLanguage } from '../lib/i18n';
import {
  CoverBanner,
  FollowButton,
  formatPresenceText,
  isUserActive,
  UserAvatar,
  UserBadges,
} from './Avatar';
import { PostCard } from './PostCard';
import { FeedShortCard } from './ShortsView';
import { ConnectionListKind, ConnectionListModal } from './ConnectionListModal';

interface ProfileViewProps {
  profile: UserProfile;
  currentUser: UserProfile;
  isAdmin: boolean;
  friendship?: Friendship;
  posts: Post[];
  shorts?: ShortVideo[];
  likedShortIds?: Record<string, boolean>;
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  onBack: () => void;
  onUpdateProfile: (updates: {
    displayName: string;
    bio: string;
    city: string;
    work?: string;
    education?: string;
    relationshipStatus?: string;
    photoUrl: string;
    coverUrl: string;
    photoTelegramFileId?: string;
    coverTelegramFileId?: string;
  }) => Promise<void>;
  onSendRequest: (target: UserProfile) => Promise<void>;
  onAcceptRequest: (friendship: Friendship) => Promise<void>;
  onRemoveFriendship: (friendship: Friendship) => Promise<void>;
  onOpenChat: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  onBlockUser: (uid: string, name: string) => Promise<void>;
  onReport: (payload: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    postId: string;
    targetAuthorId: string;
    targetPreview: string;
  }) => void;
  onReact: (post: Post, type: ReactionType) => Promise<void>;
  onEditPost: (post: Post, newText: string) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: Post, text: string, parentCommentId?: string) => Promise<void>;
  onEditComment: (postId: string, commentId: string, text: string) => Promise<void>;
  onDeleteComment: (post: Post, comment: CommentItem) => Promise<void>;
  onShare: (post: Post) => void;
  onOpenLikesList?: (post: Post) => void;
  onViewPost?: (post: Post) => void;
  onToggleShortLike?: (short: ShortVideo) => Promise<void>;
  onOpenShortComments?: (short: ShortVideo) => Promise<void>;
  onShareShort?: (short: ShortVideo) => Promise<void>;
  onDeleteShort?: (short: ShortVideo) => Promise<void>;
  onOpenShortsTab?: () => void;
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
  onOpenCreatorDashboard?: () => void;
  onOpenSettings?: () => void;
  linkedAccounts?: LinkedAccounts;
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
  hideReactionCounts?: boolean;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
  isFollowing?: boolean;
  followingIds?: Set<string>;
  onToggleFollow?: (target: UserProfile) => Promise<void>;
  profileFriends?: UserProfile[];
  profileFollowers?: UserProfile[];
  profileFollowing?: UserProfile[];
  currentUserFriends?: UserProfile[];
  onSaveProfileMeta?: (updates: {
    isProfileLocked?: boolean;
    isPictureGuardOn?: boolean;
  }) => Promise<void>;
  onReportCopyright?: (payload: {
    targetType: 'post' | 'short' | 'image';
    targetId: string;
    accusedUserId: string;
    accusedUserName: string;
    targetPreview: string;
    targetMediaUrl?: string;
  }) => void;
  onUpdateCommentAudience?: (
    post: Post,
    audience: 'public' | 'friends' | 'mentioned',
  ) => Promise<void>;
  rewardCoinsBalance?: number;
  rewardCoinsAmount?: number;
  yandexRewardEnabled?: boolean;
  onWatchRewardedAd?: () => void;
}

export function ProfileView({
  profile,
  currentUser,
  isAdmin,
  friendship,
  posts,
  shorts = [],
  likedShortIds = {},
  usersMap,
  myReactions,
  commentsByPost,
  onBack,
  onUpdateProfile,
  onSendRequest,
  onAcceptRequest,
  onRemoveFriendship,
  onOpenChat,
  onOpenProfile,
  onBlockUser,
  onReport,
  onReact,
  onEditPost,
  onDeletePost,
  onLoadComments,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onShare,
  onOpenLikesList,
  onViewPost,
  onToggleShortLike,
  onOpenShortComments,
  onShareShort,
  onDeleteShort,
  isFollowing = false,
  followingIds,
  onToggleFollow,
  onOpenShortsTab,
  onOpenCommunity,
  onOpenCreatorDashboard,
  onOpenSettings,
  linkedAccounts,
  moderationRules,
  topFanIds,
  hideReactionCounts = false,
  sponsoredAd = null,
  onAdEvent,
  profileFriends = [],
  profileFollowers = [],
  profileFollowing = [],
  currentUserFriends = [],
  onSaveProfileMeta,
  onReportCopyright,
  onUpdateCommentAudience,
  rewardCoinsBalance = 0,
  rewardCoinsAmount = 10,
  yandexRewardEnabled = false,
  onWatchRewardedAd,
}: ProfileViewProps) {
  const { t, language, formatNumber, formatTime } = useLanguage();
  const isMe = profile.uid === currentUser.uid;
  const isFriend = friendship?.status === 'accepted';
  const [connModalKind, setConnModalKind] = useState<ConnectionListKind | null>(null);
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'posts' | 'shorts' | 'videos' | 'about' | 'photos' | 'friends' | 'checkins'
  >('posts');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [togglingMeta, setTogglingMeta] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [work, setWork] = useState(profile.work || '');
  const [education, setEducation] = useState(profile.education || '');
  const [relationshipStatus, setRelationshipStatus] = useState(profile.relationshipStatus || '');
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl);
  const [coverUrl, setCoverUrl] = useState(profile.coverUrl);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [photoTelegramFileId, setPhotoTelegramFileId] = useState(profile.photoTelegramFileId || '');
  const [coverTelegramFileId, setCoverTelegramFileId] = useState(profile.coverTelegramFileId || '');

  const startEdit = () => {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setCity(profile.city);
    setWork(profile.work || '');
    setEducation(profile.education || '');
    setRelationshipStatus(profile.relationshipStatus || '');
    setPhotoUrl(profile.photoUrl);
    setCoverUrl(profile.coverUrl);
    setPhotoTelegramFileId(profile.photoTelegramFileId || '');
    setCoverTelegramFileId(profile.coverTelegramFileId || '');
    setErr('');
    setEditing(true);
  };

  const handleImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'photo' | 'cover',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    const sizeErr = validateTelegramFileSize(file);
    if (sizeErr) {
      setErr(sizeErr);
      return;
    }
    try {
      const compressedFile = await compressImageToFile(
        file,
        target === 'cover' ? 1280 : 640,
        0.8,
      );
      try {
        const tgRes = await uploadMediaToTelegram({
          file: compressedFile,
          mediaType: 'image',
          username: currentUser.displayName,
          postId: `profile_${currentUser.uid}_${target}`,
        });
        if (target === 'cover') {
          setCoverUrl(tgRes.proxyUrl);
          setCoverTelegramFileId(tgRes.fileId);
        } else {
          setPhotoUrl(tgRes.proxyUrl);
          setPhotoTelegramFileId(tgRes.fileId);
        }
      } catch {
        // Fallback so profile editing keeps working when Telegram env vars are unavailable.
        const compressed = await compressImageToDataUrl(
          file,
          target === 'cover' ? 900 : 480,
          0.65,
        );
        if (target === 'cover') setCoverUrl(compressed);
        else setPhotoUrl(compressed);
      }
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : t('errorGeneric'));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
    if (!cleanName) {
      setErr(t('errorGeneric'));
      return;
    }
    setSaving(true);
    setErr('');
    try {
      await onUpdateProfile({
        displayName: cleanName,
        bio: bio.trim().slice(0, LIMITS.BIO_MAX),
        city: city.trim().slice(0, LIMITS.CITY_MAX),
        work: work.trim().slice(0, LIMITS.WORK_MAX),
        education: education.trim().slice(0, LIMITS.EDUCATION_MAX),
        relationshipStatus: relationshipStatus.trim().slice(0, LIMITS.RELATIONSHIP_MAX),
        photoUrl,
        coverUrl,
        ...(photoTelegramFileId ? { photoTelegramFileId } : {}),
        ...(coverTelegramFileId ? { coverTelegramFileId } : {}),
      });
      setEditing(false);
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const userPosts = posts.filter((p) => p.authorId === profile.uid);
  const userShorts = shorts.filter((s) => s.authorId === profile.uid);
  const userVideos = userPosts.filter(
    (p) => p.linkType === 'video' || p.linkType === 'youtube',
  );
  const userPhotos = userPosts
    .filter((p) => Boolean(p.photoUrl))
    .map((p) => ({ id: p.id, url: p.photoUrl, createdAtMs: p.createdAtMs, text: p.text }));
  const userCheckIns = userPosts
    .map((p) => {
      if (p.checkIn && p.checkIn.trim()) {
        return { id: p.id, location: p.checkIn.trim(), createdAtMs: p.createdAtMs, text: p.text };
      }
      const match = p.text.match(/📍\s*(?:Check-in|স্থান)\s*:\s*(.+)/i);
      if (match?.[1]?.trim()) {
        return { id: p.id, location: match[1].trim(), createdAtMs: p.createdAtMs, text: p.text };
      }
      return null;
    })
    .filter((item): item is { id: string; location: string; createdAtMs: number; text: string } => Boolean(item));
  const myFriendIdSet = new Set(currentUserFriends.map((u) => u.uid));
  const friendsVisibility =
    profile.settings?.audience?.friendsVisibility ||
    profile.settings?.audience?.friendsListVisibility ||
    'public';
  const canViewFriendsList =
    isMe ||
    isAdmin ||
    friendsVisibility === 'public' ||
    (friendsVisibility === 'friends' && isFriend);
  const isLockedFromViewer = Boolean(profile.isProfileLocked) && !isMe && !isFriend && !isAdmin;

  const handleToggleLock = async () => {
    if (!onSaveProfileMeta || togglingMeta) return;
    setTogglingMeta(true);
    try {
      await onSaveProfileMeta({ isProfileLocked: !profile.isProfileLocked });
      setShowProfileMenu(false);
    } finally {
      setTogglingMeta(false);
    }
  };

  const handleToggleShield = async () => {
    if (!onSaveProfileMeta || togglingMeta) return;
    setTogglingMeta(true);
    try {
      await onSaveProfileMeta({ isPictureGuardOn: !profile.isPictureGuardOn });
      setShowProfileMenu(false);
    } finally {
      setTogglingMeta(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-visible">
        <div className="relative overflow-hidden rounded-t-2xl">
          <CoverBanner coverUrl={profile.coverUrl} alt={profile.displayName} />
          <button
            type="button"
            onClick={onBack}
            aria-label={t('back')}
            className="absolute top-3 left-3 min-w-[40px] min-h-[40px] rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs text-slate-800 dark:text-slate-100 flex items-center justify-center hover:bg-white shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 pb-5">
          <div className="relative -mt-12 flex items-end justify-between gap-4 flex-wrap">
            <div
              className="rounded-full p-1 bg-white dark:bg-slate-900 inline-block"
              onContextMenu={profile.isPictureGuardOn ? (e) => e.preventDefault() : undefined}
            >
              <button
                type="button"
                onClick={() => {
                  if (profile.photoUrl && !isLockedFromViewer) {
                    setLightboxPhoto(profile.photoUrl);
                  }
                }}
                onContextMenu={profile.isPictureGuardOn ? (e) => e.preventDefault() : undefined}
                className="rounded-full block focus:outline-none"
                aria-label={profile.displayName}
              >
                <UserAvatar
                  name={profile.displayName}
                  photoUrl={profile.photoUrl}
                  size="xl"
                  pictureGuard={Boolean(profile.isPictureGuardOn)}
                />
              </button>
            </div>

            {isMe ? (
              <div className="flex flex-wrap items-center gap-2 relative">
                {!isAdmin && yandexRewardEnabled && onWatchRewardedAd && (
                  <button
                    type="button"
                    onClick={onWatchRewardedAd}
                    className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>Watch ad (+{rewardCoinsAmount} coins)</span>
                    <span className="ml-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/20 text-[11px] font-bold tabular-nums">
                      <Coins className="w-3 h-3" />
                      {formatNumber(rewardCoinsBalance)}
                    </span>
                  </button>
                )}
                {onOpenCreatorDashboard && (
                  <button
                    type="button"
                    onClick={onOpenCreatorDashboard}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs sm:text-sm font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>{t('navCreatorDashboard')}</span>
                  </button>
                )}
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
                  >
                    <Settings className="w-4 h-4" />
                    <span>{t('navSettings')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={startEdit}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                >
                  <Pencil className="w-4 h-4" />
                  <span>{t('profileEditTitle')}</span>
                </button>
                {onSaveProfileMeta && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowProfileMenu((prev) => !prev)}
                      aria-label={t('profileMenuBtn')}
                      className="min-w-[42px] min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {showProfileMenu && (
                      <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg p-1.5 z-30 space-y-1">
                        <button
                          type="button"
                          disabled={togglingMeta}
                          onClick={handleToggleLock}
                          className="w-full min-h-[40px] px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2.5 disabled:opacity-60"
                        >
                          {profile.isProfileLocked ? (
                            <Unlock className="w-4 h-4 text-amber-600 shrink-0" />
                          ) : (
                            <Lock className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                          <span>
                            {profile.isProfileLocked ? t('unlockProfileBtn') : t('lockProfileBtn')}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={togglingMeta}
                          onClick={handleToggleShield}
                          className="w-full min-h-[40px] px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2.5 disabled:opacity-60"
                        >
                          <ShieldCheck
                            className={`w-4 h-4 shrink-0 ${
                              profile.isPictureGuardOn ? 'text-blue-600' : 'text-slate-500'
                            }`}
                          />
                          <span>
                            {profile.isPictureGuardOn
                              ? t('turnOffShieldBtn')
                              : t('turnOnShieldBtn')}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {onToggleFollow && (
                  <FollowButton
                    isFollowing={isFollowing}
                    onToggle={() => onToggleFollow(profile)}
                  />
                )}
                {!friendship && (
                  <button
                    type="button"
                    disabled={currentUser.isBlocked}
                    onClick={() => onSendRequest(profile)}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t('addFriendShort')}</span>
                  </button>
                )}

                {friendship?.status === 'pending' && friendship.requesterId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={() => onRemoveFriendship(friendship)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200"
                  >
                    {t('profileRequestSentCancel')}
                  </button>
                )}

                {friendship?.status === 'pending' && friendship.recipientId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={() => onAcceptRequest(friendship)}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t('profileAcceptRequest')}</span>
                  </button>
                )}

                {friendship?.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => onRemoveFriendship(friendship)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{t('profileFriendLabel')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenChat(profile.uid)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t('messageBtn')}</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                {profile.displayName}
              </h1>
              <UserBadges user={profile} size="md" showLabels />
              {profile.isProfileLocked && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{t('profileLockedBadge')}</span>
                </span>
              )}
              {profile.isBlocked && (
                <span className="text-xs font-semibold text-rose-600">{t('profileRestrictedLabel')}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isUserActive(profile)
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isUserActive(profile) ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                <span>{formatPresenceText(profile, language, formatTime)}</span>
              </span>
              {(isMe || isFriend || profile.settings?.publicContent?.whoCanFollow !== 'friends') && (
                <button
                  type="button"
                  onClick={() => setConnModalKind('followers')}
                  className="text-slate-700 dark:text-slate-200 tabular-nums hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                >
                  {formatNumber(Math.max(Number(profile.followersCount || 0), profileFollowers.length))}{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    {t('followersLabel')}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setConnModalKind('following')}
                className="text-slate-700 dark:text-slate-200 tabular-nums hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
              >
                {formatNumber(Math.max(Number(profile.followingCount || 0), profileFollowing.length))}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {t('followingLabel')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setConnModalKind('friends')}
                className="text-slate-700 dark:text-slate-200 tabular-nums hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
              >
                {formatNumber(profileFriends.length)}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {t('friendsLabel')}
                </span>
              </button>
            </div>

            {profile.bio &&
              (isMe ||
                isAdmin ||
                profile.settings?.publicContent?.publicProfileInfo === undefined ||
                profile.settings?.publicContent?.publicProfileInfo === 'public' ||
                (profile.settings?.publicContent?.publicProfileInfo === 'friends' && isFriend)) && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {profile.bio}
                </p>
              )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
              {profile.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {profile.city}
                </span>
              )}
              {profile.work && (
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                  {profile.work}
                </span>
              )}
              {profile.education && (
                <span className="flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                  {profile.education}
                </span>
              )}
              {profile.relationshipStatus && (
                <span className="flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  {profile.relationshipStatus}
                </span>
              )}
              <span>{t('profilePostsCount', { count: formatNumber(userPosts.length) })}</span>
              <span>{t('profileShortsCount', { count: formatNumber(userShorts.length) })}</span>
            </div>

            {isMe && linkedAccounts && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {linkedAccounts.instagram && (
                  <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">
                    Instagram: {linkedAccounts.instagram}
                  </span>
                )}
                {linkedAccounts.youtube && (
                  <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">
                    YouTube: {linkedAccounts.youtube}
                  </span>
                )}
                {linkedAccounts.whatsapp && (
                  <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">
                    WhatsApp: {linkedAccounts.whatsapp}
                  </span>
                )}
                {linkedAccounts.tiktok && (
                  <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">
                    TikTok: {linkedAccounts.tiktok}
                  </span>
                )}
                {linkedAccounts.website && toSafeHttpUrl(linkedAccounts.website) && (
                  <a
                    href={toSafeHttpUrl(linkedAccounts.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg hover:underline"
                  >
                    <span>{t('profileWebsite')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            {!isMe && (
              <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-medium">
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      targetType: 'user',
                      targetId: profile.uid,
                      postId: '',
                      targetAuthorId: profile.uid,
                      targetPreview: profile.displayName,
                    })
                  }
                  className="text-slate-500 hover:text-amber-600 flex items-center gap-1 min-h-[36px]"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t('profileReportAction')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBlockUser(profile.uid, profile.displayName)}
                  className="text-slate-500 hover:text-rose-600 flex items-center gap-1 min-h-[36px]"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{t('profileBlockUser')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Owner Edit Modal */}
      {editing && isMe && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSave}
            className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('profileEditModalTitle')}</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <CoverBanner coverUrl={coverUrl} alt={profile.displayName} className="h-32" />
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, 'cover')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="absolute bottom-2 right-2 min-h-[38px] px-3 rounded-xl bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t('profileChangeCover')}</span>
                </button>
              </div>

              <div className="flex items-center gap-4">
                <UserAvatar name={displayName} photoUrl={photoUrl} size="lg" />
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, 'photo')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t('profileChangeAvatar')}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t('profileNameLabel')}</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t('profileCityAddressLabel')}</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={LIMITS.CITY_MAX}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('profileBioLabel')}
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={LIMITS.BIO_MAX}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('profileWorkFieldLabel')}
                  </label>
                  <input
                    type="text"
                    value={work}
                    onChange={(e) => setWork(e.target.value)}
                    maxLength={LIMITS.WORK_MAX}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('profileEduFieldLabel')}
                  </label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    maxLength={LIMITS.EDUCATION_MAX}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('profileRelFieldLabel')}
                </label>
                <input
                  type="text"
                  value={relationshipStatus}
                  onChange={(e) => setRelationshipStatus(e.target.value)}
                  maxLength={LIMITS.RELATIONSHIP_MAX}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {err && <p className="text-xs text-rose-600 font-medium">{err}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? t('savingLabel') : t('saveChanges')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Profile Locked Gate or User's Tabs */}
      {isLockedFromViewer ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('profileLockedHeading', { name: profile.displayName })}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {t('profileLockedDesc')}
          </p>
          {profile.isPictureGuardOn && (
            <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('profileShieldActiveNote')}</span>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'posts', label: t('profileTabPostsCount', { count: formatNumber(userPosts.length) }), icon: null },
                { id: 'shorts', label: t('profileTabShortsCount', { count: formatNumber(userShorts.length) }), icon: Film },
                { id: 'videos', label: t('profileTabVideosCount', { count: formatNumber(userVideos.length) }), icon: PlaySquare },
                { id: 'about', label: t('profileTabAbout'), icon: Info },
                { id: 'photos', label: t('profileTabPhotosCount', { count: formatNumber(userPhotos.length) }), icon: ImageIcon },
                { id: 'friends', label: t('profileTabFriendsCount', { count: formatNumber(profileFriends.length) }), icon: Users },
                { id: 'checkins', label: t('profileTabCheckInsCount', { count: formatNumber(userCheckIns.length) }), icon: MapPin },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                    activeTab === item.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'posts' && (
            userPosts.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoPostsYet')}
              </div>
            ) : (
              userPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  authorProfile={usersMap[post.authorId]}
                  usersMap={usersMap}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  myReaction={myReactions[post.id] || null}
                  comments={commentsByPost[post.id] || []}
                  onOpenProfile={onOpenProfile}
                  onReact={onReact}
                  onEditPost={onEditPost}
                  onDeletePost={onDeletePost}
                  onLoadComments={onLoadComments}
                  onAddComment={onAddComment}
                  onEditComment={onEditComment}
                  onDeleteComment={onDeleteComment}
                  onReport={onReport}
                  onBlockUser={onBlockUser}
                  onShare={onShare}
                  onOpenLikesList={onOpenLikesList}
                  onViewPost={onViewPost}
                  onOpenCommunity={onOpenCommunity}
                  isFollowingAuthor={Boolean(followingIds?.has(post.authorId))}
                  onToggleFollow={onToggleFollow}
                  isFriendWithAuthor={isFriend}
                  onUpdateCommentAudience={onUpdateCommentAudience}
                  onReportCopyright={onReportCopyright}
                  moderationRules={isMe ? moderationRules : undefined}
                  topFanIds={isMe ? topFanIds : undefined}
                  hideReactionCounts={hideReactionCounts}
                  sponsoredAd={sponsoredAd}
                  onAdEvent={onAdEvent}
                />
              ))
            )
          )}

          {activeTab === 'shorts' && (
            userShorts.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoShortsYet')}
              </div>
            ) : (
              userShorts.map((short) => (
                <FeedShortCard
                  key={short.id}
                  short={short}
                  authorProfile={usersMap[short.authorId]}
                  liked={Boolean(likedShortIds[short.id])}
                  canDelete={short.authorId === currentUser.uid || isAdmin}
                  onToggleLike={() => (onToggleShortLike ? onToggleShortLike(short) : Promise.resolve())}
                  onOpenComments={() =>
                    onOpenShortComments ? onOpenShortComments(short) : Promise.resolve()
                  }
                  onShare={() => (onShareShort ? onShareShort(short) : Promise.resolve())}
                  onDelete={() => (onDeleteShort ? onDeleteShort(short) : Promise.resolve())}
                  onOpenProfile={onOpenProfile}
                  onOpenShortsTab={onOpenShortsTab}
                />
              ))
            )
          )}

          {activeTab === 'videos' && (
            userVideos.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoVideosYet')}
              </div>
            ) : (
              userVideos.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  authorProfile={usersMap[post.authorId]}
                  usersMap={usersMap}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  myReaction={myReactions[post.id] || null}
                  comments={commentsByPost[post.id] || []}
                  onOpenProfile={onOpenProfile}
                  onReact={onReact}
                  onEditPost={onEditPost}
                  onDeletePost={onDeletePost}
                  onLoadComments={onLoadComments}
                  onAddComment={onAddComment}
                  onEditComment={onEditComment}
                  onDeleteComment={onDeleteComment}
                  onReport={onReport}
                  onBlockUser={onBlockUser}
                  onShare={onShare}
                  onOpenLikesList={onOpenLikesList}
                  onViewPost={onViewPost}
                  onOpenCommunity={onOpenCommunity}
                  isFollowingAuthor={Boolean(followingIds?.has(post.authorId))}
                  onToggleFollow={onToggleFollow}
                  isFriendWithAuthor={isFriend}
                  onUpdateCommentAudience={onUpdateCommentAudience}
                  onReportCopyright={onReportCopyright}
                  moderationRules={isMe ? moderationRules : undefined}
                  topFanIds={isMe ? topFanIds : undefined}
                  hideReactionCounts={hideReactionCounts}
                  sponsoredAd={sponsoredAd}
                  onAdEvent={onAdEvent}
                />
              ))
            )
          )}

          {activeTab === 'about' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('profileAboutHeading', { name: profile.displayName })}
                </h3>
                {isMe && (
                  <button
                    type="button"
                    onClick={startEdit}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {t('profileEditTitle')}
                  </button>
                )}
              </div>
              <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                {profile.bio && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-sm leading-relaxed">
                    {profile.bio}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('profileWorkFieldLabel')}</p>
                      <p className="text-xs font-semibold truncate">{profile.work || t('profileNotSpecified')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('profileEducationFieldLabel')}</p>
                      <p className="text-xs font-semibold truncate">{profile.education || t('profileNotSpecified')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('profileLocationLabel')}</p>
                      <p className="text-xs font-semibold truncate">{profile.city || t('profileNotSpecified')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('profileRelationshipFieldLabel')}</p>
                      <p className="text-xs font-semibold truncate">{profile.relationshipStatus || t('profileNotSpecified')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 sm:col-span-2">
                    <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('profileJoinedLabel')}</p>
                      <p className="text-xs font-semibold truncate">
                        {profile.createdAtMs ? formatTime(profile.createdAtMs) : t('profileNotSpecified')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            userPhotos.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoPhotosYet')}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {userPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setLightboxPhoto(photo.url)}
                      onContextMenu={profile.isPictureGuardOn ? (e) => e.preventDefault() : undefined}
                      className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 group focus:outline-none"
                    >
                      <img
                        src={photo.url}
                        alt={photo.text.slice(0, 60) || profile.displayName}
                        draggable={profile.isPictureGuardOn ? false : undefined}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {activeTab === 'friends' && (
            !canViewFriendsList ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2">
                <Lock className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t('profileFriendsPrivateMsg')}
                </p>
              </div>
            ) : profileFriends.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoFriendsYet')}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profileFriends.map((friend) => {
                  const isMutual = !isMe && friend.uid !== currentUser.uid && myFriendIdSet.has(friend.uid);
                  return (
                    <button
                      key={friend.uid}
                      type="button"
                      onClick={() => onOpenProfile(friend.uid)}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                    >
                      <UserAvatar
                        name={friend.displayName}
                        photoUrl={friend.photoUrl}
                        size="md"
                        online={isUserActive(friend)}
                        pictureGuard={Boolean(friend.isPictureGuardOn)}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                          <span className="truncate">{friend.displayName}</span>
                          <UserBadges user={friend} size="xs" />
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {isMutual
                            ? t('profileMutualFriendBadge')
                            : friend.city || t('profileFriendLabel')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'checkins' && (
            userCheckIns.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('profileNoCheckInsYet')}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 divide-y divide-slate-100 dark:divide-slate-800">
                {userCheckIns.map((ci) => (
                  <div key={ci.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {ci.location}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatTime(ci.createdAtMs)}
                      </p>
                      {ci.text && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {ci.text}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
          onContextMenu={profile.isPictureGuardOn ? (e) => e.preventDefault() : undefined}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            aria-label={t('close')}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxPhoto}
            alt={profile.displayName}
            draggable={profile.isPictureGuardOn ? false : undefined}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={profile.isPictureGuardOn ? (e) => e.preventDefault() : undefined}
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      <ConnectionListModal
        kind={connModalKind}
        profileName={profile.displayName}
        users={
          connModalKind === 'followers'
            ? profileFollowers
            : connModalKind === 'following'
              ? profileFollowing
              : profileFriends
        }
        visibility={
          connModalKind === 'followers'
            ? profile.settings?.audience?.followersVisibility || 'public'
            : connModalKind === 'following'
              ? profile.settings?.audience?.followingVisibility || 'public'
              : profile.settings?.audience?.friendsVisibility ||
                profile.settings?.audience?.friendsListVisibility ||
                'public'
        }
        canView={(() => {
          if (isMe || isAdmin) return true;
          const vis =
            connModalKind === 'followers'
              ? profile.settings?.audience?.followersVisibility || 'public'
              : connModalKind === 'following'
                ? profile.settings?.audience?.followingVisibility || 'public'
                : profile.settings?.audience?.friendsVisibility ||
                  profile.settings?.audience?.friendsListVisibility ||
                  'public';
          if (
            connModalKind === 'followers' &&
            profile.settings?.publicContent?.whoCanFollow === 'friends' &&
            !isFriend
          ) {
            return false;
          }
          if (vis === 'public') return true;
          if (vis === 'friends') return isFriend;
          return false;
        })()}
        onClose={() => setConnModalKind(null)}
        onOpenProfile={onOpenProfile}
      />
    </div>
  );
}
