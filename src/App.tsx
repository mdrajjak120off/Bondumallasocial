import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  deleteUser,
  onAuthStateChanged,
  signOut,
  updatePassword,
  User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  Bell,
  Bookmark,
  Calendar,
  Clock,
  Compass,
  FileText,
  Film,
  Flag,
  Gamepad2,
  Gift,
  HeartHandshake,
  HelpCircle,
  Home,
  LayoutGrid,
  Megaphone,
  Menu,
  MessageCircle,
  Moon,
  PlusSquare,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Sun,
  Tv,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
  tsToMs,
} from './lib/firebase';
import {
  getPairId,
  getProfilePath,
  makeSafeId,
  resolveProfileByParam,
} from './lib/bangla';
import { hasExplicitLanguageChoice, LanguageProvider, useLanguage } from './lib/i18n';
import { useFeatureFlags } from './hooks/useFeatureFlags';
import {
  CascadeDeleteOptions,
  CascadeDeletePlan,
  CascadeDeleteSummary,
  executeCascadeDelete,
} from './lib/cascadeDelete';
import {
  AdCampaign,
  AdFundRequest,
  AdNetworkEvent,
  AdNetworkSlot,
  AdPackage,
  AdRevenueConfig,
  AdsControlConfig,
  AdminAuditLog,
  AdminRevenueEntry,
  Announcement,
  AuditTargetType,
  CommentItem,
  Community,
  CopyrightStrike,
  CreatorSettings,
  DEFAULT_ADS_CONTROL_CONFIG,
  DEFAULT_AD_REVENUE_CONFIG,
  DEFAULT_MONETIZATION_CONFIG,
  DEFAULT_USER_SETTINGS,
  FanEngagementTools,
  Friendship,
  LanguageCode,
  LIMITS,
  LinkedAccounts,
  MarketplaceItem,
  ModerationRuleSettings,
  MonetizationApplication,
  MonetizationConfig,
  MonetizationSettings,
  NavTab,
  NotificationItem,
  PageInvite,
  PaymentConfig,
  PaymentMethod,
  PolicyStatus,
  Post,
  PrivacyGlobalDefaults,
  ReactionType,
  ReportItem,
  ShortComment,
  ShortVideo,
  STARTER_AD_PACKAGES,
  SupportTicket,
  SupportTicketCategory,
  UserBlock,
  UserPrivateInfo,
  UserProfile,
  UserRole,
  UserSettings,
  VerificationIdentityType,
  VerificationRequest,
  VerificationStatusType,
  VerifiedBadgeType,
  ApplyableBadgeType,
  getBadgeTypeLabel,
  EventCategory,
  EventVisibility,
  FundraiserCategory,
  FundraiserItem,
  SocialEvent,
  WithdrawalMethod,
  WithdrawalRequest,
} from './types/social';
import {
  BondhumelaLogo,
  BrandMark,
  isUserActive,
  UserAvatar,
  UserBadges,
} from './components/Avatar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthView } from './components/AuthView';
import { ComposePostPayload, ComposeView } from './components/ComposeView';
import { PostCard } from './components/PostCard';
import { PostDetailsView } from './components/PostDetailsView';
import { PostLikesModal } from './components/PostLikesModal';
import { FriendsView } from './components/FriendsView';
import { ChatView } from './components/ChatView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { SearchView } from './components/SearchView';
import {
  AdminPanel,
  AdminUserEditPayload,
  AdPackageFormPayload,
} from './components/AdminPanel';
import { MenuView } from './components/MenuView';
import { SettingsPrivacyView } from './components/SettingsPrivacyView';
import { HelpSupportView } from './components/HelpSupportView';
import { ReportModal } from './components/ReportModal';
import { CopyrightModal, CopyrightTarget } from './components/CopyrightModal';
import { ShareModal } from './components/ShareModal';
import {
  NetworkAdEventPayload,
  NetworkAdSlot,
  resolveEligibleNetworks,
  RewardedAdModal,
} from './components/NetworkAdSlot';
import { addYandexCoins, loadYandexCoins, useYandexAds } from './config/yandexAdsConfig';
import {
  backupTextPostToTelegram,
  backupUserToTelegram,
  dataUrlToFile,
  enqueueTelegramRetry,
  getClientDeviceInfo,
  loadDueTelegramRetries,
  loadLastDailyBackup,
  removeTelegramRetry,
  saveLastDailyBackup,
  sendDailyBackupSnapshot,
  TelegramBackupStatus,
  updateTelegramRetryFailure,
  uploadMediaToTelegram,
} from './lib/telegramMedia';
import {
  YandexAppOpenAd,
  YandexBannerAd,
  YandexFeedAd,
  YandexInterstitialAd,
  YandexNativeAdCard,
  YandexRewardedAdModal,
} from './components/YandexAds';
import { StoriesStrip } from './components/StoriesStrip';
import { SavedPostsView } from './components/SavedPostsView';
import { WatchVideoView } from './components/WatchVideoView';
import { CreateEventPayload, EventsView } from './components/EventsView';
import { CreateFundraiserPayload, SocialGoodView } from './components/SocialGoodView';
import { GamingHubView } from './components/GamingHubView';
import { MemoriesFeedsView } from './components/MemoriesFeedsView';
import { CommunityFormPayload, CommunitySpaceView } from './components/CommunitySpaceView';
import { FeedShortCard, ShortCommentsModal, ShortsView } from './components/ShortsView';
import { MarketplaceFormPayload, MarketplaceView } from './components/MarketplaceView';
import {
  AdCampaignFormPayload,
  AdsManagerView,
  SidebarSponsoredAdCard,
  SponsoredAdCard,
} from './components/AdsManagerView';
import {
  createDefaultCreatorSettings,
  CreatorDashboardView,
} from './components/CreatorDashboardView';

const TAB_TO_PATH: Record<NavTab, string> = {
  home: '/',
  friends: '/friends',
  shorts: '/shorts',
  marketplace: '/marketplace',
  pages: '/pages',
  groups: '/groups',
  ads: '/ads',
  compose: '/compose',
  notifications: '/notifications',
  'creator-dashboard': '/creator-dashboard',
  menu: '/menu',
};

function mapUserDoc(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    uid,
    displayName: String(data.displayName || 'Member'),
    nameLower: String(data.nameLower || data.displayName || '').toLowerCase(),
    bio: String(data.bio || ''),
    city: String(data.city || ''),
    photoUrl: String(data.photoUrl || ''),
    coverUrl: String(data.coverUrl || ''),
    isBlocked: Boolean(data.isBlocked),
    isSample: Boolean(data.isSample),
    isVerified: Boolean(data.isVerified),
    badgeType: (() => {
      const raw = String(data.badgeType || data.badge_type || '');
      if (raw === 'creator' || raw === 'short_creator' || raw === 'gaming' || raw === 'blue') {
        return raw as VerifiedBadgeType;
      }
      if (raw === 'none') return 'none';
      return data.isVerified ? 'blue' : 'none';
    })(),
    verificationStatus: (() => {
      const raw = String(data.verificationStatus || data.verification_status || '');
      if (raw === 'pending' || raw === 'approved' || raw === 'rejected' || raw === 'none') {
        return raw as VerificationStatusType;
      }
      return data.isVerified ? 'approved' : 'none';
    })(),
    isModerator: Boolean(data.isModerator),
    isPopular: Boolean(data.isPopular),
    role: (data.role || 'user') as UserRole,
    isOnline: Boolean(data.isOnline),
    lastSeenMs: tsToMs(data.lastSeen),
    followersCount: Number(data.followersCount || 0),
    followingCount: Number(data.followingCount || 0),
    copyrightStrikesCount: Number(data.copyrightStrikesCount || 0),
    monetizationStatus: (data.monetizationStatus === 'pending' ||
    data.monetizationStatus === 'approved' ||
    data.monetizationStatus === 'rejected'
      ? data.monetizationStatus
      : 'none') as UserProfile['monetizationStatus'],
    walletBalance: Number(data.walletBalance || 0),
    adWalletBalance: Number(data.adWalletBalance || 0),
    emailNote: String(data.emailNote || ''),
    isProfileLocked: Boolean(data.isProfileLocked),
    isPictureGuardOn: Boolean(data.isPictureGuardOn),
    work: String(data.work || ''),
    education: String(data.education || ''),
    relationshipStatus: String(data.relationshipStatus || ''),
    settings: (data.settings as UserSettings) || undefined,
    photoTelegramFileId: String(data.photoTelegramFileId || ''),
    coverTelegramFileId: String(data.coverTelegramFileId || ''),
    telegramMessageId: Number(data.telegramMessageId || 0),
    telegramMessageUrl: String(data.telegramMessageUrl || ''),
    telegramBackupStatus: (data.telegramBackupStatus === 'synced' ||
    data.telegramBackupStatus === 'backup_pending' ||
    data.telegramBackupStatus === 'failed' ||
    data.telegramBackupStatus === 'none'
      ? data.telegramBackupStatus
      : undefined) as UserProfile['telegramBackupStatus'],
    telegramBackupError: String(data.telegramBackupError || ''),
    telegramLastBackupAtMs: Number(data.telegramLastBackupAtMs || 0),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapPostDoc(id: string, data: Record<string, unknown>): Post {
  return {
    id,
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || ''),
    authorPhoto: String(data.authorPhoto || ''),
    text: String(data.text || ''),
    photoUrl: String(data.photoUrl || ''),
    visibility: (data.visibility === 'draft' ? 'draft' : 'public') as Post['visibility'],
    likeCount: Number(data.likeCount || 0),
    loveCount: Number(data.loveCount || 0),
    hahaCount: Number(data.hahaCount || 0),
    wowCount: Number(data.wowCount || 0),
    sadCount: Number(data.sadCount || 0),
    commentCount: Number(data.commentCount || 0),
    shareCount: Number(data.shareCount || 0),
    viewCount: Number(data.viewCount || 0),
    mentions: Array.isArray(data.mentions) ? (data.mentions as string[]) : [],
    sharedPost: (data.sharedPost as Post['sharedPost']) || null,
    communityId: String(data.communityId || ''),
    communityName: String(data.communityName || ''),
    communityType: (data.communityType === 'page' || data.communityType === 'group'
      ? data.communityType
      : '') as Post['communityType'],
    linkUrl: String(data.linkUrl || ''),
    linkType: (data.linkType || '') as Post['linkType'],
    isBranded: Boolean(data.isBranded),
    brandPartnerName: String(data.brandPartnerName || ''),
    commentAudience:
      data.commentAudience === 'friends' || data.commentAudience === 'mentioned'
        ? data.commentAudience
        : 'public',
    checkIn: String(data.checkIn || ''),
    telegramFileId: String(data.telegramFileId || ''),
    telegramFileUniqueId: String(data.telegramFileUniqueId || ''),
    telegramMessageId: Number(data.telegramMessageId || 0),
    telegramMessageUrl: String(data.telegramMessageUrl || ''),
    telegramFileSize: Number(data.telegramFileSize || 0),
    telegramBackupStatus: (data.telegramBackupStatus === 'synced' ||
    data.telegramBackupStatus === 'backup_pending' ||
    data.telegramBackupStatus === 'failed' ||
    data.telegramBackupStatus === 'none'
      ? data.telegramBackupStatus
      : undefined) as Post['telegramBackupStatus'],
    telegramBackupError: String(data.telegramBackupError || ''),
    telegramLastBackupAtMs: Number(data.telegramLastBackupAtMs || 0),
    telegramMediaType: (data.telegramMediaType === 'image' ||
    data.telegramMediaType === 'video' ||
    data.telegramMediaType === 'short' ||
    data.telegramMediaType === 'document' ||
    data.telegramMediaType === 'text'
      ? data.telegramMediaType
      : undefined) as Post['telegramMediaType'],
    isSample: Boolean(data.isSample),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

interface ProfileRouteProps {
  users: UserProfile[];
  currentUser: UserProfile;
  isAdmin: boolean;
  friendships: Friendship[];
  blockedIds: Set<string>;
  posts: Post[];
  shorts: ShortVideo[];
  likedShortIds: Record<string, boolean>;
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  creatorSettingsMap: Record<string, CreatorSettings>;
  hideReactionCounts?: boolean;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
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
  }) => Promise<void>;
  onSendRequest: (target: UserProfile) => Promise<void>;
  onAcceptRequest: (f: Friendship) => Promise<void>;
  onRemoveFriendship: (f: Friendship) => Promise<void>;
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
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
  onOpenCreatorDashboard: () => void;
  onOpenSettings: () => void;
  followingIds?: Set<string>;
  onToggleFollow?: (target: UserProfile) => Promise<void>;
  onSaveProfileMeta?: (updates: {
    isProfileLocked?: boolean;
    isPictureGuardOn?: boolean;
  }) => Promise<void>;
  onReportCopyright?: (payload: CopyrightTarget) => void;
  onUpdateCommentAudience?: (
    post: Post,
    audience: 'public' | 'friends' | 'mentioned',
  ) => Promise<void>;
  rewardCoinsBalance?: number;
  rewardCoinsAmount?: number;
  yandexRewardEnabled?: boolean;
  onWatchRewardedAd?: () => void;
}

function ProfileRoute({
  users,
  currentUser,
  isAdmin,
  friendships,
  blockedIds,
  posts,
  shorts,
  likedShortIds,
  usersMap,
  myReactions,
  commentsByPost,
  creatorSettingsMap,
  hideReactionCounts = false,
  sponsoredAd = null,
  onAdEvent,
  onBack,
  onUpdateProfile,
  onSendRequest,
  onAcceptRequest,
  onRemoveFriendship,
  followingIds,
  onToggleFollow,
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
  onOpenShortsTab,
  onOpenCommunity,
  onOpenCreatorDashboard,
  onOpenSettings,
  onSaveProfileMeta,
  onReportCopyright,
  onUpdateCommentAudience,
  rewardCoinsBalance = 0,
  rewardCoinsAmount = 10,
  yandexRewardEnabled = false,
  onWatchRewardedAd,
}: ProfileRouteProps) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const { username } = useParams<{ username: string }>();
  const localProfile = useMemo(
    () => resolveProfileByParam(username, users),
    [username, users],
  );
  const [fetchedProfile, setFetchedProfile] = useState<UserProfile | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    setFetchedProfile(null);
    if (!username || localProfile) {
      setLookupLoading(false);
      return;
    }

    let decoded = username;
    try {
      decoded = decodeURIComponent(username);
    } catch {
      decoded = username;
    }
    const cleanId = decoded.trim();
    if (!cleanId) {
      setLookupLoading(false);
      return;
    }

    let active = true;
    setLookupLoading(true);
    getDoc(doc(db, 'users', cleanId))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          setFetchedProfile(mapUserDoc(snap.id, snap.data()));
        }
      })
      .catch(() => {
        // Ignore missing/blocked profile fetch error cleanly
      })
      .finally(() => {
        if (active) setLookupLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username, localProfile]);

  const targetProfile = localProfile || fetchedProfile;

  if (lookupLoading && !targetProfile) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {isBn ? 'প্রোফাইল লোড হচ্ছে...' : 'Loading profile...'}
      </div>
    );
  }

  if (!targetProfile || (blockedIds.has(targetProfile.uid) && targetProfile.uid !== currentUser.uid)) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3">
        <UserX className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isBn ? 'প্রোফাইল পাওয়া যায়নি' : 'Profile not found'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? 'এই অ্যাকাউন্টটি মুছে ফেলা হয়েছে অথবা প্রোফাইল লিঙ্কটি সঠিক নয়।'
              : 'This account was deleted or the profile link is invalid.'}
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
        >
          {isBn ? 'হোম ফিডে ফিরে যান' : 'Back to Home Feed'}
        </Link>
      </div>
    );
  }

  const pairId = getPairId(currentUser.uid, targetProfile.uid);
  const rel = friendships.find((f) => f.id === pairId);
  const profileFriends = friendships
    .filter(
      (f) =>
        f.status === 'accepted' &&
        (f.requesterId === targetProfile.uid || f.recipientId === targetProfile.uid),
    )
    .map((f) => {
      const otherId = f.requesterId === targetProfile.uid ? f.recipientId : f.requesterId;
      return usersMap[otherId];
    })
    .filter((u): u is UserProfile => Boolean(u));
  const currentUserFriends = friendships
    .filter(
      (f) =>
        f.status === 'accepted' &&
        (f.requesterId === currentUser.uid || f.recipientId === currentUser.uid),
    )
    .map((f) => {
      const otherId = f.requesterId === currentUser.uid ? f.recipientId : f.requesterId;
      return usersMap[otherId];
    })
    .filter((u): u is UserProfile => Boolean(u));

  return (
    <ProfileView
      profile={targetProfile}
      currentUser={currentUser}
      isAdmin={isAdmin}
      friendship={rel}
      posts={posts}
      shorts={shorts}
      likedShortIds={likedShortIds}
      usersMap={usersMap}
      myReactions={myReactions}
      commentsByPost={commentsByPost}
      onBack={onBack}
      onUpdateProfile={onUpdateProfile}
      onSendRequest={onSendRequest}
      onAcceptRequest={onAcceptRequest}
      onRemoveFriendship={onRemoveFriendship}
      onOpenChat={onOpenChat}
      onOpenProfile={onOpenProfile}
      onBlockUser={onBlockUser}
      onReport={onReport}
      onReact={onReact}
      onEditPost={onEditPost}
      onDeletePost={onDeletePost}
      onLoadComments={onLoadComments}
      onAddComment={onAddComment}
      onEditComment={onEditComment}
      onDeleteComment={onDeleteComment}
      onShare={onShare}
      onOpenLikesList={onOpenLikesList}
      onViewPost={onViewPost}
      onToggleShortLike={onToggleShortLike}
      onOpenShortComments={onOpenShortComments}
      onShareShort={onShareShort}
      onDeleteShort={onDeleteShort}
      onOpenShortsTab={onOpenShortsTab}
      onOpenCommunity={onOpenCommunity}
      onOpenCreatorDashboard={
        targetProfile.uid === currentUser.uid ? onOpenCreatorDashboard : undefined
      }
      onOpenSettings={
        targetProfile.uid === currentUser.uid ? onOpenSettings : undefined
      }
      linkedAccounts={creatorSettingsMap[targetProfile.uid]?.linkedAccounts}
      moderationRules={creatorSettingsMap[currentUser.uid]?.moderation}
      topFanIds={creatorSettingsMap[targetProfile.uid]?.fanTools.topFanIds}
      hideReactionCounts={hideReactionCounts}
      sponsoredAd={sponsoredAd}
      onAdEvent={onAdEvent}
      isFollowing={Boolean(followingIds?.has(targetProfile.uid))}
      followingIds={followingIds}
      onToggleFollow={onToggleFollow}
      profileFriends={profileFriends}
      currentUserFriends={currentUserFriends}
      onSaveProfileMeta={onSaveProfileMeta}
      profileFollowers={users.filter((u) => u.uid !== targetProfile.uid).slice(0, Number(targetProfile.followersCount || 0))}
      profileFollowing={
        targetProfile.uid === currentUser.uid && followingIds
          ? users.filter((u) => followingIds.has(u.uid))
          : users.filter((u) => u.uid !== targetProfile.uid).slice(0, Number(targetProfile.followingCount || 0))
      }
      onReportCopyright={onReportCopyright}
      onUpdateCommentAudience={onUpdateCommentAudience}
      rewardCoinsBalance={rewardCoinsBalance}
      rewardCoinsAmount={rewardCoinsAmount}
      yandexRewardEnabled={yandexRewardEnabled}
      onWatchRewardedAd={onWatchRewardedAd}
    />
  );
}

interface PostDetailsRouteProps {
  posts: Post[];
  myOwnPostsAndDrafts: Post[];
  usersMap: Record<string, UserProfile>;
  blockedIds: Set<string>;
  currentUser: UserProfile;
  isAdmin: boolean;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  creatorSettingsMap: Record<string, CreatorSettings>;
  hideReactionCounts?: boolean;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
  onHydrateReaction: (postId: string, type: ReactionType) => void;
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
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
}

function PostDetailsRoute({
  posts,
  myOwnPostsAndDrafts,
  usersMap,
  blockedIds,
  currentUser,
  isAdmin,
  myReactions,
  commentsByPost,
  creatorSettingsMap,
  hideReactionCounts = false,
  sponsoredAd = null,
  onAdEvent,
  onHydrateReaction,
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
}: PostDetailsRouteProps) {
  const { postId } = useParams<{ postId: string }>();
  const decodedPostId = useMemo(() => {
    if (!postId) return '';
    try {
      return decodeURIComponent(postId).trim();
    } catch {
      return postId.trim();
    }
  }, [postId]);

  const localPost = useMemo(() => {
    if (!decodedPostId) return null;
    return (
      posts.find((p) => p.id === decodedPostId) ||
      myOwnPostsAndDrafts.find((p) => p.id === decodedPostId) ||
      null
    );
  }, [decodedPostId, posts, myOwnPostsAndDrafts]);

  const [fetchedPost, setFetchedPost] = useState<Post | null>(null);
  const [fetchedAuthor, setFetchedAuthor] = useState<UserProfile | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFetchedPost(null);
    if (!decodedPostId || localPost) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    getDoc(doc(db, 'posts', decodedPostId))
      .then((snap) => {
        if (!active || !snap.exists()) return;
        const mapped = mapPostDoc(snap.id, snap.data());
        if (mapped.visibility === 'draft' && mapped.authorId !== currentUser.uid) {
          return;
        }
        if (blockedIds.has(mapped.authorId)) {
          return;
        }
        setFetchedPost(mapped);
      })
      .catch(() => {
        // Ignore missing/unauthorized direct post doc cleanly
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [decodedPostId, localPost, currentUser.uid, blockedIds]);

  const activePost = localPost || fetchedPost;

  useEffect(() => {
    if (!activePost) return;
    if (!commentsByPost[activePost.id]) {
      onLoadComments(activePost.id);
    }
  }, [activePost?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activePost || myReactions[activePost.id]) return;
    let active = true;
    getDoc(doc(db, `posts/${activePost.id}/reactions`, currentUser.uid))
      .then((rSnap) => {
        if (active && rSnap.exists()) {
          onHydrateReaction(activePost.id, rSnap.data().type as ReactionType);
        }
      })
      .catch(() => {
        // ignore missing reaction
      });
    return () => {
      active = false;
    };
  }, [activePost?.id, currentUser.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setFetchedAuthor(undefined);
    if (!activePost || usersMap[activePost.authorId]) {
      return;
    }
    let active = true;
    getDoc(doc(db, 'users', activePost.authorId))
      .then((uSnap) => {
        if (active && uSnap.exists()) {
          setFetchedAuthor(mapUserDoc(uSnap.id, uSnap.data()));
        }
      })
      .catch(() => {
        // ignore missing author doc
      });
    return () => {
      active = false;
    };
  }, [activePost?.authorId, usersMap]);

  const visiblePost =
    activePost && !blockedIds.has(activePost.authorId) ? activePost : null;

  return (
    <PostDetailsView
      post={visiblePost}
      loading={loading && !visiblePost}
      authorProfile={visiblePost ? usersMap[visiblePost.authorId] || fetchedAuthor : undefined}
      usersMap={usersMap}
      currentUser={currentUser}
      isAdmin={isAdmin}
      canModerate={isAdmin}
      myReaction={visiblePost ? myReactions[visiblePost.id] || null : null}
      comments={visiblePost ? commentsByPost[visiblePost.id] || [] : []}
      moderationRules={
        visiblePost && visiblePost.authorId === currentUser.uid
          ? creatorSettingsMap[currentUser.uid]?.moderation
          : undefined
      }
      topFanIds={visiblePost ? creatorSettingsMap[visiblePost.authorId]?.fanTools.topFanIds : undefined}
      hideReactionCounts={hideReactionCounts}
      sponsoredAd={sponsoredAd}
      onAdEvent={onAdEvent}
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
    />
  );
}

interface CommunityRouteProps {
  mode: 'page' | 'group';
  items: Community[];
  loading: boolean;
  currentUser: UserProfile;
  isAdmin: boolean;
  posts: Post[];
  usersMap: Record<string, UserProfile>;
  allUsers: UserProfile[];
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  hideReactionCounts?: boolean;
  sponsoredAds?: AdCampaign[];
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
  onSelect: (communityId: string | null) => void;
  onCreate: (payload: CommunityFormPayload) => Promise<void>;
  onUpdate: (community: Community, payload: CommunityFormPayload) => Promise<void>;
  onUpdateRoles: (
    community: Community,
    roles: { admins?: string[]; editors?: string[]; moderators?: string[] },
  ) => Promise<void>;
  onToggleJoin: (community: Community) => Promise<void>;
  onDelete: (community: Community) => Promise<void>;
  onCreatePost: (community: Community, payload: ComposePostPayload) => Promise<void>;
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
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
}

function CommunityRoute({
  mode,
  items,
  loading,
  currentUser,
  isAdmin,
  posts,
  usersMap,
  allUsers,
  myReactions,
  commentsByPost,
  hideReactionCounts = false,
  sponsoredAds = [],
  onAdEvent,
  onSelect,
  onCreate,
  onUpdate,
  onUpdateRoles,
  onToggleJoin,
  onDelete,
  onCreatePost,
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
}: CommunityRouteProps) {
  const { pageId, groupId } = useParams<{ pageId?: string; groupId?: string }>();
  const rawId = mode === 'page' ? pageId : groupId;
  const selectedId = useMemo(() => {
    if (!rawId) return null;
    try {
      return decodeURIComponent(rawId);
    } catch {
      return rawId;
    }
  }, [rawId]);

  return (
    <CommunitySpaceView
      mode={mode}
      items={items}
      loading={loading}
      selectedId={selectedId}
      currentUser={currentUser}
      isAdmin={isAdmin}
      posts={posts}
      usersMap={usersMap}
      allUsers={allUsers}
      myReactions={myReactions}
      commentsByPost={commentsByPost}
      hideReactionCounts={hideReactionCounts}
      sponsoredAds={sponsoredAds}
      onAdEvent={onAdEvent}
      onSelect={onSelect}
      onCreate={onCreate}
      onUpdate={onUpdate}
      onUpdateRoles={onUpdateRoles}
      onToggleJoin={onToggleJoin}
      onDelete={onDelete}
      onCreatePost={onCreatePost}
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
    />
  );
}

function ChatRoute({
  currentUser,
  users,
  blockedIds,
  onSelectThread,
  onBack,
}: {
  currentUser: UserProfile;
  users: UserProfile[];
  blockedIds: Set<string>;
  onSelectThread: (otherUid: string | null) => void;
  onBack: () => void;
}) {
  const { otherUserId } = useParams<{ otherUserId?: string }>();
  const resolvedOtherUid = useMemo(() => {
    if (!otherUserId) return null;
    try {
      return decodeURIComponent(otherUserId);
    } catch {
      return otherUserId;
    }
  }, [otherUserId]);

  return (
    <ChatView
      currentUser={currentUser}
      users={users}
      blockedIds={blockedIds}
      selectedOtherUserId={resolvedOtherUid}
      onSelectThread={onSelectThread}
      onBack={onBack}
    />
  );
}

const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  bkashNumber: '',
  bkashType: 'Personal / Merchant',
  nagadNumber: '',
  nagadType: 'Personal / Merchant',
  rocketNumber: '',
  rocketType: 'Personal / Merchant',
  upayNumber: '',
  upayType: 'Personal / Merchant',
  bankDetails: '',
  instructions:
    'Complete Send Money or Payment for your ad budget and provide the sender number and Transaction ID (TrxID) below.',
  allowCustomAdBudget: true,
  packagesInitialized: false,
  updatedAtMs: 0,
};

function BondhumelaApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language, setLanguage, formatNumber } = useLanguage();
  const isBn = language === 'bn';

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userPrivateInfo, setUserPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [dbUsers, setDbUsers] = useState<UserProfile[]>([]);
  const [dbPosts, setDbPosts] = useState<Post[]>([]);
  const [dbAnnouncements, setDbAnnouncements] = useState<Announcement[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserBlock[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [myReports, setMyReports] = useState<ReportItem[]>([]);
  const [copyrightTarget, setCopyrightTarget] = useState<CopyrightTarget | null>(null);
  const [copyrightStrikes, setCopyrightStrikes] = useState<CopyrightStrike[]>([]);
  const [privacyDefaults, setPrivacyDefaults] = useState<PrivacyGlobalDefaults>({
    followersVisibility: 'public',
    followingVisibility: 'public',
    friendsVisibility: 'public',
    whoCanFollow: 'public',
    publicPostComments: 'public',
    publicPostNotifications: 'public',
    publicProfileInfo: 'public',
    updatedAtMs: 0,
  });

  const [pages, setPages] = useState<Community[]>([]);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [groups, setGroups] = useState<Community[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);

  const [shorts, setShorts] = useState<ShortVideo[]>([]);
  const [shortsLoading, setShortsLoading] = useState(true);
  const [likedShortIds, setLikedShortIds] = useState<Record<string, boolean>>({});
  const [commentsByShort, setCommentsByShort] = useState<Record<string, ShortComment[]>>({});
  const [feedCommentShort, setFeedCommentShort] = useState<ShortVideo | null>(null);
  const [feedShortCommentLoading, setFeedShortCommentLoading] = useState(false);

  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceItem[]>([]);
  const [marketplaceLoading, setMarketplaceLoading] = useState(true);

  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [adPackages, setAdPackages] = useState<AdPackage[]>([]);
  const [adPackagesLoading, setAdPackagesLoading] = useState(true);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);

  const [monetizationConfig, setMonetizationConfig] = useState<MonetizationConfig>({
    ...DEFAULT_MONETIZATION_CONFIG,
    updatedAtMs: 0,
  });
  const [adRevenueConfig, setAdRevenueConfig] = useState<AdRevenueConfig>({
    ...DEFAULT_AD_REVENUE_CONFIG,
    updatedAtMs: 0,
  });
  const [adsControlConfig, setAdsControlConfig] = useState<AdsControlConfig>({
    ...DEFAULT_ADS_CONTROL_CONFIG,
    updatedAtMs: 0,
  });
  const [adNetworkEvents, setAdNetworkEvents] = useState<AdNetworkEvent[]>([]);
  const [rewardedModalOpen, setRewardedModalOpen] = useState(false);
  const { settings: yandexAdsSettings } = useYandexAds();
  const [yandexRewardedOpen, setYandexRewardedOpen] = useState(false);
  const [yandexCoins, setYandexCoins] = useState(0);
  const [monetizationApps, setMonetizationApps] = useState<MonetizationApplication[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>([]);
  const [adminRevenueEntries, setAdminRevenueEntries] = useState<AdminRevenueEntry[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [adFundRequests, setAdFundRequests] = useState<AdFundRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [events, setEvents] = useState<SocialEvent[]>([]);
  const [fundraisers, setFundraisers] = useState<FundraiserItem[]>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const featureFlags = useFeatureFlags(currentUser, isAdmin, Boolean(firebaseUser));

  const [myOwnPostsAndDrafts, setMyOwnPostsAndDrafts] = useState<Post[]>([]);
  const [creatorSettingsMap, setCreatorSettingsMap] = useState<Record<string, CreatorSettings>>({});
  const [sentInvites, setSentInvites] = useState<PageInvite[]>([]);
  const [receivedInvites, setReceivedInvites] = useState<PageInvite[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);

  const [myReactions, setMyReactions] = useState<Record<string, ReactionType>>({});
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>({});

  const [shareTarget, setShareTarget] = useState<Post | null>(null);
  const [likesModalPost, setLikesModalPost] = useState<Post | null>(null);
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);

  useEffect(() => {
    const uid = firebaseUser?.uid;
    setYandexCoins(loadYandexCoins(uid));
    if (!uid) {
      setSavedPostIds([]);
      return;
    }
    try {
      const raw = localStorage.getItem(`bondhumela_saved_${uid}`);
      if (!raw) {
        setSavedPostIds([]);
        return;
      }
      const parsed = JSON.parse(raw);
      setSavedPostIds(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
    } catch {
      setSavedPostIds([]);
    }
  }, [firebaseUser?.uid]);

  const handleToggleSavePost = useCallback(
    (postId: string) => {
      const uid = firebaseUser?.uid;
      setSavedPostIds((prev) => {
        const exists = prev.includes(postId);
        const next = exists ? prev.filter((id) => id !== postId) : [postId, ...prev];
        if (uid) {
          try {
            localStorage.setItem(`bondhumela_saved_${uid}`, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
        return next;
      });
    },
    [firebaseUser?.uid],
  );

  const savedPostIdSet = useMemo(() => new Set(savedPostIds), [savedPostIds]);

  const [localDarkPref, setLocalDarkPref] = useState<'light' | 'dark' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('bondhumela_dark_mode');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });
  const [sessionMinutesToday, setSessionMinutesToday] = useState<number>(() => {
    try {
      const todayKey = `bondhumela_time_${new Date().toISOString().slice(0, 10)}`;
      return Number(localStorage.getItem(todayKey) || 0);
    } catch {
      return 0;
    }
  });
  const viewedPostIdsRef = useRef<Set<string>>(new Set());
  const viewedShortIdsRef = useRef<Set<string>>(new Set());
  const recordedAdEventsRef = useRef<Set<string>>(new Set());
  const recordedAdImpressionsRef = useRef<Set<string>>(new Set());
  const recordedNetworkAdEventsRef = useRef<Set<string>>(new Set());
  const timeLimitAlertedRef = useRef(false);

  // Redirect legacy /?post=ID links cleanly to /post/ID
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const legacyPostId = params.get('post');
    if (legacyPostId && location.pathname === '/') {
      navigate(`/post/${encodeURIComponent(legacyPostId)}`, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    postId: string;
    targetAuthorId: string;
    targetPreview: string;
  } | null>(null);

  const [toast, setToast] = useState('');
  const [authRefreshTick, setAuthRefreshTick] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  // Test Firestore connectivity on mount
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, [authRefreshTick]);

  // Bootstrap profile + admin check once signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setCurrentUser(null);
      setIsAdmin(false);
      return;
    }

    let cancelled = false;
    const uid = firebaseUser.uid;

    async function bootstrap() {
      const userRef = doc(db, 'users', uid);
      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (err) {
        // Retry once after refreshing the ID token in case auth token wasn't synced yet
        try {
          await firebaseUser!.getIdToken(true);
          snap = await getDoc(userRef);
        } catch (retryErr) {
          if (!cancelled) {
            console.warn('Bootstrap get user warning:', retryErr);
            const fallbackName = (
              firebaseUser!.displayName ||
              firebaseUser!.email?.split('@')[0] ||
              'New Friend'
            )
              .trim()
              .slice(0, LIMITS.DISPLAY_NAME_MAX);
            setCurrentUser({
              uid,
              displayName: fallbackName,
              bio: '',
              city: '',
              photoUrl: (firebaseUser!.photoURL || '').slice(0, LIMITS.PHOTO_MAX),
              coverUrl: '',
              isBlocked: false,
              isSample: false,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            });
            setIsAdmin(
              Boolean(firebaseUser!.emailVerified) &&
                (firebaseUser!.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase(),
            );
          }
          return;
        }
      }

      const fallbackName = (
        firebaseUser!.displayName ||
        firebaseUser!.email?.split('@')[0] ||
        'New Friend'
      )
        .trim()
        .slice(0, LIMITS.DISPLAY_NAME_MAX);

      const emailPrefix = (firebaseUser!.email || '').split('@')[0] || '';
      const computedNameLower = `${fallbackName} ${emailPrefix}`
        .trim()
        .toLowerCase()
        .slice(0, LIMITS.NAME_LOWER_MAX);

      if (!snap.exists()) {
        try {
          await setDoc(userRef, {
            uid,
            displayName: fallbackName,
            nameLower: computedNameLower,
            bio: '',
            city: '',
            photoUrl: (firebaseUser!.photoURL || '').slice(0, LIMITS.PHOTO_MAX),
            coverUrl: '',
            isBlocked: false,
            isSample: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Bootstrap create user profile warning:', err);
          if (!cancelled) {
            setCurrentUser({
              uid,
              displayName: fallbackName,
              bio: '',
              city: '',
              photoUrl: (firebaseUser!.photoURL || '').slice(0, LIMITS.PHOTO_MAX),
              coverUrl: '',
              isBlocked: false,
              isSample: false,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            });
          }
        }

        try {
          const privRef = doc(db, `users/${uid}/private`, 'info');
          const privSnap = await getDoc(privRef);
          if (!privSnap.exists()) {
            await setDoc(privRef, {
              uid,
              email: (firebaseUser!.email || '').slice(0, 160),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Bootstrap private info warning:', err);
        }
      } else if (!snap.data()?.nameLower) {
        try {
          const existingName = String(snap.data()?.displayName || fallbackName);
          await updateDoc(userRef, {
            nameLower: `${existingName} ${emailPrefix}`
              .trim()
              .toLowerCase()
              .slice(0, LIMITS.NAME_LOWER_MAX),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          // Do not crash login if a legacy user document has fields outside current schema
          console.warn('Bootstrap nameLower backfill skipped:', err);
        }
      }

      let adminDocExists = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        adminDocExists = adminSnap.exists();
      } catch (err) {
        console.warn('Bootstrap admin lookup warning:', err);
      }

      const adminCheck =
        Boolean(firebaseUser!.emailVerified) &&
        ((firebaseUser!.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase() || adminDocExists);

      if (!cancelled) {
        setIsAdmin(adminCheck);
      }
    }

    bootstrap();

    // Live own profile listener
    const unsubMe = onSnapshot(
      doc(db, 'users', uid),
      (docSnap) => {
        if (docSnap.exists()) {
          setCurrentUser(mapUserDoc(docSnap.id, docSnap.data()));
        }
      },
      (err) => console.warn(`Profile snapshot warning (users/${uid}):`, err),
    );

    return () => {
      cancelled = true;
      unsubMe();
    };
  }, [authReady, firebaseUser, authRefreshTick]);

  // Core Firestore listeners (only when signed in)
  const verifiedUid = authReady && firebaseUser ? firebaseUser.uid : null;

  useEffect(() => {
    if (!verifiedUid) return;

    const usersQ = isAdmin
      ? query(collection(db, 'users'), limit(100))
      : query(collection(db, 'users'), where('isBlocked', '==', false), limit(100));

    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const list: UserProfile[] = snap.docs.map((d) => mapUserDoc(d.id, d.data()));
        setDbUsers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
    );

    const postsQ = query(
      collection(db, 'posts'),
      where('visibility', '==', 'public'),
      limit(150),
    );
    const unsubPosts = onSnapshot(
      postsQ,
      (snap) => {
        const list: Post[] = snap.docs
          .map((d) => mapPostDoc(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setDbPosts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts'),
    );

    const annQ = query(
      collection(db, 'announcements'),
      where('active', '==', true),
      limit(10),
    );
    const unsubAnn = onSnapshot(
      annQ,
      (snap) => {
        const list: Announcement[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              authorName: String(data.authorName || ''),
              title: String(data.title || ''),
              body: String(data.body || ''),
              active: Boolean(data.active),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setDbAnnouncements(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'announcements'),
    );

    const friendsQ = query(
      collection(db, 'friendships'),
      where('users', 'array-contains', verifiedUid),
      limit(60),
    );
    const unsubFriends = onSnapshot(
      friendsQ,
      (snap) => {
        const list: Friendship[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            users: data.users as [string, string],
            requesterId: String(data.requesterId || ''),
            recipientId: String(data.recipientId || ''),
            requesterName: String(data.requesterName || ''),
            requesterPhoto: String(data.requesterPhoto || ''),
            recipientName: String(data.recipientName || ''),
            recipientPhoto: String(data.recipientPhoto || ''),
            status: (data.status === 'accepted' ? 'accepted' : 'pending') as
              | 'pending'
              | 'accepted',
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
          };
        });
        setFriendships(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendships'),
    );

    const notifQ = query(
      collection(db, 'notifications'),
      where('recipientId', '==', verifiedUid),
      limit(40),
    );
    const unsubNotifs = onSnapshot(
      notifQ,
      (snap) => {
        const list: NotificationItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              recipientId: String(data.recipientId || ''),
              actorId: String(data.actorId || ''),
              actorName: String(data.actorName || ''),
              actorPhoto: String(data.actorPhoto || ''),
              type: data.type as NotificationItem['type'],
              title: String(data.title || ''),
              postId: String(data.postId || ''),
              read: Boolean(data.read),
              createdAtMs: tsToMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    const blocksPath = `users/${verifiedUid}/blocks`;
    const blocksQ = query(
      collection(db, blocksPath),
      where('blockerId', '==', verifiedUid),
      limit(50),
    );
    const unsubBlocks = onSnapshot(
      blocksQ,
      (snap) => {
        const list: UserBlock[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            blockerId: String(data.blockerId || verifiedUid),
            blockedUserId: String(data.blockedUserId || d.id),
            blockedName: String(data.blockedName || 'Member'),
            createdAtMs: tsToMs(data.createdAt),
          };
        });
        setBlockedUsers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, blocksPath),
    );

    return () => {
      unsubUsers();
      unsubPosts();
      unsubAnn();
      unsubFriends();
      unsubNotifs();
      unsubBlocks();
    };
  }, [verifiedUid, isAdmin]);

  // Pages, Groups, Shorts, Marketplace, Ads & PaymentConfig listeners
  useEffect(() => {
    if (!verifiedUid) return;

    const mapCommunityDoc = (
      d: { id: string; data: () => Record<string, unknown> },
      fallbackType: 'page' | 'group',
    ): Community => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        type: (data.type === 'group' || data.type === 'page'
          ? data.type
          : fallbackType) as 'page' | 'group',
        category: String(data.category || 'অন্যান্য'),
        description: String(data.description || ''),
        coverUrl: String(data.coverUrl || ''),
        profileUrl: String(data.profileUrl || ''),
        creatorId: String(data.creatorId || ''),
        creatorName: String(data.creatorName || ''),
        members: Array.isArray(data.members) ? (data.members as string[]) : [],
        memberCount: Number(data.memberCount || 0),
        admins: Array.isArray(data.admins) ? (data.admins as string[]) : [],
        editors: Array.isArray(data.editors) ? (data.editors as string[]) : [],
        moderators: Array.isArray(data.moderators) ? (data.moderators as string[]) : [],
        isVerified: Boolean(data.isVerified),
        monetizationStatus: (data.monetizationStatus === 'pending' ||
        data.monetizationStatus === 'approved' ||
        data.monetizationStatus === 'rejected'
          ? data.monetizationStatus
          : 'none') as Community['monetizationStatus'],
        walletBalance: Number(data.walletBalance || 0),
        createdAtMs: tsToMs(data.createdAt),
        updatedAtMs: tsToMs(data.updatedAt),
      };
    };

    setPagesLoading(true);
    const pagesQ = query(collection(db, 'pages'), where('type', '==', 'page'), limit(60));
    const unsubPages = onSnapshot(
      pagesQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapCommunityDoc(d, 'page'))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setPages(list);
        setPagesLoading(false);
      },
      (err) => {
        setPagesLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'pages');
      },
    );

    setGroupsLoading(true);
    const groupsQ = query(collection(db, 'groups'), where('type', '==', 'group'), limit(60));
    const unsubGroups = onSnapshot(
      groupsQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapCommunityDoc(d, 'group'))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setGroups(list);
        setGroupsLoading(false);
      },
      (err) => {
        setGroupsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'groups');
      },
    );

    setShortsLoading(true);
    const shortsQ = query(
      collection(db, 'shorts'),
      where('sourceType', 'in', ['upload', 'youtube', 'direct']),
      limit(40),
    );
    const unsubShorts = onSnapshot(
      shortsQ,
      (snap) => {
        const list: ShortVideo[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              authorName: String(data.authorName || ''),
              authorPhoto: String(data.authorPhoto || ''),
              title: String(data.title || ''),
              videoUrl: String(data.videoUrl || ''),
              sourceType: (data.sourceType === 'upload'
                ? 'upload'
                : data.sourceType === 'youtube'
                  ? 'youtube'
                  : 'direct') as ShortVideo['sourceType'],
              likeCount: Number(data.likeCount || 0),
              commentCount: Number(data.commentCount || 0),
              shareCount: Number(data.shareCount || 0),
              viewCount: Number(data.viewCount || 0),
              mentions: Array.isArray(data.mentions) ? (data.mentions as string[]) : [],
              telegramFileId: String(data.telegramFileId || ''),
              telegramFileUniqueId: String(data.telegramFileUniqueId || ''),
              telegramMessageId: Number(data.telegramMessageId || 0),
              telegramMessageUrl: String(data.telegramMessageUrl || ''),
              telegramFileSize: Number(data.telegramFileSize || 0),
              telegramBackupStatus: (data.telegramBackupStatus === 'synced' ||
              data.telegramBackupStatus === 'backup_pending' ||
              data.telegramBackupStatus === 'failed' ||
              data.telegramBackupStatus === 'none'
                ? data.telegramBackupStatus
                : undefined) as ShortVideo['telegramBackupStatus'],
              telegramBackupError: String(data.telegramBackupError || ''),
              telegramLastBackupAtMs: Number(data.telegramLastBackupAtMs || 0),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setShorts(list);
        setShortsLoading(false);
      },
      (err) => {
        setShortsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'shorts');
      },
    );

    const mapMarketplaceDoc = (d: {
      id: string;
      data: () => Record<string, unknown>;
    }): MarketplaceItem => {
      const data = d.data();
      return {
        id: d.id,
        sellerId: String(data.sellerId || ''),
        sellerName: String(data.sellerName || ''),
        sellerPhoto: String(data.sellerPhoto || ''),
        title: String(data.title || ''),
        price: Number(data.price || 0),
        category: String(data.category || 'অন্যান্য') as MarketplaceItem['category'],
        condition: data.condition === 'used' ? 'used' : 'new',
        location: String(data.location || ''),
        description: String(data.description || ''),
        contactPhone: String(data.contactPhone || ''),
        images: Array.isArray(data.images) ? (data.images as string[]) : [],
        status: data.status === 'sold' ? 'sold' : 'active',
        isApproved: Boolean(data.isApproved),
        isFeatured: Boolean(data.isFeatured),
        createdAtMs: tsToMs(data.createdAt),
        updatedAtMs: tsToMs(data.updatedAt),
      };
    };

    setMarketplaceLoading(true);
    let approvedMarketDocs: MarketplaceItem[] = [];
    let ownMarketDocs: MarketplaceItem[] = [];
    const syncMarketplace = () => {
      const map = new Map<string, MarketplaceItem>();
      approvedMarketDocs.forEach((m) => map.set(m.id, m));
      ownMarketDocs.forEach((m) => map.set(m.id, m));
      setMarketplaceItems(
        Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs),
      );
      setMarketplaceLoading(false);
    };

    let unsubMarketMain: () => void;
    let unsubMarketOwn: (() => void) | null = null;
    if (isAdmin) {
      unsubMarketMain = onSnapshot(
        query(collection(db, 'marketplace'), where('status', 'in', ['active', 'sold']), limit(80)),
        (snap) => {
          approvedMarketDocs = snap.docs.map(mapMarketplaceDoc);
          syncMarketplace();
        },
        (err) => {
          setMarketplaceLoading(false);
          handleFirestoreError(err, OperationType.LIST, 'marketplace');
        },
      );
    } else {
      unsubMarketMain = onSnapshot(
        query(collection(db, 'marketplace'), where('isApproved', '==', true), limit(80)),
        (snap) => {
          approvedMarketDocs = snap.docs.map(mapMarketplaceDoc);
          syncMarketplace();
        },
        (err) => {
          setMarketplaceLoading(false);
          handleFirestoreError(err, OperationType.LIST, 'marketplace');
        },
      );
      unsubMarketOwn = onSnapshot(
        query(collection(db, 'marketplace'), where('sellerId', '==', verifiedUid), limit(40)),
        (snap) => {
          ownMarketDocs = snap.docs.map(mapMarketplaceDoc);
          syncMarketplace();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'marketplace'),
      );
    }

    const mapAdDoc = (d: { id: string; data: () => Record<string, unknown> }): AdCampaign => {
      const data = d.data();
      return {
        id: d.id,
        advertiserId: String(data.advertiserId || ''),
        advertiserName: String(data.advertiserName || ''),
        advertiserPhoto: String(data.advertiserPhoto || ''),
        title: String(data.title || ''),
        targetType: (data.targetType || 'post') as AdCampaign['targetType'],
        targetId: String(data.targetId || ''),
        targetUrl: String(data.targetUrl || ''),
        ctaLabel: String(data.ctaLabel || ''),
        description: String(data.description || ''),
        mediaUrl: String(data.mediaUrl || ''),
        mediaType: (data.mediaType || 'none') as AdCampaign['mediaType'],
        packageId: String(data.packageId || ''),
        packageName: String(data.packageName || ''),
        budget: Number(data.budget || 0),
        durationDays: Number(data.durationDays || 1),
        paymentMethod: (data.paymentMethod || 'bkash') as AdCampaign['paymentMethod'],
        senderNumber: String(data.senderNumber || ''),
        transactionId: String(data.transactionId || ''),
        status: (data.status || 'pending') as AdCampaign['status'],
        autoPublished: Boolean(data.autoPublished),
        source: data.source ? (data.source as AdCampaign['source']) : undefined,
        adminNote: String(data.adminNote || ''),
        clicks: Number(data.clicks || 0),
        impressions: Number(data.impressions || 0),
        budgetUsed: Number(data.budgetUsed || 0),
        lastRatePerView:
          typeof data.lastRatePerView === 'number' ? data.lastRatePerView : undefined,
        createdAtMs: tsToMs(data.createdAt),
        updatedAtMs: tsToMs(data.updatedAt),
      };
    };

    setAdsLoading(true);
    let approvedAdDocs: AdCampaign[] = [];
    let ownAdDocs: AdCampaign[] = [];
    const syncAds = () => {
      const map = new Map<string, AdCampaign>();
      approvedAdDocs.forEach((a) => map.set(a.id, a));
      ownAdDocs.forEach((a) => map.set(a.id, a));
      setAds(Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs));
      setAdsLoading(false);
    };

    let unsubAdsMain: () => void;
    let unsubAdsOwn: (() => void) | null = null;
    if (isAdmin) {
      unsubAdsMain = onSnapshot(
        query(
          collection(db, 'ads'),
          where('status', 'in', ['pending', 'approved', 'active', 'paused', 'low_balance', 'rejected']),
          limit(60),
        ),
        (snap) => {
          approvedAdDocs = snap.docs.map(mapAdDoc);
          syncAds();
        },
        (err) => {
          setAdsLoading(false);
          handleFirestoreError(err, OperationType.LIST, 'ads');
        },
      );
    } else {
      unsubAdsMain = onSnapshot(
        query(collection(db, 'ads'), where('status', 'in', ['approved', 'active']), limit(20)),
        (snap) => {
          approvedAdDocs = snap.docs.map(mapAdDoc);
          syncAds();
        },
        (err) => {
          setAdsLoading(false);
          handleFirestoreError(err, OperationType.LIST, 'ads');
        },
      );
      unsubAdsOwn = onSnapshot(
        query(collection(db, 'ads'), where('advertiserId', '==', verifiedUid), limit(30)),
        (snap) => {
          ownAdDocs = snap.docs.map(mapAdDoc);
          syncAds();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'ads'),
      );
    }

    setAdPackagesLoading(true);
    const adPackagesQ = isAdmin
      ? query(collection(db, 'adPackages'), where('isActive', 'in', [true, false]), limit(50))
      : query(collection(db, 'adPackages'), where('isActive', '==', true), limit(50));
    const unsubAdPackages = onSnapshot(
      adPackagesQ,
      (snap) => {
        const list: AdPackage[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              price: Number(data.price || 100),
              durationDays: Number(data.durationDays || 1),
              estimatedReach: String(data.estimatedReach || ''),
              features: Array.isArray(data.features) ? (data.features as string[]) : [],
              isActive: Boolean(data.isActive),
              sortOrder: Number(data.sortOrder ?? 1),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort(
            (a, b) =>
              a.sortOrder - b.sortOrder ||
              a.price - b.price ||
              a.createdAtMs - b.createdAtMs,
          );
        setAdPackages(list);
        setAdPackagesLoading(false);
      },
      (err) => {
        setAdPackagesLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'adPackages');
      },
    );

    const unsubPaymentCfg = onSnapshot(
      doc(db, 'settings', 'paymentConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setPaymentConfig({
            bkashNumber: String(d.bkashNumber || ''),
            bkashType: String(d.bkashType || DEFAULT_PAYMENT_CONFIG.bkashType),
            nagadNumber: String(d.nagadNumber || ''),
            nagadType: String(d.nagadType || DEFAULT_PAYMENT_CONFIG.nagadType),
            rocketNumber: String(d.rocketNumber || ''),
            rocketType: String(d.rocketType || DEFAULT_PAYMENT_CONFIG.rocketType),
            upayNumber: String(d.upayNumber || ''),
            upayType: String(d.upayType || DEFAULT_PAYMENT_CONFIG.upayType),
            bankDetails: String(d.bankDetails || ''),
            instructions: String(d.instructions || DEFAULT_PAYMENT_CONFIG.instructions),
            allowCustomAdBudget:
              d.allowCustomAdBudget !== undefined ? Boolean(d.allowCustomAdBudget) : true,
            packagesInitialized: Boolean(d.packagesInitialized),
            updatedAtMs: tsToMs(d.updatedAt),
          });
        } else {
          setPaymentConfig(DEFAULT_PAYMENT_CONFIG);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/paymentConfig'),
    );

    return () => {
      unsubPages();
      unsubGroups();
      unsubShorts();
      unsubMarketMain();
      unsubMarketOwn?.();
      unsubAdsMain();
      unsubAdsOwn?.();
      unsubAdPackages();
      unsubPaymentCfg();
    };
  }, [verifiedUid, isAdmin]);

  // Creator Dashboard listeners (drafts, creatorSettings, pageInvites, supportTickets)
  useEffect(() => {
    if (!verifiedUid) {
      setMyOwnPostsAndDrafts([]);
      setCreatorSettingsMap({});
      setSentInvites([]);
      setReceivedInvites([]);
      setSupportTickets([]);
      return;
    }

    const myPostsQ = query(
      collection(db, 'posts'),
      where('authorId', '==', verifiedUid),
      limit(60),
    );
    const unsubMyPosts = onSnapshot(
      myPostsQ,
      (snap) => {
        const list: Post[] = snap.docs
          .map((d) => mapPostDoc(d.id, d.data()))
          .filter((p) => !p.isSample)
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMyOwnPostsAndDrafts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts'),
    );

    const creatorQ = isAdmin
      ? query(
          collection(db, 'creatorSettings'),
          where('scopeType', 'in', ['profile', 'page']),
          limit(80),
        )
      : query(collection(db, 'creatorSettings'), where('ownerId', '==', verifiedUid), limit(40));

    const unsubCreatorSettings = onSnapshot(
      creatorQ,
      (snap) => {
        const record: Record<string, CreatorSettings> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          const scopeType = data.scopeType === 'page' ? 'page' : 'profile';
          const ownerId = String(data.ownerId || verifiedUid);
          const def = createDefaultCreatorSettings(d.id, scopeType, ownerId);
          const mon = (data.monetization || {}) as Partial<MonetizationSettings>;
          const mod = (data.moderation || {}) as Partial<ModerationRuleSettings>;
          const linked = (data.linkedAccounts || {}) as Partial<LinkedAccounts>;
          const fan = (data.fanTools || {}) as Partial<FanEngagementTools>;
          record[d.id] = {
            scopeId: d.id,
            scopeType,
            ownerId,
            monetization: {
              stars: mon.stars || def.monetization.stars,
              reelsAds: mon.reelsAds || def.monetization.reelsAds,
              inStream: mon.inStream || def.monetization.inStream,
              subscriptions: mon.subscriptions || def.monetization.subscriptions,
              bonuses: mon.bonuses || def.monetization.bonuses,
              adminOverrideNote: String(mon.adminOverrideNote || ''),
            },
            moderation: {
              enabled: Boolean(mod.enabled),
              blockLinks: Boolean(mod.blockLinks),
              hideSpam: mod.hideSpam !== undefined ? Boolean(mod.hideSpam) : true,
              blockedWords: Array.isArray(mod.blockedWords) ? (mod.blockedWords as string[]) : [],
            },
            linkedAccounts: {
              instagram: String(linked.instagram || ''),
              whatsapp: String(linked.whatsapp || ''),
              youtube: String(linked.youtube || ''),
              tiktok: String(linked.tiktok || ''),
              website: String(linked.website || ''),
            },
            fanTools: {
              topFanBadgeEnabled:
                fan.topFanBadgeEnabled !== undefined ? Boolean(fan.topFanBadgeEnabled) : true,
              topFanIds: Array.isArray(fan.topFanIds) ? (fan.topFanIds as string[]) : [],
              welcomeMessage: String(fan.welcomeMessage || def.fanTools.welcomeMessage),
            },
            policyStatus: (data.policyStatus === 'warning' || data.policyStatus === 'restricted'
              ? data.policyStatus
              : 'clean') as PolicyStatus,
            policyNote: String(data.policyNote || ''),
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
          };
        });
        setCreatorSettingsMap(record);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'creatorSettings'),
    );

    const mapInvite = (d: { id: string; data: () => Record<string, unknown> }): PageInvite => {
      const data = d.data();
      return {
        id: d.id,
        inviterId: String(data.inviterId || ''),
        inviterName: String(data.inviterName || ''),
        inviterPhoto: String(data.inviterPhoto || ''),
        recipientId: String(data.recipientId || ''),
        recipientName: String(data.recipientName || ''),
        targetType: data.targetType === 'group' ? 'group' : 'page',
        targetId: String(data.targetId || ''),
        targetName: String(data.targetName || ''),
        status: (data.status === 'accepted' || data.status === 'declined'
          ? data.status
          : 'pending') as PageInvite['status'],
        createdAtMs: tsToMs(data.createdAt),
        updatedAtMs: tsToMs(data.updatedAt),
      };
    };

    const unsubSentInvites = onSnapshot(
      query(collection(db, 'pageInvites'), where('inviterId', '==', verifiedUid), limit(40)),
      (snap) => {
        setSentInvites(snap.docs.map(mapInvite).sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'pageInvites'),
    );

    const unsubReceivedInvites = onSnapshot(
      query(collection(db, 'pageInvites'), where('recipientId', '==', verifiedUid), limit(40)),
      (snap) => {
        setReceivedInvites(snap.docs.map(mapInvite).sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'pageInvites'),
    );

    const ticketsQ = isAdmin
      ? query(
          collection(db, 'supportTickets'),
          where('status', 'in', ['open', 'in_review', 'resolved']),
          limit(60),
        )
      : query(collection(db, 'supportTickets'), where('userId', '==', verifiedUid), limit(40));

    const unsubTickets = onSnapshot(
      ticketsQ,
      (snap) => {
        const list: SupportTicket[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              userName: String(data.userName || ''),
              userPhoto: String(data.userPhoto || ''),
              category: String(data.category || 'other') as SupportTicketCategory,
              subject: String(data.subject || ''),
              message: String(data.message || ''),
              screenshotUrl: data.screenshotUrl ? String(data.screenshotUrl) : undefined,
              status: (data.status === 'in_review' || data.status === 'resolved'
                ? data.status
                : 'open') as SupportTicket['status'],
              adminReply: String(data.adminReply || ''),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSupportTickets(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supportTickets'),
    );

    return () => {
      unsubMyPosts();
      unsubCreatorSettings();
      unsubSentInvites();
      unsubReceivedInvites();
      unsubTickets();
    };
  }, [verifiedUid, isAdmin]);

  // Monetization, Verification, Withdrawals, Revenue, Private Info, Dark Mode & Session Time listeners
  useEffect(() => {
    if (!verifiedUid) {
      setUserPrivateInfo(null);
      setMonetizationApps([]);
      setWithdrawalRequests([]);
      setVerificationRequests([]);
      setAdminRevenueEntries([]);
      return;
    }

    const unsubPrivate = onSnapshot(
      doc(db, `users/${verifiedUid}/private`, 'info'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setUserPrivateInfo({
            uid: String(d.uid || verifiedUid),
            email: String(d.email || ''),
            contactEmail: d.contactEmail ? String(d.contactEmail) : '',
            phone: d.phone ? String(d.phone) : '',
            birthday: d.birthday ? String(d.birthday) : '',
            country: d.country ? String(d.country) : '',
            createdAtMs: tsToMs(d.createdAt),
            updatedAtMs: tsToMs(d.updatedAt),
          });
        } else {
          setUserPrivateInfo(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${verifiedUid}/private/info`),
    );

    const unsubMonConfig = onSnapshot(
      doc(db, 'settings', 'monetizationConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setMonetizationConfig({
            requiredFollowers: Number(d.requiredFollowers ?? DEFAULT_MONETIZATION_CONFIG.requiredFollowers),
            requiredViews: Number(d.requiredViews ?? DEFAULT_MONETIZATION_CONFIG.requiredViews),
            requiredPosts: Number(d.requiredPosts ?? DEFAULT_MONETIZATION_CONFIG.requiredPosts),
            adRevenuePerEvent: Number(d.adRevenuePerEvent ?? DEFAULT_MONETIZATION_CONFIG.adRevenuePerEvent),
            ratePerViewPost: Number(d.ratePerViewPost ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewPost ?? 0.05),
            ratePerViewVideo: Number(d.ratePerViewVideo ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewVideo ?? 0.15),
            ratePerViewShort: Number(d.ratePerViewShort ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewShort ?? 0.1),
            creatorSharePercent: Number(d.creatorSharePercent ?? 50),
            minWithdrawalAmount: Number(d.minWithdrawalAmount ?? DEFAULT_MONETIZATION_CONFIG.minWithdrawalAmount),
            updatedAtMs: tsToMs(d.updatedAt),
          });
        } else {
          setMonetizationConfig({ ...DEFAULT_MONETIZATION_CONFIG, updatedAtMs: 0 });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/monetizationConfig'),
    );

    const unsubAdRevConfig = onSnapshot(
      doc(db, 'settings', 'adRevenueConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setAdRevenueConfig({
            advertiserRatePerView: Number(
              d.advertiserRatePerView ?? DEFAULT_AD_REVENUE_CONFIG.advertiserRatePerView,
            ),
            creatorRatePerView: Number(
              d.creatorRatePerView ?? DEFAULT_AD_REVENUE_CONFIG.creatorRatePerView,
            ),
            postViewRate: Number(d.postViewRate ?? DEFAULT_AD_REVENUE_CONFIG.postViewRate),
            videoViewRate: Number(d.videoViewRate ?? DEFAULT_AD_REVENUE_CONFIG.videoViewRate),
            shortViewRate: Number(d.shortViewRate ?? DEFAULT_AD_REVENUE_CONFIG.shortViewRate),
            impressionCooldownSeconds: Number(
              d.impressionCooldownSeconds ?? DEFAULT_AD_REVENUE_CONFIG.impressionCooldownSeconds,
            ),
            autoPublishFundedAds:
              typeof d.autoPublishFundedAds === 'boolean'
                ? d.autoPublishFundedAds
                : DEFAULT_AD_REVENUE_CONFIG.autoPublishFundedAds,
            updatedAtMs: tsToMs(d.updatedAt),
          });
        } else {
          setAdRevenueConfig({ ...DEFAULT_AD_REVENUE_CONFIG, updatedAtMs: 0 });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'settings/adRevenueConfig'),
    );

    const unsubAdsControl = onSnapshot(
      doc(db, 'settings', 'adsControlConfig'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<AdsControlConfig> & { updatedAt?: unknown };
          const rawNets = d.networks || DEFAULT_ADS_CONTROL_CONFIG.networks;
          const rawPlacements = d.placements || DEFAULT_ADS_CONTROL_CONFIG.placements;
          setAdsControlConfig({
            networks: {
              networkA: {
                ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA,
                ...rawNets.networkA,
                banner: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.banner,
                  ...rawNets.networkA?.banner,
                },
                video: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.video,
                  ...rawNets.networkA?.video,
                },
                rewarded: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.rewarded,
                  ...rawNets.networkA?.rewarded,
                },
              },
              networkB: {
                ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB,
                ...rawNets.networkB,
                banner: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.banner,
                  ...rawNets.networkB?.banner,
                },
                video: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.video,
                  ...rawNets.networkB?.video,
                },
                rewarded: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.rewarded,
                  ...rawNets.networkB?.rewarded,
                },
              },
              networkC: {
                ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC,
                ...rawNets.networkC,
                banner: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.banner,
                  ...rawNets.networkC?.banner,
                },
                video: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.video,
                  ...rawNets.networkC?.video,
                },
                rewarded: {
                  ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.rewarded,
                  ...rawNets.networkC?.rewarded,
                },
              },
            },
            placements: {
              feedBanner: {
                ...DEFAULT_ADS_CONTROL_CONFIG.placements.feedBanner,
                ...rawPlacements.feedBanner,
              },
              sidebarBanner: {
                ...DEFAULT_ADS_CONTROL_CONFIG.placements.sidebarBanner,
                ...rawPlacements.sidebarBanner,
              },
              postVideo: {
                ...DEFAULT_ADS_CONTROL_CONFIG.placements.postVideo,
                ...rawPlacements.postVideo,
              },
              shortsVideo: {
                ...DEFAULT_ADS_CONTROL_CONFIG.placements.shortsVideo,
                ...rawPlacements.shortsVideo,
              },
              rewardedModal: {
                ...DEFAULT_ADS_CONTROL_CONFIG.placements.rewardedModal,
                ...rawPlacements.rewardedModal,
              },
            },
            monetizedPostRules: {
              ...DEFAULT_ADS_CONTROL_CONFIG.monetizedPostRules,
              ...d.monetizedPostRules,
            },
            ratesAndRewards: {
              ...DEFAULT_ADS_CONTROL_CONFIG.ratesAndRewards,
              ...d.ratesAndRewards,
            },
            updatedAtMs: tsToMs(d.updatedAt),
          });
        } else {
          setAdsControlConfig({ ...DEFAULT_ADS_CONTROL_CONFIG, updatedAtMs: 0 });
        }
      },
      () => {
        // fallback cleanly to defaults if settings doc is missing or unreadable
      },
    );

    let unsubAdNetworkEvents = () => {};
    if (isAdmin) {
      const adNetEvQ = query(
        collection(db, 'adNetworkEvents'),
        orderBy('createdAt', 'desc'),
        limit(60),
      );
      unsubAdNetworkEvents = onSnapshot(
        adNetEvQ,
        (snap) => {
          const list: AdNetworkEvent[] = snap.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              userId: String(data.userId || ''),
              eventType: (data.eventType || 'impression') as AdNetworkEvent['eventType'],
              adFormat: (data.adFormat || 'banner') as AdNetworkEvent['adFormat'],
              placement: (data.placement || 'feedBanner') as AdNetworkEvent['placement'],
              networkKey: (data.networkKey || 'networkA') as AdNetworkEvent['networkKey'],
              networkName: String(data.networkName || ''),
              targetType: (data.targetType || 'platform') as AdNetworkEvent['targetType'],
              targetId: String(data.targetId || ''),
              contentId: String(data.contentId || ''),
              creditAmount: Number(data.creditAmount || 0),
              createdAtMs: tsToMs(data.createdAt),
            };
          });
          setAdNetworkEvents(list);
        },
        () => {
          // non-blocking ad network event sync
        },
      );
    } else {
      setAdNetworkEvents([]);
    }

    const appsQ = isAdmin
      ? query(
          collection(db, 'monetizationApplications'),
          where('status', 'in', ['pending', 'approved', 'rejected']),
          limit(60),
        )
      : query(
          collection(db, 'monetizationApplications'),
          where('applicantId', '==', verifiedUid),
          limit(30),
        );
    const unsubApps = onSnapshot(
      appsQ,
      (snap) => {
        const list: MonetizationApplication[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              applicantId: String(data.applicantId || ''),
              applicantName: String(data.applicantName || ''),
              applicantPhoto: String(data.applicantPhoto || ''),
              targetType: (data.targetType === 'page' ? 'page' : 'profile') as 'profile' | 'page',
              targetId: String(data.targetId || ''),
              targetName: String(data.targetName || ''),
              followersCount: Number(data.followersCount || 0),
              viewsCount: Number(data.viewsCount || 0),
              postsCount: Number(data.postsCount || 0),
              status: (data.status || 'pending') as MonetizationApplication['status'],
              adminNote: String(data.adminNote || ''),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMonetizationApps(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'monetizationApplications'),
    );

    const withdrawalsQ = isAdmin
      ? query(
          collection(db, 'withdrawalRequests'),
          where('status', 'in', ['pending', 'approved', 'paid', 'rejected']),
          limit(60),
        )
      : query(collection(db, 'withdrawalRequests'), where('userId', '==', verifiedUid), limit(30));
    const unsubWithdrawals = onSnapshot(
      withdrawalsQ,
      (snap) => {
        const list: WithdrawalRequest[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              userName: String(data.userName || ''),
              userPhoto: String(data.userPhoto || ''),
              targetType: (data.targetType === 'page' ? 'page' : 'profile') as 'profile' | 'page',
              targetId: String(data.targetId || ''),
              amount: Number(data.amount || 0),
              method: (data.method || 'bkash') as WithdrawalMethod,
              accountNumber: String(data.accountNumber || ''),
              accountDetails: String(data.accountDetails || ''),
              status: (data.status || 'pending') as WithdrawalRequest['status'],
              adminNote: String(data.adminNote || ''),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setWithdrawalRequests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'withdrawalRequests'),
    );

    const verifQ = isAdmin
      ? query(
          collection(db, 'verificationRequests'),
          where('status', 'in', ['pending', 'approved', 'rejected']),
          limit(60),
        )
      : query(collection(db, 'verificationRequests'), where('userId', '==', verifiedUid), limit(30));
    const unsubVerif = onSnapshot(
      verifQ,
      (snap) => {
        const list: VerificationRequest[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              userName: String(data.userName || ''),
              userPhoto: String(data.userPhoto || ''),
              targetType: (data.targetType === 'page' ? 'page' : 'profile') as 'profile' | 'page',
              targetId: String(data.targetId || ''),
              targetName: String(data.targetName || ''),
              badgeType: (() => {
                const raw = String(data.badgeType || data.badge_type || '');
                if (raw === 'creator' || raw === 'short_creator' || raw === 'gaming' || raw === 'blue') {
                  return raw as Exclude<VerifiedBadgeType, 'none'>;
                }
                return 'blue';
              })(),
              channelLink: String(data.channelLink || data.channel_link || ''),
              followerProof: String(data.followerProof || data.follower_proof || ''),
              reason: String(data.reason || ''),
              identityType: (data.identityType || 'nid') as VerificationIdentityType,
              fullName: String(data.fullName || ''),
              documentNumber: String(data.documentNumber || ''),
              documentImageUrl: String(data.documentImageUrl || ''),
              status: (data.status || 'pending') as VerificationRequest['status'],
              adminNote: String(data.adminNote || ''),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setVerificationRequests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'verificationRequests'),
    );

    const revQ = isAdmin
      ? query(collection(db, 'adminRevenue'), where('totalAmount', '>', 0), limit(80))
      : query(collection(db, 'adminRevenue'), where('creatorId', '==', verifiedUid), limit(60));
    const unsubRev = onSnapshot(
      revQ,
      (snap) => {
        const list: AdminRevenueEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              creatorId: String(data.creatorId || ''),
              creatorName: String(data.creatorName || ''),
              targetType: (data.targetType === 'page' ? 'page' : 'profile') as 'profile' | 'page',
              targetId: String(data.targetId || ''),
              contentType: (data.contentType === 'short' ? 'short' : 'post') as 'post' | 'short',
              contentId: String(data.contentId || ''),
              adId: String(data.adId || ''),
              totalAmount: Number(data.totalAmount || 0),
              creatorShare: Number(data.creatorShare || 0),
              adminShare: Number(data.adminShare || 0),
              createdAtMs: tsToMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setAdminRevenueEntries(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'adminRevenue'),
    );

    const followsQ = query(
      collection(db, 'follows'),
      where('followerId', '==', verifiedUid),
      limit(500),
    );
    const unsubFollows = onSnapshot(
      followsQ,
      (snap) => {
        const nextSet = new Set<string>();
        snap.docs.forEach((d) => {
          const fid = String(d.data().followingId || '');
          if (fid) nextSet.add(fid);
        });
        setFollowingIds(nextSet);
      },
      () => {
        // non-blocking follow sync
      },
    );

    const fundsQ = isAdmin
      ? query(
          collection(db, 'adFundRequests'),
          where('status', 'in', ['pending', 'approved', 'rejected']),
          limit(100),
        )
      : query(
          collection(db, 'adFundRequests'),
          where('userId', '==', verifiedUid),
          limit(50),
        );
    const unsubFunds = onSnapshot(
      fundsQ,
      (snap) => {
        const list: AdFundRequest[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              userName: String(data.userName || ''),
              userPhoto: String(data.userPhoto || ''),
              amount: Number(data.amount || 0),
              paymentMethod: (data.paymentMethod || 'bkash') as PaymentMethod,
              senderNumber: String(data.senderNumber || ''),
              transactionId: String(data.transactionId || ''),
              status: (data.status || 'pending') as AdFundRequest['status'],
              adminNote: String(data.adminNote || ''),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setAdFundRequests(list);
      },
      () => {
        // non-blocking ad fund sync
      },
    );

    let unsubAudit = () => {};
    if (isAdmin) {
      const auditQ = query(collection(db, 'adminAuditLogs'), orderBy('createdAt', 'desc'), limit(100));
      unsubAudit = onSnapshot(
        auditQ,
        (snap) => {
          const list: AdminAuditLog[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              adminId: String(data.adminId || ''),
              adminName: String(data.adminName || ''),
              action: String(data.action || ''),
              targetType: (data.targetType || 'user') as AuditTargetType,
              targetId: String(data.targetId || ''),
              targetName: String(data.targetName || ''),
              details: String(data.details || ''),
              source: typeof data.source === 'string' ? data.source : undefined,
              createdAtMs: tsToMs(data.createdAt),
            };
          });
          setAuditLogs(list);
        },
        () => {
          // non-blocking audit log sync
        },
      );
    } else {
      setAuditLogs([]);
    }

    const eventsQ = query(
      collection(db, 'events'),
      where('visibility', 'in', ['public', 'online']),
      limit(50),
    );
    const unsubEvents = onSnapshot(
      eventsQ,
      (snap) => {
        const list: SocialEvent[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              creatorId: String(data.creatorId || ''),
              creatorName: String(data.creatorName || ''),
              creatorPhoto: String(data.creatorPhoto || ''),
              title: String(data.title || ''),
              description: String(data.description || ''),
              location: String(data.location || ''),
              meetingLink: String(data.meetingLink || ''),
              startDateIso: String(data.startDateIso || ''),
              visibility: (data.visibility || 'public') as EventVisibility,
              category: (data.category || 'community') as EventCategory,
              goingIds: Array.isArray(data.goingIds) ? data.goingIds.map(String) : [],
              interestedIds: Array.isArray(data.interestedIds) ? data.interestedIds.map(String) : [],
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => a.startDateIso.localeCompare(b.startDateIso));
        setEvents(list);
      },
      () => {
        // non-blocking events sync
      },
    );

    const fundraisersQ = query(
      collection(db, 'fundraisers'),
      where('status', 'in', ['active', 'closed']),
      limit(50),
    );
    const unsubFundraisers = onSnapshot(
      fundraisersQ,
      (snap) => {
        const list: FundraiserItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              creatorId: String(data.creatorId || ''),
              creatorName: String(data.creatorName || ''),
              creatorPhoto: String(data.creatorPhoto || ''),
              title: String(data.title || ''),
              description: String(data.description || ''),
              category: (data.category || 'community_help') as FundraiserCategory,
              location: String(data.location || ''),
              contactInfo: String(data.contactInfo || ''),
              bloodGroup: String(data.bloodGroup || ''),
              targetAmount: Number(data.targetAmount || 0),
              raisedAmount: Number(data.raisedAmount || 0),
              supportersCount: Number(data.supportersCount || 0),
              status: (data.status === 'closed' ? 'closed' : 'active') as 'active' | 'closed',
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFundraisers(list);
      },
      () => {
        // non-blocking fundraisers sync
      },
    );

    return () => {
      unsubPrivate();
      unsubMonConfig();
      unsubAdRevConfig();
      unsubAdsControl();
      unsubAdNetworkEvents();
      unsubApps();
      unsubWithdrawals();
      unsubVerif();
      unsubRev();
      unsubFollows();
      unsubFunds();
      unsubAudit();
      unsubEvents();
      unsubFundraisers();
    };
  }, [verifiedUid, isAdmin]);

  // Presence Heartbeat (quota-conscious: on login, visibility change, beforeunload, and every 2 min while visible)
  useEffect(() => {
    if (!verifiedUid) return;
    const setPresence = (online: boolean) => {
      updateDoc(doc(db, 'users', verifiedUid), {
        isOnline: online,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // non-blocking presence update
      });
    };

    setPresence(true);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setPresence(true);
      }
    }, 120_000);

    const handleVisibility = () => {
      setPresence(document.visibilityState === 'visible');
    };
    const handleUnload = () => {
      setPresence(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [verifiedUid]);

  // Load current user's likes on Shorts
  useEffect(() => {
    if (!verifiedUid || shorts.length === 0) return;
    let active = true;
    async function loadShortLikes() {
      const updates: Record<string, boolean> = {};
      await Promise.all(
        shorts.slice(0, 25).map(async (s) => {
          try {
            const snap = await getDoc(doc(db, `shorts/${s.id}/likes`, verifiedUid!));
            if (snap.exists()) updates[s.id] = true;
          } catch {
            // ignore
          }
        }),
      );
      if (active) setLikedShortIds((prev) => ({ ...prev, ...updates }));
    }
    loadShortLikes();
    return () => {
      active = false;
    };
  }, [verifiedUid, shorts]);

  // Reports listener (Admin gets all reports; regular users get their own submitted reports)
  useEffect(() => {
    if (!verifiedUid) {
      setReports([]);
      setMyReports([]);
      return;
    }
    const q = isAdmin
      ? query(
          collection(db, 'reports'),
          where('status', 'in', ['open', 'resolved', 'dismissed']),
          limit(60),
        )
      : query(collection(db, 'reports'), where('reporterId', '==', verifiedUid), limit(40));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ReportItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              reporterId: String(data.reporterId || ''),
              reporterName: String(data.reporterName || ''),
              targetType: data.targetType as 'post' | 'comment' | 'user',
              targetId: String(data.targetId || ''),
              postId: String(data.postId || ''),
              targetAuthorId: String(data.targetAuthorId || ''),
              targetPreview: String(data.targetPreview || ''),
              reason: String(data.reason || ''),
              status: data.status as 'open' | 'resolved' | 'dismissed',
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        if (isAdmin) {
          setReports(list);
          setMyReports(list.filter((r) => r.reporterId === verifiedUid));
        } else {
          setReports([]);
          setMyReports(list);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reports'),
    );
    return unsub;
  }, [verifiedUid, isAdmin]);

  // Copyright Strikes & Privacy Defaults listeners (strictly bounded)
  useEffect(() => {
    if (!verifiedUid) {
      setCopyrightStrikes([]);
      return;
    }
    const mapStrike = (id: string, d: Record<string, unknown>): CopyrightStrike => ({
      id,
      reporterId: String(d.reporterId || ''),
      reporterName: String(d.reporterName || ''),
      reporterEmail: String(d.reporterEmail || ''),
      accusedUserId: String(d.accusedUserId || ''),
      accusedUserName: String(d.accusedUserName || ''),
      targetType: (d.targetType === 'short' || d.targetType === 'image'
        ? d.targetType
        : 'post') as CopyrightStrike['targetType'],
      targetId: String(d.targetId || ''),
      targetPreview: String(d.targetPreview || ''),
      targetMediaUrl: String(d.targetMediaUrl || ''),
      originalProofUrl: String(d.originalProofUrl || ''),
      reason: String(d.reason || ''),
      ownershipDeclaration: Boolean(d.ownershipDeclaration),
      status: (d.status || 'pending') as CopyrightStrike['status'],
      appealMessage: String(d.appealMessage || ''),
      adminNote: String(d.adminNote || ''),
      createdAtMs: tsToMs(d.createdAt),
      updatedAtMs: tsToMs(d.updatedAt),
    });

    if (isAdmin) {
      const q = query(collection(db, 'copyrightStrikes'), limit(100));
      return onSnapshot(
        q,
        (snap) => {
          const list = snap.docs
            .map((docSnap) => mapStrike(docSnap.id, docSnap.data()))
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          setCopyrightStrikes(list);
        },
        () => {
          // non-blocking copyright listener
        },
      );
    }

    const repMap = new Map<string, CopyrightStrike>();
    const accMap = new Map<string, CopyrightStrike>();
    const publish = () => {
      const merged = new Map<string, CopyrightStrike>([...repMap, ...accMap]);
      setCopyrightStrikes(
        Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs),
      );
    };
    const u1 = onSnapshot(
      query(collection(db, 'copyrightStrikes'), where('reporterId', '==', verifiedUid), limit(50)),
      (snap) => {
        repMap.clear();
        snap.docs.forEach((docSnap) => repMap.set(docSnap.id, mapStrike(docSnap.id, docSnap.data())));
        publish();
      },
      () => {},
    );
    const u2 = onSnapshot(
      query(
        collection(db, 'copyrightStrikes'),
        where('accusedUserId', '==', verifiedUid),
        limit(50),
      ),
      (snap) => {
        accMap.clear();
        snap.docs.forEach((docSnap) => accMap.set(docSnap.id, mapStrike(docSnap.id, docSnap.data())));
        publish();
      },
      () => {},
    );
    return () => {
      u1();
      u2();
    };
  }, [verifiedUid, isAdmin]);

  useEffect(() => {
    if (!verifiedUid) return;
    return onSnapshot(
      doc(db, 'siteConfig', 'privacyDefaults'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setPrivacyDefaults({
          followersVisibility: (d.followersVisibility || 'public') as PrivacyGlobalDefaults['followersVisibility'],
          followingVisibility: (d.followingVisibility || 'public') as PrivacyGlobalDefaults['followingVisibility'],
          friendsVisibility: (d.friendsVisibility || 'public') as PrivacyGlobalDefaults['friendsVisibility'],
          whoCanFollow: (d.whoCanFollow === 'friends' ? 'friends' : 'public'),
          publicPostComments: (d.publicPostComments || 'public') as PrivacyGlobalDefaults['publicPostComments'],
          publicPostNotifications: (d.publicPostNotifications === 'friends' ? 'friends' : 'public'),
          publicProfileInfo: (d.publicProfileInfo || 'public') as PrivacyGlobalDefaults['publicProfileInfo'],
          updatedAtMs: tsToMs(d.updatedAt),
        });
      },
      () => {},
    );
  }, [verifiedUid]);

  // Sync Dark Mode with user preference & OS media query
  const effectiveDarkPref = currentUser?.settings?.preferences?.darkMode || localDarkPref;
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  const isDarkActive =
    effectiveDarkPref === 'dark' || (effectiveDarkPref === 'system' && systemPrefersDark);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkActive);
  }, [isDarkActive]);

  // Sync user saved language preference once loaded (never force stale 'bn' over default English unless chosen explicitly)
  const savedLang = currentUser?.settings?.preferences?.language;
  useEffect(() => {
    if (!savedLang) return;
    if (savedLang === 'bn' && !hasExplicitLanguageChoice()) return;
    setLanguage(savedLang, { explicit: false });
  }, [savedLang]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track daily active session minutes for Your Time on Bondhumela
  useEffect(() => {
    if (!verifiedUid) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const todayKey = `bondhumela_time_${new Date().toISOString().slice(0, 10)}`;
      setSessionMinutesToday((prev) => {
        const next = prev + 1;
        try {
          localStorage.setItem(todayKey, String(next));
        } catch {
          // ignore
        }
        return next;
      });
    }, 60000);
    return () => window.clearInterval(interval);
  }, [verifiedUid]);

  useEffect(() => {
    const dailyLimit = currentUser?.settings?.preferences?.dailyTimeLimitMins || 0;
    if (dailyLimit > 0 && sessionMinutesToday >= dailyLimit && !timeLimitAlertedRef.current) {
      timeLimitAlertedRef.current = true;
      showToast(
        isBn
          ? `আপনার দৈনিক ${formatNumber(dailyLimit)} মিনিটের ব্যবহার সীমা পূর্ণ হয়েছে।`
          : `You have reached your daily limit of ${formatNumber(dailyLimit)} minutes.`,
      );
    }
  }, [sessionMinutesToday, currentUser?.settings?.preferences?.dailyTimeLimitMins, showToast, isBn, formatNumber]);

  // Load user's reactions for Firestore posts in one lightweight fetch pass when dbPosts changes
  useEffect(() => {
    if (!verifiedUid || dbPosts.length === 0) return;
    let active = true;
    async function loadMyReactions() {
      const updates: Record<string, ReactionType> = {};
      await Promise.all(
        dbPosts.slice(0, 30).map(async (post) => {
          try {
            const rSnap = await getDoc(doc(db, `posts/${post.id}/reactions`, verifiedUid!));
            if (rSnap.exists()) {
              updates[post.id] = rSnap.data().type as ReactionType;
            }
          } catch {
            // ignore missing
          }
        }),
      );
      if (active) {
        setMyReactions((prev) => ({ ...prev, ...updates }));
      }
    }
    loadMyReactions();
    return () => {
      active = false;
    };
  }, [verifiedUid, dbPosts]);

  // Real Firestore users & posts only (zero dummy/demo data)
  const users = useMemo(() => {
    const map = new Map<string, UserProfile>();
    dbUsers
      .filter((u) => !u.isSample)
      .forEach((u) => map.set(u.uid, u));
    if (currentUser && !currentUser.isSample) map.set(currentUser.uid, currentUser);
    return Array.from(map.values());
  }, [dbUsers, currentUser]);

  const usersMap = useMemo(() => {
    const record: Record<string, UserProfile> = {};
    users.forEach((u) => {
      record[u.uid] = u;
    });
    return record;
  }, [users]);

  const usersMapInstance = useMemo(
    () => new Map(users.map((u) => [u.uid, u])),
    [users],
  );

  const blockedIds = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUserId)),
    [blockedUsers],
  );

  const posts = useMemo(() => {
    return dbPosts
      .filter((p) => !p.isSample && !blockedIds.has(p.authorId))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [dbPosts, blockedIds]);

  const announcements = dbAnnouncements;
  const mergedCommentsByPost = commentsByPost;

  // Handlers
  const sendNotification = async (
    recipientId: string,
    type: NotificationItem['type'],
    title: string,
    postId = '',
  ) => {
    if (!currentUser || recipientId === currentUser.uid) {
      return;
    }
    const id = makeSafeId('notif');
    try {
      await setDoc(doc(db, 'notifications', id), {
        recipientId,
        actorId: currentUser.uid,
        actorName: currentUser.displayName,
        actorPhoto: currentUser.photoUrl,
        type,
        title: title.slice(0, 160),
        postId,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-critical notification failures should not block primary action
    }
  };

  const handleCreatePost = async (
    payload: ComposePostPayload,
    community?: { id: string; name: string; type?: 'page' | 'group' },
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const postId = makeSafeId('post');
    const visibility = payload.visibility === 'draft' && !community ? 'draft' : 'public';
    const cleanMentions = Array.from(
      new Set((payload.mentions || []).filter((id) => typeof id === 'string' && id.trim().length > 0)),
    ).slice(0, 20);

    try {
      const docBody: Record<string, unknown> = {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        text: payload.text.slice(0, LIMITS.POST_TEXT_MAX),
        photoUrl: payload.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        visibility,
        likeCount: 0,
        loveCount: 0,
        hahaCount: 0,
        wowCount: 0,
        sadCount: 0,
        commentCount: 0,
        shareCount: 0,
        viewCount: 0,
        mentions: cleanMentions,
        isBranded: Boolean(payload.isBranded),
        brandPartnerName: payload.isBranded
          ? (payload.brandPartnerName || '').slice(0, LIMITS.BRAND_PARTNER_MAX)
          : '',
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.linkUrl) {
        docBody.linkUrl = payload.linkUrl.slice(0, LIMITS.LINK_URL_MAX);
        docBody.linkType = payload.linkType || 'web';
      }
      if (payload.checkIn && payload.checkIn.trim()) {
        docBody.checkIn = payload.checkIn.trim().slice(0, 120);
      }
      if (community) {
        docBody.communityId = community.id.slice(0, LIMITS.ID_MAX);
        docBody.communityName = community.name.slice(0, LIMITS.COMMUNITY_NAME_MAX);
        if (community.type) {
          docBody.communityType = community.type;
        }
      }
      if (payload.telegramFileId) docBody.telegramFileId = payload.telegramFileId.slice(0, 256);
      if (payload.telegramFileUniqueId) {
        docBody.telegramFileUniqueId = payload.telegramFileUniqueId.slice(0, 128);
      }
      if (payload.telegramMessageId && payload.telegramMessageId > 0) {
        docBody.telegramMessageId = Math.round(payload.telegramMessageId);
      }
      if (payload.telegramMessageUrl) {
        docBody.telegramMessageUrl = payload.telegramMessageUrl.slice(0, 300);
      }
      if (payload.telegramFileSize && payload.telegramFileSize > 0) {
        docBody.telegramFileSize = Math.round(payload.telegramFileSize);
      }
      const initialBackupStatus: TelegramBackupStatus =
        payload.telegramBackupStatus ||
        (payload.telegramFileId ? 'synced' : payload.text.trim() ? 'backup_pending' : 'none');
      docBody.telegramBackupStatus = initialBackupStatus;
      if (payload.telegramMediaType) {
        docBody.telegramMediaType = payload.telegramMediaType;
      }

      await setDoc(doc(db, 'posts', postId), docBody);

      // Background backup to Telegram for text posts or pending fallback images (never loses user post).
      if (initialBackupStatus === 'backup_pending') {
        void (async () => {
          try {
            if (payload.photoUrl && payload.photoUrl.startsWith('data:image/')) {
              const file = await dataUrlToFile(payload.photoUrl, `${postId}.jpg`);
              const tgRes = await uploadMediaToTelegram({
                file,
                mediaType: 'image',
                username: currentUser.displayName,
                postId,
              });
              await updateDoc(doc(db, 'posts', postId), {
                photoUrl: tgRes.proxyUrl,
                telegramFileId: tgRes.fileId,
                telegramFileUniqueId: tgRes.fileUniqueId,
                telegramMessageId: tgRes.messageId,
                telegramMessageUrl: tgRes.messageUrl,
                telegramFileSize: tgRes.fileSize,
                telegramBackupStatus: 'synced',
                telegramBackupError: '',
                telegramLastBackupAtMs: Date.now(),
                telegramMediaType: 'image',
                updatedAt: serverTimestamp(),
              });
              removeTelegramRetry(postId);
            } else if (payload.text.trim()) {
              const tgRes = await backupTextPostToTelegram({
                text: payload.text,
                username: currentUser.displayName,
                postId,
              });
              await updateDoc(doc(db, 'posts', postId), {
                telegramMessageId: tgRes.messageId,
                telegramMessageUrl: tgRes.messageUrl,
                telegramBackupStatus: 'synced',
                telegramBackupError: '',
                telegramLastBackupAtMs: Date.now(),
                telegramMediaType: 'text',
                updatedAt: serverTimestamp(),
              });
              removeTelegramRetry(postId);
            }
          } catch (tgErr: unknown) {
            const errMsg = (tgErr instanceof Error ? tgErr.message : 'Telegram backup failed.').slice(0, 300);
            if (payload.photoUrl && payload.photoUrl.startsWith('data:image/')) {
              enqueueTelegramRetry({
                id: postId,
                kind: 'post_image',
                postId,
                username: currentUser.displayName,
                imageDataUrl: payload.photoUrl,
                lastError: errMsg,
              });
            } else if (payload.text.trim()) {
              enqueueTelegramRetry({
                id: postId,
                kind: 'post_text',
                postId,
                username: currentUser.displayName,
                text: payload.text,
                lastError: errMsg,
              });
            }
            await updateDoc(doc(db, 'posts', postId), {
              telegramBackupStatus: 'backup_pending',
              telegramBackupError: errMsg,
              updatedAt: serverTimestamp(),
            }).catch(() => {
              // Non-fatal: retry queue will update Firestore once online/configured.
            });
          }
        })();
      }
      if (visibility === 'public' && cleanMentions.length > 0) {
        await Promise.all(
          cleanMentions.map((uid) =>
            sendNotification(
              uid,
              'mention',
              isBn
                ? `${currentUser.displayName} আপনাকে একটি পোস্টে মেনশন করেছেন`
                : `${currentUser.displayName} mentioned you in a post`,
              postId,
            ),
          ),
        );
      }
      showToast(visibility === 'draft' ? t('draftSaved') : t('postCreated'));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
    }
  };

  const copyTextWithFallback = async (value: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) throw new Error(isBn ? 'কপি করা যায়নি' : 'Could not copy');
  };

  const handleCopyPostLink = async (post: Post) => {
    const shareUrl = `${window.location.origin}/post/${encodeURIComponent(post.id)}`;
    await copyTextWithFallback(shareUrl);
    showToast(t('postLinkCopied'));
  };

  const handleShareToFeed = async (post: Post, caption: string) => {
    if (!currentUser || currentUser.isBlocked) return;
    const newPostId = makeSafeId('post');
    const origId = (post.sharedPost?.originalPostId || post.id).slice(0, LIMITS.ID_MAX);
    const origAuthor = (
      post.sharedPost?.originalAuthor ||
      usersMap[post.authorId]?.displayName ||
      post.authorName ||
      t('userBadge')
    ).slice(0, LIMITS.DISPLAY_NAME_MAX);
    const origContent = (post.sharedPost?.originalContent ?? post.text ?? '').slice(
      0,
      LIMITS.POST_TEXT_MAX,
    );
    const origPhoto = (post.sharedPost?.originalPhotoUrl ?? post.photoUrl ?? '').slice(
      0,
      LIMITS.PHOTO_MAX,
    );

    const sharedPostPayload: Record<string, string> = {
      originalPostId: origId,
      originalAuthor: origAuthor,
      originalContent: origContent,
    };
    if (origPhoto) {
      sharedPostPayload.originalPhotoUrl = origPhoto;
    }

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'posts', newPostId), {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        text: caption.slice(0, LIMITS.POST_TEXT_MAX),
        photoUrl: '',
        visibility: 'public',
        likeCount: 0,
        loveCount: 0,
        hahaCount: 0,
        wowCount: 0,
        sadCount: 0,
        commentCount: 0,
        shareCount: 0,
        viewCount: 0,
        sharedPost: sharedPostPayload,
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'posts', post.id), {
        shareCount: increment(1),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      showToast(isBn ? 'পোস্টটি আপনার ফিডে শেয়ার করা হয়েছে।' : 'Post shared to your feed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${newPostId}`);
    }
  };

  // Separate Pages & Groups Handlers
  const openCommunityDetail = useCallback(
    (communityId: string, communityType?: 'page' | 'group') => {
      const inferredType =
        communityType ||
        (groups.some((g) => g.id === communityId) ? 'group' : 'page');
      if (inferredType === 'group') {
        navigate(`/groups/${encodeURIComponent(communityId)}`);
      } else {
        navigate(`/pages/${encodeURIComponent(communityId)}`);
      }
    },
    [groups, navigate],
  );

  const handleCreateCommunity = async (
    mode: 'page' | 'group',
    payload: CommunityFormPayload,
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const colName = mode === 'page' ? 'pages' : 'groups';
    const docId = makeSafeId(mode === 'page' ? 'page' : 'grp');
    try {
      await setDoc(doc(db, colName, docId), {
        name: payload.name.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        type: mode,
        category: payload.category.slice(0, LIMITS.COMMUNITY_CATEGORY_MAX),
        description: payload.description.slice(0, LIMITS.COMMUNITY_DESC_MAX),
        coverUrl: payload.coverUrl.slice(0, LIMITS.PHOTO_MAX),
        profileUrl: payload.profileUrl.slice(0, LIMITS.PHOTO_MAX),
        creatorId: currentUser.uid,
        creatorName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        members: [currentUser.uid],
        memberCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        mode === 'page'
          ? isBn
            ? 'নতুন পেজ সফলভাবে তৈরি হয়েছে!'
            : 'New page created successfully!'
          : isBn
            ? 'নতুন গ্রুপ সফলভাবে তৈরি হয়েছে!'
            : 'New group created successfully!',
      );
      navigate(
        mode === 'page'
          ? `/pages/${encodeURIComponent(docId)}`
          : `/groups/${encodeURIComponent(docId)}`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${colName}/${docId}`);
    }
  };

  const handleUpdateCommunity = async (
    mode: 'page' | 'group',
    community: Community,
    payload: CommunityFormPayload,
  ) => {
    if (!currentUser) return;
    const isCommunityAdmin =
      community.creatorId === currentUser.uid || (community.admins || []).includes(currentUser.uid);
    if (!isCommunityAdmin && !isAdmin) return;
    const colName = mode === 'page' ? 'pages' : 'groups';
    try {
      await updateDoc(doc(db, colName, community.id), {
        name: payload.name.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        category: payload.category.slice(0, LIMITS.COMMUNITY_CATEGORY_MAX),
        description: payload.description.slice(0, LIMITS.COMMUNITY_DESC_MAX),
        coverUrl: payload.coverUrl.slice(0, LIMITS.PHOTO_MAX),
        profileUrl: payload.profileUrl.slice(0, LIMITS.PHOTO_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast(
        mode === 'page'
          ? isBn
            ? 'পেজের তথ্য আপডেট হয়েছে।'
            : 'Page info updated.'
          : isBn
            ? 'গ্রুপের তথ্য আপডেট হয়েছে।'
            : 'Group info updated.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${colName}/${community.id}`);
    }
  };

  const handleUpdateCommunityRoles = async (
    mode: 'page' | 'group',
    community: Community,
    roles: { admins?: string[]; editors?: string[]; moderators?: string[] },
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const isCreator = community.creatorId === currentUser.uid;
    const isCommAdmin = isCreator || (community.admins || []).includes(currentUser.uid);
    if (!isCommAdmin && !isAdmin) return;

    const colName = mode === 'page' ? 'pages' : 'groups';
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if ((isCreator || isAdmin) && roles.admins !== undefined) {
      patch.admins = Array.from(new Set(roles.admins)).slice(0, 50);
    }
    if (roles.editors !== undefined) {
      patch.editors = Array.from(new Set(roles.editors)).slice(0, 50);
    }
    if (roles.moderators !== undefined) {
      patch.moderators = Array.from(new Set(roles.moderators)).slice(0, 50);
    }

    try {
      await updateDoc(doc(db, colName, community.id), patch);
      showToast(isBn ? 'রোল ও টিম অ্যাক্সেস আপডেট করা হয়েছে।' : 'Roles & team access updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${colName}/${community.id}`);
    }
  };

  const handleToggleJoinCommunity = async (mode: 'page' | 'group', community: Community) => {
    if (!currentUser || currentUser.isBlocked) return;
    if (community.creatorId === currentUser.uid) return;
    const colName = mode === 'page' ? 'pages' : 'groups';
    const isMember = community.members.includes(currentUser.uid);
    const nextMembers = isMember
      ? community.members.filter((id) => id !== currentUser.uid)
      : Array.from(new Set([...community.members, currentUser.uid]));
    if (nextMembers.length === 0) return;

    try {
      await updateDoc(doc(db, colName, community.id), {
        members: nextMembers,
        memberCount: increment(isMember ? -1 : 1),
        updatedAt: serverTimestamp(),
      });
      showToast(
        mode === 'page'
          ? isMember
            ? isBn
              ? 'পেজ আনফলো করা হয়েছে।'
              : 'Unfollowed page.'
            : isBn
              ? 'পেজ ফলো করা হয়েছে!'
              : 'Following page!'
          : isMember
            ? isBn
              ? 'গ্রুপ থেকে প্রস্থান করেছেন।'
              : 'Left group.'
            : isBn
              ? 'গ্রুপে যোগ দিয়েছেন!'
              : 'Joined group!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${colName}/${community.id}`);
    }
  };

  const handleDeleteCommunity = async (mode: 'page' | 'group', community: Community) => {
    if (!currentUser) return;
    if (community.creatorId !== currentUser.uid && !isAdmin) return;
    const colName = mode === 'page' ? 'pages' : 'groups';
    try {
      await deleteDoc(doc(db, colName, community.id));
      showToast(
        mode === 'page'
          ? isBn
            ? 'পেজ মুছে ফেলা হয়েছে।'
            : 'Page deleted.'
          : isBn
            ? 'গ্রুপ মুছে ফেলা হয়েছে।'
            : 'Group deleted.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${colName}/${community.id}`);
    }
  };

  // Marketplace Handlers
  const handleCreateMarketplaceItem = async (payload: MarketplaceFormPayload) => {
    if (!currentUser || currentUser.isBlocked) return;
    const itemId = makeSafeId('prod');
    try {
      await setDoc(doc(db, 'marketplace', itemId), {
        sellerId: currentUser.uid,
        sellerName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        sellerPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        title: payload.title.slice(0, LIMITS.PRODUCT_TITLE_MAX),
        price: payload.price,
        category: payload.category,
        condition: payload.condition,
        location: payload.location.slice(0, LIMITS.PRODUCT_LOCATION_MAX),
        description: payload.description.slice(0, LIMITS.PRODUCT_DESC_MAX),
        contactPhone: payload.contactPhone.slice(0, LIMITS.PRODUCT_PHONE_MAX),
        images: payload.images.slice(0, 4),
        status: 'active',
        isApproved: true,
        isFeatured: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isBn
          ? 'আপনার পণ্যটি মার্কেটপ্লেসে প্রকাশিত হয়েছে!'
          : 'Your listing has been published to Marketplace!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `marketplace/${itemId}`);
    }
  };

  const handleUpdateMarketplaceItem = async (
    item: MarketplaceItem,
    payload: MarketplaceFormPayload,
  ) => {
    if (!currentUser || item.sellerId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'marketplace', item.id), {
        title: payload.title.slice(0, LIMITS.PRODUCT_TITLE_MAX),
        price: payload.price,
        category: payload.category,
        condition: payload.condition,
        location: payload.location.slice(0, LIMITS.PRODUCT_LOCATION_MAX),
        description: payload.description.slice(0, LIMITS.PRODUCT_DESC_MAX),
        contactPhone: payload.contactPhone.slice(0, LIMITS.PRODUCT_PHONE_MAX),
        images: payload.images.slice(0, 4),
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'পণ্যের তথ্য আপডেট হয়েছে।' : 'Listing updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleToggleMarketplaceSold = async (item: MarketplaceItem) => {
    if (!currentUser || item.sellerId !== currentUser.uid) return;
    const nextStatus = item.status === 'sold' ? 'active' : 'sold';
    try {
      await updateDoc(doc(db, 'marketplace', item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(
        nextStatus === 'sold'
          ? isBn
            ? 'পণ্যটি বিক্রিত হিসেবে চিহ্নিত হয়েছে।'
            : 'Listing marked as sold.'
          : isBn
            ? 'পণ্যটি পুনরায় সক্রিয় হয়েছে।'
            : 'Listing reactivated.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleDeleteMarketplaceItem = async (item: MarketplaceItem) => {
    if (!currentUser) return;
    if (item.sellerId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'marketplace', item.id));
      showToast(isBn ? 'পণ্যটি মুছে ফেলা হয়েছে।' : 'Listing deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `marketplace/${item.id}`);
    }
  };

  // Ads Manager Handlers
  const handleCreateAd = async (payload: AdCampaignFormPayload) => {
    const authUid = auth.currentUser?.uid || '';
    if (!authUid) {
      throw new Error('Please sign in again to create an ad campaign.');
    }
    if (!currentUser || currentUser.isBlocked) {
      throw new Error('Your account cannot submit ad campaigns right now.');
    }

    const adId = makeSafeId('ad');
    const cleanBudget = Number(Number(payload.budget || 0).toFixed(2));
    const cleanDurationDays = Math.min(365, Math.max(1, Math.round(Number(payload.durationDays) || 1)));
    const cleanTitle = payload.title.trim().slice(0, LIMITS.AD_TITLE_MAX);
    const cleanAdvertiserName =
      (currentUser.displayName || auth.currentUser?.displayName || 'Advertiser')
        .trim()
        .slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Advertiser';
    const cleanCta = (payload.ctaLabel || 'Learn More').trim().slice(0, LIMITS.AD_CTA_MAX) || 'Learn More';
    const cleanSender =
      payload.paymentMethod === 'ad_wallet'
        ? 'AD_WALLET'
        : (payload.senderNumber.trim().length >= 3 ? payload.senderNumber.trim() : 'N/A').slice(0, 40);
    const fallbackTrxId = `WLT_${Date.now().toString(36).toUpperCase()}_${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;
    const cleanTrxId = (
      payload.transactionId.trim().length >= 3 ? payload.transactionId.trim() : fallbackTrxId
    ).slice(0, LIMITS.TRX_ID_MAX);

    if (!cleanTitle) {
      throw new Error('Please enter a campaign title before submitting.');
    }
    if (!Number.isFinite(cleanBudget) || cleanBudget <= 0 || cleanBudget > 10000000) {
      throw new Error('Please enter a valid campaign budget.');
    }

    const baseAdDoc = {
      userId: authUid,
      advertiserId: authUid,
      advertiserName: cleanAdvertiserName,
      advertiserPhoto: (currentUser.photoUrl || '').slice(0, LIMITS.PHOTO_MAX),
      title: cleanTitle,
      targetType: payload.targetType,
      targetId: payload.targetId.slice(0, LIMITS.ID_MAX),
      targetUrl: payload.targetUrl.slice(0, LIMITS.LINK_URL_MAX),
      ctaLabel: cleanCta,
      description: payload.description.trim().slice(0, LIMITS.AD_DESC_MAX),
      mediaUrl: payload.mediaUrl.slice(0, LIMITS.PHOTO_MAX),
      mediaType: payload.mediaType,
      packageId: (payload.packageId || 'custom').slice(0, LIMITS.ID_MAX),
      packageName: (payload.packageName || 'Custom').slice(0, LIMITS.AD_PACKAGE_NAME_MAX),
      budget: cleanBudget,
      durationDays: cleanDurationDays,
      senderNumber: cleanSender,
      transactionId: cleanTrxId,
      adminNote: '',
      clicks: 0,
      impressions: 0,
      budgetUsed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (payload.paymentMethod === 'ad_wallet') {
        const userRef = doc(db, 'users', authUid);
        const [userSnap, revCfgSnap] = await Promise.all([
          getDoc(userRef),
          getDoc(doc(db, 'settings', 'adRevenueConfig')).catch(() => null),
        ]);
        const serverAdWallet = userSnap.exists()
          ? Number(userSnap.data().adWalletBalance ?? 0)
          : Number(currentUser.adWalletBalance || 0);

        if (!Number.isFinite(serverAdWallet) || serverAdWallet <= 0 || cleanBudget > serverAdWallet) {
          const shortfall = Math.max(0, Number((cleanBudget - Math.max(0, serverAdWallet)).toFixed(2)));
          throw new Error(
            t('adInsufficientBalanceErr', {
              amount: formatNumber(shortfall),
            }),
          );
        }

        const remoteAutoPublish =
          revCfgSnap && revCfgSnap.exists() && typeof revCfgSnap.data().autoPublishFundedAds === 'boolean'
            ? (revCfgSnap.data().autoPublishFundedAds as boolean)
            : (adRevenueConfig.autoPublishFundedAds ?? DEFAULT_AD_REVENUE_CONFIG.autoPublishFundedAds);
        const shouldAutoPublish = Boolean(remoteAutoPublish);
        const nextAdWallet = Math.max(0, Number((serverAdWallet - cleanBudget).toFixed(2)));

        const batch = writeBatch(db);
        batch.update(userRef, {
          adWalletBalance: nextAdWallet,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'ads', adId), {
          ...baseAdDoc,
          paymentMethod: 'ad_wallet',
          status: shouldAutoPublish ? 'active' : 'pending',
          autoPublished: shouldAutoPublish,
          source: shouldAutoPublish ? 'wallet_auto_publish' : 'manual_payment',
        });
        if (shouldAutoPublish) {
          const auditId = makeSafeId('aud');
          batch.set(doc(db, 'adminAuditLogs', auditId), {
            adminId: authUid,
            adminName: cleanAdvertiserName,
            action: 'Auto-Publish Funded Ad',
            targetType: 'ad',
            targetId: adId,
            targetName: cleanTitle.slice(0, 100),
            source: 'wallet_auto_publish',
            details: `Auto-published ৳${cleanBudget.toFixed(2)} campaign from Ad Wallet (remaining ৳${nextAdWallet.toFixed(2)}).`.slice(0, 500),
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast(
          shouldAutoPublish
            ? t('adWalletAutoPublishSuccess')
            : isBn
              ? 'বিজ্ঞাপনটি যাচাইয়ের জন্য অ্যাডমিনের কাছে পাঠানো হয়েছে।'
              : 'Ad campaign submitted for admin review.',
        );
      } else {
        await setDoc(doc(db, 'ads', adId), {
          ...baseAdDoc,
          paymentMethod: payload.paymentMethod,
          status: 'pending',
          autoPublished: false,
          source: 'manual_payment',
        });
        showToast(
          isBn
            ? 'বিজ্ঞাপনটি যাচাইয়ের জন্য অ্যাডমিনের কাছে পাঠানো হয়েছে।'
            : 'Ad campaign submitted for admin review.',
        );
      }
    } catch (err) {
      const errCode = (err as { code?: string })?.code || 'unknown';
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error('[Ads] Create campaign failed:', {
        code: errCode,
        path: `ads/${adId}`,
        uid: authUid,
        paymentMethod: payload.paymentMethod,
        message: errMessage,
      });
      if (errCode === 'permission-denied' || /Missing or insufficient permissions/i.test(errMessage)) {
        throw new Error(
          'Permission denied while publishing this ad campaign. Please sign in again, confirm your Ad Wallet has enough balance, and retry.',
        );
      }
      throw err instanceof Error ? err : new Error('Could not create ad campaign. Please try again.');
    }
  };

  const handleDeleteAd = async (ad: AdCampaign) => {
    if (!currentUser) return;
    if (ad.advertiserId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'ads', ad.id));
      showToast(isBn ? 'বিজ্ঞাপনটি মুছে ফেলা হয়েছে।' : 'Ad campaign deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `ads/${ad.id}`);
    }
  };

  const handleClickAd = async (ad: AdCampaign) => {
    try {
      await updateDoc(doc(db, 'ads', ad.id), {
        clicks: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-blocking click tracking
    }

    if (ad.targetType === 'page' && ad.targetId) {
      navigate(`/pages/${encodeURIComponent(ad.targetId)}`);
      return;
    }
    if (ad.targetType === 'group' && ad.targetId) {
      navigate(`/groups/${encodeURIComponent(ad.targetId)}`);
      return;
    }
    if (ad.targetType === 'product') {
      navigate('/marketplace');
      return;
    }
    if (ad.targetType === 'post' && ad.targetId) {
      navigate(`/post/${encodeURIComponent(ad.targetId)}`);
      return;
    }
    if (ad.targetUrl) {
      const a = document.createElement('a');
      a.href = ad.targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  // Shorts Handlers
  const handleCreateShort = async (payload: {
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
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const shortId = makeSafeId('short');
    const cleanMentions = Array.from(
      new Set((payload.mentions || []).filter((id) => typeof id === 'string' && id.trim().length > 0)),
    ).slice(0, 20);
    try {
      const shortBody: Record<string, unknown> = {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        title: payload.title.slice(0, LIMITS.SHORT_TITLE_MAX),
        videoUrl: payload.videoUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
        sourceType: payload.sourceType,
        likeCount: 0,
        commentCount: 0,
        shareCount: 0,
        viewCount: 0,
        mentions: cleanMentions,
        telegramBackupStatus:
          payload.telegramBackupStatus || (payload.telegramFileId ? 'synced' : 'backup_pending'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.telegramFileId) shortBody.telegramFileId = payload.telegramFileId.slice(0, 256);
      if (payload.telegramFileUniqueId) {
        shortBody.telegramFileUniqueId = payload.telegramFileUniqueId.slice(0, 128);
      }
      if (payload.telegramMessageId && payload.telegramMessageId > 0) {
        shortBody.telegramMessageId = Math.round(payload.telegramMessageId);
      }
      if (payload.telegramMessageUrl) {
        shortBody.telegramMessageUrl = payload.telegramMessageUrl.slice(0, 300);
      }
      if (payload.telegramFileSize && payload.telegramFileSize > 0) {
        shortBody.telegramFileSize = Math.round(payload.telegramFileSize);
      }

      await setDoc(doc(db, 'shorts', shortId), shortBody);
      if (cleanMentions.length > 0) {
        await Promise.all(
          cleanMentions.map((uid) =>
            sendNotification(
              uid,
              'mention',
              isBn
                ? `${currentUser.displayName} আপনাকে একটি শর্টসে মেনশন করেছেন`
                : `${currentUser.displayName} mentioned you in a Short`,
            ),
          ),
        );
      }
      showToast(isBn ? 'আপনার শর্টস ভিডিওটি প্রকাশিত হয়েছে!' : 'Your Short video has been published!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shorts/${shortId}`);
    }
  };

  const canCountViewWithDedup = useCallback(
    (contentType: 'post' | 'short', contentId: string): boolean => {
      if (!currentUser) return false;
      const key = `bm_view_dedup_${currentUser.uid}_${contentType}_${contentId}`;
      const COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6-hour deduplication window
      try {
        const last = Number(localStorage.getItem(key) || '0');
        if (last > 0 && Date.now() - last < COOLDOWN_MS) return false;
        localStorage.setItem(key, String(Date.now()));
        return true;
      } catch {
        return true;
      }
    },
    [currentUser],
  );

  const handleViewPost = useCallback(
    (post: Post) => {
      if (!currentUser || currentUser.isBlocked || post.visibility === 'draft') return;
      if (viewedPostIdsRef.current.has(post.id)) return;
      viewedPostIdsRef.current.add(post.id);
      if (!canCountViewWithDedup('post', post.id)) return;

      updateDoc(doc(db, 'posts', post.id), {
        viewCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // non-blocking view increment
      });

      // Credit monetized author per counted view (video vs post rate)
      if (post.authorId !== currentUser.uid) {
        const author = usersMap[post.authorId];
        if (author?.monetizationStatus === 'approved') {
          const isVideoPost = post.linkType === 'video' || post.linkType === 'youtube';
          const rate = isVideoPost
            ? Number(
                adRevenueConfig.videoViewRate ??
                  monetizationConfig.ratePerViewVideo ??
                  DEFAULT_AD_REVENUE_CONFIG.videoViewRate,
              )
            : Number(
                adRevenueConfig.postViewRate ??
                  monetizationConfig.ratePerViewPost ??
                  DEFAULT_AD_REVENUE_CONFIG.postViewRate,
              );
          if (rate > 0 && rate <= 10) {
            updateDoc(doc(db, 'users', post.authorId), {
              walletBalance: increment(Number(rate.toFixed(4))),
              updatedAt: serverTimestamp(),
            }).catch(() => {
              // non-blocking per-view earning credit
            });
          }
        }
      }
    },
    [currentUser, usersMap, monetizationConfig, adRevenueConfig, canCountViewWithDedup],
  );

  const handleViewShort = useCallback(
    (short: ShortVideo) => {
      if (!currentUser || currentUser.isBlocked) return;
      if (viewedShortIdsRef.current.has(short.id)) return;
      viewedShortIdsRef.current.add(short.id);
      if (!canCountViewWithDedup('short', short.id)) return;

      updateDoc(doc(db, 'shorts', short.id), {
        viewCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // non-blocking view increment
      });

      if (short.authorId !== currentUser.uid) {
        const author = usersMap[short.authorId];
        if (author?.monetizationStatus === 'approved') {
          const rate = Number(
            adRevenueConfig.shortViewRate ??
              monetizationConfig.ratePerViewShort ??
              DEFAULT_AD_REVENUE_CONFIG.shortViewRate,
          );
          if (rate > 0 && rate <= 10) {
            updateDoc(doc(db, 'users', short.authorId), {
              walletBalance: increment(Number(rate.toFixed(4))),
              updatedAt: serverTimestamp(),
            }).catch(() => {
              // non-blocking per-view earning credit
            });
          }
        }
      }
    },
    [currentUser, usersMap, monetizationConfig, adRevenueConfig, canCountViewWithDedup],
  );

  const handleRecordAdRevenue = useCallback(
    async (ad: AdCampaign, content: Post | ShortVideo, contentType: 'post' | 'short') => {
      if (!currentUser || currentUser.isBlocked) return;
      const dedupeKey = `${ad.id}_${content.id}`;
      if (recordedAdEventsRef.current.has(dedupeKey)) return;

      let targetType: 'profile' | 'page' = 'profile';
      let targetId = content.authorId;
      let creatorId = content.authorId;
      let creatorName = content.authorName || t('userBadge');
      let isMonetized = false;

      if (
        contentType === 'post' &&
        'communityId' in content &&
        content.communityId &&
        content.communityType === 'page'
      ) {
        const pageObj = pages.find((p) => p.id === content.communityId);
        if (pageObj && pageObj.monetizationStatus === 'approved') {
          targetType = 'page';
          targetId = pageObj.id;
          creatorId = pageObj.creatorId;
          creatorName = pageObj.name;
          isMonetized = true;
        }
      }

      if (!isMonetized) {
        const author = usersMap[content.authorId];
        if (author && author.monetizationStatus === 'approved') {
          targetType = 'profile';
          targetId = author.uid;
          creatorId = author.uid;
          creatorName = author.displayName;
          isMonetized = true;
        }
      }

      if (!isMonetized) return;

      recordedAdEventsRef.current.add(dedupeKey);
      const configuredCreatorRate = Number(adRevenueConfig.creatorRatePerView || 0);
      const totalAmount = Math.min(20, Math.max(0.2, Number(monetizationConfig.adRevenuePerEvent || 2)));
      const creatorShare =
        configuredCreatorRate > 0
          ? Number(configuredCreatorRate.toFixed(2))
          : Number((totalAmount / 2).toFixed(2));
      const adminShare = Math.max(0, Number((totalAmount - creatorShare).toFixed(2)));

      try {
        const batch = writeBatch(db);
        const revId = makeSafeId('rev');
        batch.set(doc(db, 'adminRevenue', revId), {
          creatorId,
          creatorName: creatorName.slice(0, LIMITS.DISPLAY_NAME_MAX),
          targetType,
          targetId,
          contentType,
          contentId: content.id,
          adId: ad.id,
          totalAmount,
          creatorShare,
          adminShare,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, targetType === 'page' ? 'pages' : 'users', targetId), {
          walletBalance: increment(creatorShare),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch {
        // non-blocking revenue split recording
      }
    },
    [currentUser, pages, usersMap, monetizationConfig.adRevenuePerEvent, adRevenueConfig.creatorRatePerView],
  );

  const handleAdImpression = useCallback(
    (ad: AdCampaign) => {
      if (
        !currentUser ||
        currentUser.isBlocked ||
        (ad.status !== 'approved' && ad.status !== 'active')
      ) {
        return;
      }
      const cooldownMs = Math.max(
        5,
        Number(adRevenueConfig.impressionCooldownSeconds || DEFAULT_AD_REVENUE_CONFIG.impressionCooldownSeconds),
      ) * 1000;
      const key = `${currentUser.uid}_${ad.id}`;
      if (recordedAdImpressionsRef.current.has(key)) return;

      try {
        const raw = window.localStorage.getItem('bm_ad_imp_ts');
        const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        const lastTs = Number(map[key] || 0);
        if (lastTs && Date.now() - lastTs < cooldownMs) return;
        map[key] = Date.now();
        window.localStorage.setItem('bm_ad_imp_ts', JSON.stringify(map));
      } catch {
        // ignore storage errors
      }

      recordedAdImpressionsRef.current.add(key);

      const rate = Math.min(
        100,
        Math.max(
          0,
          Number(adRevenueConfig.advertiserRatePerView ?? DEFAULT_AD_REVENUE_CONFIG.advertiserRatePerView),
        ),
      );
      const nextBudgetUsed = Number(((ad.budgetUsed || 0) + rate).toFixed(4));
      const nextStatus: AdCampaign['status'] = nextBudgetUsed >= ad.budget ? 'low_balance' : ad.status;

      updateDoc(doc(db, 'ads', ad.id), {
        impressions: increment(1),
        budgetUsed: nextBudgetUsed,
        lastRatePerView: rate,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // non-blocking ad impression tracking
      });
    },
    [currentUser, adRevenueConfig.advertiserRatePerView, adRevenueConfig.impressionCooldownSeconds],
  );

  const handleTrackNetworkAdEvent = useCallback(
    (payload: NetworkAdEventPayload) => {
      if (!currentUser || currentUser.isBlocked) return;
      const now = Date.now();
      const rates = adsControlConfig.ratesAndRewards;
      const rules = adsControlConfig.monetizedPostRules;
      const cooldownMs = Math.max(5, Number(rates.dedupCooldownSeconds || 60)) * 1000;
      const dedupeKey = `${currentUser.uid}_${payload.eventType}_${payload.placement}_${payload.networkKey}_${payload.contentId || 'global'}`;

      if (payload.eventType === 'impression') {
        if (recordedNetworkAdEventsRef.current.has(dedupeKey)) return;
        try {
          const raw = window.localStorage.getItem('bm_net_ad_imp_ts');
          const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
          const lastTs = Number(map[dedupeKey] || 0);
          if (lastTs && now - lastTs < cooldownMs) return;

          const hourKey =
            payload.adFormat === 'video' ? 'bm_net_ad_vid_hr' : 'bm_net_ad_ban_hr';
          const maxPerHour =
            payload.adFormat === 'video'
              ? Math.max(1, Number(rules.maxVideoAdsPerUserPerHour || 10))
              : Math.max(1, Number(rules.maxBannerAdsPerUserPerHour || 20));
          const rawHr = window.localStorage.getItem(hourKey);
          const tsList: number[] = rawHr ? (JSON.parse(rawHr) as number[]) : [];
          const recent = tsList.filter((tMs) => now - tMs < 3600 * 1000);
          if (recent.length >= maxPerHour) return;
          recent.push(now);
          window.localStorage.setItem(hourKey, JSON.stringify(recent.slice(-60)));

          map[dedupeKey] = now;
          window.localStorage.setItem('bm_net_ad_imp_ts', JSON.stringify(map));
        } catch {
          // ignore storage errors
        }
        recordedNetworkAdEventsRef.current.add(dedupeKey);
      }

      const rawCredit =
        payload.eventType === 'impression'
          ? payload.adFormat === 'video'
            ? Number(rates.videoViewRate || 0)
            : Number(rates.bannerViewRate || 0)
          : 0;
      const creditAmount = Math.min(10, Math.max(0, Number(rawCredit.toFixed(4))));

      const eventId = makeSafeId('adnet');
      setDoc(doc(db, 'adNetworkEvents', eventId), {
        userId: currentUser.uid,
        eventType: payload.eventType,
        adFormat: payload.adFormat,
        placement: payload.placement,
        networkKey: payload.networkKey,
        networkName: payload.networkName.slice(0, 60),
        targetType: payload.targetType,
        targetId: payload.targetId.slice(0, 128),
        contentId: payload.contentId.slice(0, 128),
        creditAmount,
        createdAt: serverTimestamp(),
      }).catch(() => {
        // non-blocking network ad event recording
      });

      if (
        payload.eventType === 'impression' &&
        creditAmount > 0 &&
        (payload.targetType === 'profile' || payload.targetType === 'page') &&
        payload.targetId
      ) {
        const isTargetMonetized =
          payload.targetType === 'page'
            ? pages.some((pg) => pg.id === payload.targetId && pg.monetizationStatus === 'approved')
            : usersMap[payload.targetId]?.monetizationStatus === 'approved';
        if (isTargetMonetized) {
          updateDoc(
            doc(db, payload.targetType === 'page' ? 'pages' : 'users', payload.targetId),
            {
              walletBalance: increment(creditAmount),
              updatedAt: serverTimestamp(),
            },
          ).catch(() => {
            // non-blocking creator wallet credit
          });
        }
      }
    },
    [
      currentUser,
      adsControlConfig.ratesAndRewards,
      adsControlConfig.monetizedPostRules,
      pages,
      usersMap,
    ],
  );

  const handleOpenRewardedAd = useCallback(() => {
    if (!currentUser || currentUser.isBlocked) return;
    const candidates = resolveEligibleNetworks(adsControlConfig, 'rewardedModal');
    if (candidates.length === 0) return;

    const now = Date.now();
    const cooldownMs =
      Math.max(10, Number(adsControlConfig.ratesAndRewards.rewardedCooldownSeconds || 120)) * 1000;
    const maxPerDay = Math.max(1, Number(adsControlConfig.ratesAndRewards.maxRewardedPerDay || 5));

    try {
      const lastRewardTs = Number(window.localStorage.getItem('bm_reward_last_ts') || 0);
      if (lastRewardTs && now - lastRewardTs < cooldownMs) {
        showToast(t('rewardedCooldownMsg'));
        return;
      }
      const todayKey = new Date().toISOString().slice(0, 10);
      const rawDaily = window.localStorage.getItem('bm_reward_daily');
      const dailyObj: { date: string; count: number } = rawDaily
        ? (JSON.parse(rawDaily) as { date: string; count: number })
        : { date: todayKey, count: 0 };
      const countToday = dailyObj.date === todayKey ? Number(dailyObj.count || 0) : 0;
      if (countToday >= maxPerDay) {
        showToast(t('rewardedDailyLimitMsg'));
        return;
      }
    } catch {
      // allow opening if localStorage is unavailable
    }
    setRewardedModalOpen(true);
  }, [currentUser, adsControlConfig, showToast, t]);

  const handleCompleteRewardedAd = useCallback(
    async (network: AdNetworkSlot, rawRewardCredit: number) => {
      if (!currentUser || currentUser.isBlocked) return;
      const creditAmount = Math.min(10, Math.max(0, Number(rawRewardCredit.toFixed(4))));
      if (creditAmount <= 0) return;

      const eventId = makeSafeId('rew');
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'adNetworkEvents', eventId), {
          userId: currentUser.uid,
          eventType: 'reward_completed',
          adFormat: 'rewarded',
          placement: 'rewardedModal',
          networkKey: network.key,
          networkName: network.name.slice(0, 60),
          targetType: 'viewer',
          targetId: currentUser.uid,
          contentId: 'rewarded_modal',
          creditAmount,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', currentUser.uid), {
          walletBalance: increment(creditAmount),
          lastRewardEventId: eventId,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        try {
          const todayKey = new Date().toISOString().slice(0, 10);
          window.localStorage.setItem('bm_reward_last_ts', String(Date.now()));
          const rawDaily = window.localStorage.getItem('bm_reward_daily');
          const dailyObj: { date: string; count: number } = rawDaily
            ? (JSON.parse(rawDaily) as { date: string; count: number })
            : { date: todayKey, count: 0 };
          const nextCount = dailyObj.date === todayKey ? Number(dailyObj.count || 0) + 1 : 1;
          window.localStorage.setItem(
            'bm_reward_daily',
            JSON.stringify({ date: todayKey, count: nextCount }),
          );
        } catch {
          // ignore storage errors
        }
        showToast(`${t('rewardedClaimedToast')} (+৳ ${creditAmount.toFixed(2)})`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'adNetworkEvents');
      }
    },
    [currentUser, showToast, t],
  );

  const handlePostAdEvent = useCallback(
    (ad: AdCampaign, post: Post) => {
      void handleRecordAdRevenue(ad, post, 'post');
    },
    [handleRecordAdRevenue],
  );

  const handleShortAdEvent = useCallback(
    (ad: AdCampaign, short: ShortVideo) => {
      void handleRecordAdRevenue(ad, short, 'short');
    },
    [handleRecordAdRevenue],
  );

  const handleToggleShortLike = async (short: ShortVideo) => {
    if (!currentUser || currentUser.isBlocked) return;
    const liked = Boolean(likedShortIds[short.id]);
    setLikedShortIds((prev) => ({ ...prev, [short.id]: !liked }));
    try {
      const batch = writeBatch(db);
      const likeRef = doc(db, `shorts/${short.id}/likes`, currentUser.uid);
      const shortRef = doc(db, 'shorts', short.id);
      if (liked) {
        batch.delete(likeRef);
        batch.update(shortRef, {
          likeCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(likeRef, {
          shortId: short.id,
          userId: currentUser.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(shortRef, {
          likeCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      setLikedShortIds((prev) => ({ ...prev, [short.id]: liked }));
      handleFirestoreError(err, OperationType.WRITE, `shorts/${short.id}/likes`);
    }
  };

  const handleLoadShortComments = async (shortId: string) => {
    const path = `shorts/${shortId}/comments`;
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(60));
      const snap = await getDocs(q);
      const list: ShortComment[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          shortId: String(data.shortId || shortId),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || ''),
          authorPhoto: String(data.authorPhoto || ''),
          text: String(data.text || ''),
          createdAtMs: tsToMs(data.createdAt),
        };
      });
      setCommentsByShort((prev) => ({ ...prev, [shortId]: list }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const handleAddShortComment = async (short: ShortVideo, text: string) => {
    if (!currentUser || currentUser.isBlocked) return;
    const commentId = makeSafeId('scmt');
    const path = `shorts/${short.id}/comments/${commentId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, `shorts/${short.id}/comments`, commentId), {
        shortId: short.id,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        text: text.slice(0, LIMITS.COMMENT_TEXT_MAX),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'shorts', short.id), {
        commentCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await handleLoadShortComments(short.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteShort = async (short: ShortVideo) => {
    if (!currentUser) return;
    if (short.authorId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'shorts', short.id));
      showToast(isBn ? 'শর্টস ভিডিওটি মুছে ফেলা হয়েছে।' : 'Short deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shorts/${short.id}`);
    }
  };

  const handleShareShort = async (short: ShortVideo) => {
    try {
      await copyTextWithFallback(short.videoUrl);
      await updateDoc(doc(db, 'shorts', short.id), {
        shareCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      showToast(t('copySuccess'));
    } catch {
      showToast(t('errorGeneric'));
    }
  };

  const handleEditPost = async (post: Post, newText: string) => {
    if (!currentUser || post.authorId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        text: newText.slice(0, LIMITS.POST_TEXT_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast(t('postUpdated'));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleUpdatePostMeta = async (
    post: Post,
    updates: {
      text?: string;
      visibility?: 'public' | 'draft';
      isBranded?: boolean;
      brandPartnerName?: string;
    },
  ) => {
    if (!currentUser || post.authorId !== currentUser.uid) return;
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.text !== undefined) {
      patch.text = updates.text.slice(0, LIMITS.POST_TEXT_MAX);
    }
    if (updates.visibility !== undefined) {
      patch.visibility = updates.visibility;
    }
    if (updates.isBranded !== undefined) {
      patch.isBranded = updates.isBranded;
    }
    if (updates.brandPartnerName !== undefined) {
      patch.brandPartnerName = updates.brandPartnerName.slice(0, LIMITS.BRAND_PARTNER_MAX);
    }
    try {
      await updateDoc(doc(db, 'posts', post.id), patch);
      showToast(isBn ? 'কনটেন্ট লাইব্রেরি আপডেট হয়েছে।' : 'Content library updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleDeletePost = async (post: Post) => {
    if (!currentUser) return;
    const comm =
      post.communityId && post.communityType
        ? (post.communityType === 'page' ? pages : groups).find((c) => c.id === post.communityId)
        : undefined;
    const isCommMod = Boolean(
      comm &&
        (comm.creatorId === currentUser.uid ||
          (comm.admins || []).includes(currentUser.uid) ||
          (comm.moderators || []).includes(currentUser.uid)),
    );
    if (post.authorId !== currentUser.uid && !isAdmin && !isCommMod) return;

    try {
      await deleteDoc(doc(db, 'posts', post.id));
      showToast(t('postDeleted'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `posts/${post.id}`);
    }
  };

  const handleReact = async (post: Post, type: ReactionType) => {
    if (!currentUser || currentUser.isBlocked) return;

    const prevType = myReactions[post.id] || null;
    const isSame = prevType === type;
    const countKey = (t: ReactionType) => `${t}Count` as const;

    // Optimistic update
    setMyReactions((prev) => {
      const copy = { ...prev };
      if (isSame) delete copy[post.id];
      else copy[post.id] = type;
      return copy;
    });

    try {
      const batch = writeBatch(db);
      const reactRef = doc(db, `posts/${post.id}/reactions`, currentUser.uid);
      const postRef = doc(db, 'posts', post.id);

      const postUpdates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };

      if (isSame) {
        batch.delete(reactRef);
        postUpdates[countKey(type)] = increment(-1);
      } else {
        if (prevType) {
          batch.update(reactRef, {
            type,
            updatedAt: serverTimestamp(),
          });
          postUpdates[countKey(prevType)] = increment(-1);
          postUpdates[countKey(type)] = increment(1);
        } else {
          batch.set(reactRef, {
            postId: post.id,
            userId: currentUser.uid,
            type,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          postUpdates[countKey(type)] = increment(1);
        }
      }

      batch.update(postRef, postUpdates);
      await batch.commit();

      if (!isSame) {
        await sendNotification(
          post.authorId,
          'reaction',
          isBn
            ? `${currentUser.displayName} আপনার পোস্টে প্রতিক্রিয়া জানিয়েছেন`
            : `${currentUser.displayName} reacted to your post`,
          post.id,
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}/reactions`);
    }
  };

  const handleLoadComments = async (postId: string) => {
    const path = `posts/${postId}/comments`;
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(60));
      const snap = await getDocs(q);
      const list: CommentItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          postId: String(data.postId || postId),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || ''),
          authorPhoto: String(data.authorPhoto || ''),
          parentCommentId: String(data.parentCommentId || ''),
          text: String(data.text || ''),
          createdAtMs: tsToMs(data.createdAt),
          updatedAtMs: tsToMs(data.updatedAt),
        };
      });
      setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const handleAddComment = async (post: Post, text: string, parentCommentId = '') => {
    if (!currentUser || currentUser.isBlocked) return;
    const commentId = makeSafeId('cmt');

    const path = `posts/${post.id}/comments/${commentId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, `posts/${post.id}/comments`, commentId), {
        postId: post.id,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        parentCommentId,
        text: text.slice(0, LIMITS.COMMENT_TEXT_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'posts', post.id), {
        commentCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await handleLoadComments(post.id);
      await sendNotification(
        post.authorId,
        parentCommentId ? 'reply' : 'comment',
        isBn
          ? `${currentUser.displayName} আপনার পোস্টে মন্তব্য করেছেন`
          : `${currentUser.displayName} commented on your post`,
        post.id,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleEditComment = async (postId: string, commentId: string, text: string) => {
    if (!currentUser) return;
    const path = `posts/${postId}/comments/${commentId}`;
    try {
      await updateDoc(doc(db, `posts/${postId}/comments`, commentId), {
        text: text.slice(0, LIMITS.COMMENT_TEXT_MAX),
        updatedAt: serverTimestamp(),
      });
      await handleLoadComments(postId);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteComment = async (post: Post, comment: CommentItem) => {
    if (!currentUser) return;
    if (comment.authorId !== currentUser.uid && post.authorId !== currentUser.uid && !isAdmin) return;

    const path = `posts/${post.id}/comments/${comment.id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, `posts/${post.id}/comments`, comment.id));
      batch.update(doc(db, 'posts', post.id), {
        commentCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await handleLoadComments(post.id);
      showToast(isBn ? 'মন্তব্য মুছে ফেলা হয়েছে।' : 'Comment deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSendFriendRequest = async (target: UserProfile) => {
    if (!currentUser || currentUser.isBlocked) return;
    const pairId = getPairId(currentUser.uid, target.uid);
    const pair = [currentUser.uid, target.uid].sort();
    try {
      await setDoc(doc(db, 'friendships', pairId), {
        users: pair,
        requesterId: currentUser.uid,
        recipientId: target.uid,
        requesterName: currentUser.displayName,
        requesterPhoto: currentUser.photoUrl,
        recipientName: target.displayName,
        recipientPhoto: target.photoUrl,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await sendNotification(
        target.uid,
        'friend_request',
        isBn
          ? `${currentUser.displayName} আপনাকে বন্ধু হওয়ার অনুরোধ পাঠিয়েছেন`
          : `${currentUser.displayName} sent you a friend request`,
      );
      showToast(
        isBn
          ? `${target.displayName}-কে বন্ধু অনুরোধ পাঠানো হয়েছে।`
          : `Friend request sent to ${target.displayName}.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `friendships/${pairId}`);
    }
  };

  const handleAcceptFriendRequest = async (friendship: Friendship) => {
    if (!currentUser || friendship.recipientId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'friendships', friendship.id), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
      await sendNotification(
        friendship.requesterId,
        'friend_accept',
        isBn
          ? `${currentUser.displayName} আপনার বন্ধু অনুরোধ গ্রহণ করেছেন`
          : `${currentUser.displayName} accepted your friend request`,
      );
      showToast(isBn ? 'বন্ধু অনুরোধ গ্রহণ করা হয়েছে।' : 'Friend request accepted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `friendships/${friendship.id}`);
    }
  };

  const handleRemoveFriendship = async (friendship: Friendship) => {
    try {
      await deleteDoc(doc(db, 'friendships', friendship.id));
      showToast(isBn ? 'বন্ধুত্ব তালিকা আপডেট করা হয়েছে।' : 'Friend list updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friendships/${friendship.id}`);
    }
  };

  const handleUpdateProfile = async (updates: {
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
  }) => {
    if (!currentUser) return;
    try {
      const cleanName = updates.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX);
      const patch: Record<string, unknown> = {
        displayName: cleanName,
        nameLower: cleanName.toLowerCase().slice(0, LIMITS.NAME_LOWER_MAX),
        bio: updates.bio.slice(0, LIMITS.BIO_MAX),
        city: updates.city.slice(0, LIMITS.CITY_MAX),
        photoUrl: updates.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        coverUrl: updates.coverUrl.slice(0, LIMITS.PHOTO_MAX),
        updatedAt: serverTimestamp(),
      };
      if (updates.work !== undefined) {
        patch.work = updates.work.slice(0, LIMITS.WORK_MAX);
      }
      if (updates.education !== undefined) {
        patch.education = updates.education.slice(0, LIMITS.EDUCATION_MAX);
      }
      if (updates.relationshipStatus !== undefined) {
        patch.relationshipStatus = updates.relationshipStatus.slice(0, LIMITS.RELATIONSHIP_MAX);
      }
      if (updates.photoTelegramFileId) {
        patch.photoTelegramFileId = updates.photoTelegramFileId.slice(0, 256);
      }
      if (updates.coverTelegramFileId) {
        patch.coverTelegramFileId = updates.coverTelegramFileId.slice(0, 256);
      }
      await updateDoc(doc(db, 'users', currentUser.uid), patch);
      showToast(isBn ? 'আপনার প্রোফাইল আপডেট হয়েছে।' : 'Your profile has been updated.');

      // Automatic non-blocking Telegram backup on profile update (never sends passwords/OTPs).
      const updatePayload = {
        eventType: 'profile_update' as const,
        uid: currentUser.uid,
        name: cleanName,
        username: (
          firebaseUser?.email?.split('@')[0] ||
          cleanName.toLowerCase().replace(/\s+/g, '') ||
          'member'
        ).slice(0, 80),
        email: (firebaseUser?.email || '').slice(0, 160),
        bio: updates.bio.slice(0, LIMITS.BIO_MAX),
        photoUrl: updates.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        deviceInfo: getClientDeviceInfo(),
        timestamp: new Date().toISOString(),
      };
      void (async () => {
        try {
          const tgRes = await backupUserToTelegram(updatePayload);
          await updateDoc(doc(db, 'users', currentUser.uid), {
            telegramMessageId: tgRes.messageId,
            telegramMessageUrl: tgRes.messageUrl,
            telegramBackupStatus: 'synced',
            telegramBackupError: '',
            telegramLastBackupAtMs: Date.now(),
            updatedAt: serverTimestamp(),
          });
          removeTelegramRetry(`user_update_${currentUser.uid}`);
        } catch (tgErr: unknown) {
          const errMsg = (
            tgErr instanceof Error ? tgErr.message : 'Telegram profile backup failed.'
          ).slice(0, 300);
          enqueueTelegramRetry({
            id: `user_update_${currentUser.uid}`,
            kind: 'user_update',
            uid: currentUser.uid,
            username: cleanName,
            userPayload: updatePayload,
            lastError: errMsg,
          });
          await updateDoc(doc(db, 'users', currentUser.uid), {
            telegramBackupStatus: 'backup_pending',
            telegramBackupError: errMsg,
            updatedAt: serverTimestamp(),
          }).catch(() => {
            // Non-fatal: retry loop will sync once online/configured.
          });
        }
      })();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Automatic background retry with exponential backoff for pending Telegram backups (posts & users).
  useEffect(() => {
    if (!currentUser) return;
    let running = false;

    const flushPending = async () => {
      if (running || !navigator.onLine) return;
      const dueItems = loadDueTelegramRetries();
      if (dueItems.length === 0) return;
      running = true;
      try {
        for (const item of dueItems) {
          try {
            if (item.kind === 'post_image' && item.postId && item.imageDataUrl) {
              const file = await dataUrlToFile(item.imageDataUrl, `${item.postId}.jpg`);
              const tgRes = await uploadMediaToTelegram({
                file,
                mediaType: 'image',
                username: item.username || currentUser.displayName,
                postId: item.postId,
              });
              await updateDoc(doc(db, 'posts', item.postId), {
                photoUrl: tgRes.proxyUrl,
                telegramFileId: tgRes.fileId,
                telegramFileUniqueId: tgRes.fileUniqueId,
                telegramMessageId: tgRes.messageId,
                telegramMessageUrl: tgRes.messageUrl,
                telegramFileSize: tgRes.fileSize,
                telegramBackupStatus: 'synced',
                telegramBackupError: '',
                telegramLastBackupAtMs: Date.now(),
                telegramMediaType: 'image',
                updatedAt: serverTimestamp(),
              });
              removeTelegramRetry(item.id);
            } else if (item.kind === 'post_text' && item.postId && item.text) {
              const tgRes = await backupTextPostToTelegram({
                text: item.text,
                username: item.username || currentUser.displayName,
                postId: item.postId,
              });
              await updateDoc(doc(db, 'posts', item.postId), {
                telegramMessageId: tgRes.messageId,
                telegramMessageUrl: tgRes.messageUrl,
                telegramBackupStatus: 'synced',
                telegramBackupError: '',
                telegramLastBackupAtMs: Date.now(),
                telegramMediaType: 'text',
                updatedAt: serverTimestamp(),
              });
              removeTelegramRetry(item.id);
            } else if (
              (item.kind === 'user_signup' || item.kind === 'user_update') &&
              item.uid &&
              item.userPayload
            ) {
              const tgRes = await backupUserToTelegram(item.userPayload);
              await updateDoc(doc(db, 'users', item.uid), {
                telegramMessageId: tgRes.messageId,
                telegramMessageUrl: tgRes.messageUrl,
                telegramBackupStatus: 'synced',
                telegramBackupError: '',
                telegramLastBackupAtMs: Date.now(),
                updatedAt: serverTimestamp(),
              });
              removeTelegramRetry(item.id);
            }
          } catch (err: unknown) {
            const errMsg = (
              err instanceof Error ? err.message : 'Telegram backup retry failed.'
            ).slice(0, 300);
            updateTelegramRetryFailure(item.id, errMsg);
            if (item.postId) {
              await updateDoc(doc(db, 'posts', item.postId), {
                telegramBackupStatus: 'backup_pending',
                telegramBackupError: errMsg,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            } else if (item.uid && item.uid === currentUser.uid) {
              await updateDoc(doc(db, 'users', item.uid), {
                telegramBackupStatus: 'backup_pending',
                telegramBackupError: errMsg,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
          }
        }
      } finally {
        running = false;
      }
    };

    void flushPending();
    const interval = window.setInterval(() => {
      void flushPending();
    }, 15000);
    window.addEventListener('online', flushPending);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', flushPending);
    };
  }, [currentUser]);

  // Automatic once-per-day full Firestore JSON backup to Telegram (backup-YYYY-MM-DD.json).
  // Runs seamlessly in the background when an admin session is active — zero manual clicks needed.
  useEffect(() => {
    if (!isAdmin || !firebaseUser) return;
    let cancelled = false;

    const serializeDocData = (raw: Record<string, unknown>): Record<string, unknown> => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(raw)) {
        if (v && typeof v === 'object' && 'toDate' in (v as Record<string, unknown>)) {
          try {
            out[k] = (v as { toDate: () => Date }).toDate().toISOString();
          } catch {
            out[k] = null;
          }
        } else {
          out[k] = v;
        }
      }
      return out;
    };

    const runAutoDailyBackup = async () => {
      if (!navigator.onLine) return;
      const todayKey = new Date().toISOString().slice(0, 10);
      const last = loadLastDailyBackup();
      if (last && last.dateKey === todayKey) return;

      try {
        const [usersSnap, postsSnap, shortsSnap, followsSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), limit(500))),
          getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(200))),
          getDocs(query(collection(db, 'shorts'), orderBy('createdAt', 'desc'), limit(200))),
          getDocs(query(collection(db, 'follows'), limit(500))),
        ]);
        if (cancelled) return;

        const exportedUsers = usersSnap.docs.map((d) => ({ id: d.id, ...serializeDocData(d.data()) }));
        const exportedPosts = postsSnap.docs.map((d) => ({ id: d.id, ...serializeDocData(d.data()) }));
        const exportedShorts = shortsSnap.docs.map((d) => ({ id: d.id, ...serializeDocData(d.data()) }));
        const exportedFollowers = followsSnap.docs.map((d) => ({ id: d.id, ...serializeDocData(d.data()) }));

        const exportedComments: Record<string, unknown>[] = [];
        const exportedLikes: Record<string, unknown>[] = [];

        const samplePostIds = postsSnap.docs.slice(0, 60).map((d) => d.id);
        await Promise.all(
          samplePostIds.map(async (pid) => {
            try {
              const [cSnap, rSnap] = await Promise.all([
                getDocs(query(collection(db, 'posts', pid, 'comments'), limit(50))),
                getDocs(query(collection(db, 'posts', pid, 'reactions'), limit(100))),
              ]);
              cSnap.docs.forEach((d) =>
                exportedComments.push({ id: d.id, postId: pid, scope: 'post', ...serializeDocData(d.data()) }),
              );
              rSnap.docs.forEach((d) =>
                exportedLikes.push({ id: d.id, postId: pid, scope: 'post', ...serializeDocData(d.data()) }),
              );
            } catch {
              // Skip unreadable subcollection without failing full backup
            }
          }),
        );

        const sampleShortIds = shortsSnap.docs.slice(0, 40).map((d) => d.id);
        await Promise.all(
          sampleShortIds.map(async (sid) => {
            try {
              const [scSnap, slSnap] = await Promise.all([
                getDocs(query(collection(db, 'shorts', sid, 'comments'), limit(50))),
                getDocs(query(collection(db, 'shorts', sid, 'likes'), limit(100))),
              ]);
              scSnap.docs.forEach((d) =>
                exportedComments.push({ id: d.id, shortId: sid, scope: 'short', ...serializeDocData(d.data()) }),
              );
              slSnap.docs.forEach((d) =>
                exportedLikes.push({ id: d.id, shortId: sid, scope: 'short', ...serializeDocData(d.data()) }),
              );
            } catch {
              // Skip unreadable subcollection without failing full backup
            }
          }),
        );

        if (cancelled) return;
        const idToken = await firebaseUser.getIdToken();
        const result = await sendDailyBackupSnapshot({
          idToken,
          dateKey: todayKey,
          snapshot: {
            users: exportedUsers,
            posts: exportedPosts,
            shorts: exportedShorts,
            comments: exportedComments,
            likes: exportedLikes,
            followers: exportedFollowers,
          },
        });

        saveLastDailyBackup({
          dateKey: result.dateKey,
          timestamp: Date.now(),
          messageId: result.messageId,
          messageUrl: result.messageUrl,
          filename: result.filename,
          fileSize: result.fileSize,
          counts: {
            users: exportedUsers.length,
            posts: exportedPosts.length,
            shorts: exportedShorts.length,
            comments: exportedComments.length,
            likes: exportedLikes.length,
            followers: exportedFollowers.length,
          },
        });
      } catch {
        // Non-fatal: will retry on next admin session load or online event.
      }
    };

    const timer = window.setTimeout(() => {
      void runAutoDailyBackup();
    }, 3500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAdmin, firebaseUser]);

  // Admin Panel manual re-backup handlers
  const handleAdminRebackupPost = async (post: Post) => {
    if (!isAdmin) return;
    if (post.photoUrl && post.photoUrl.startsWith('data:image/')) {
      const file = await dataUrlToFile(post.photoUrl, `${post.id}.jpg`);
      const tgRes = await uploadMediaToTelegram({
        file,
        mediaType: 'image',
        username: post.authorName || 'Member',
        postId: post.id,
      });
      await updateDoc(doc(db, 'posts', post.id), {
        photoUrl: tgRes.proxyUrl,
        telegramFileId: tgRes.fileId,
        telegramFileUniqueId: tgRes.fileUniqueId,
        telegramMessageId: tgRes.messageId,
        telegramMessageUrl: tgRes.messageUrl,
        telegramFileSize: tgRes.fileSize,
        telegramBackupStatus: 'synced',
        telegramMediaType: 'image',
        updatedAt: serverTimestamp(),
      });
      removeTelegramRetry(post.id);
      return;
    }

    const bodyText =
      post.text.trim() ||
      (post.photoUrl ? `Media post backup: ${post.photoUrl}` : post.linkUrl || `Post ${post.id}`);
    const tgRes = await backupTextPostToTelegram({
      text: bodyText,
      username: post.authorName || 'Member',
      postId: post.id,
    });
    await updateDoc(doc(db, 'posts', post.id), {
      telegramMessageId: tgRes.messageId,
      telegramMessageUrl: tgRes.messageUrl,
      telegramBackupStatus: 'synced',
      telegramMediaType: post.photoUrl ? 'image' : 'text',
      updatedAt: serverTimestamp(),
    });
    removeTelegramRetry(post.id);
  };

  const handleAdminRebackupShort = async (short: ShortVideo) => {
    if (!isAdmin) return;
    const summaryText = `Short video backup\nTitle: ${short.title || 'Untitled'}\nSource: ${short.sourceType}\nURL: ${short.videoUrl}`;
    const tgRes = await backupTextPostToTelegram({
      text: summaryText,
      username: short.authorName || 'Member',
      postId: short.id,
    });
    await updateDoc(doc(db, 'shorts', short.id), {
      telegramMessageId: tgRes.messageId,
      telegramMessageUrl: tgRes.messageUrl,
      telegramBackupStatus: 'synced',
      updatedAt: serverTimestamp(),
    });
  };

  const handleBlockUser = async (targetUid: string, targetName: string) => {
    if (!currentUser || targetUid === currentUser.uid) return;
    const path = `users/${currentUser.uid}/blocks/${targetUid}`;
    try {
      await setDoc(doc(db, `users/${currentUser.uid}/blocks`, targetUid), {
        blockerId: currentUser.uid,
        blockedUserId: targetUid,
        blockedName: targetName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        createdAt: serverTimestamp(),
      });
      showToast(isBn ? `${targetName}-কে ব্লক করা হয়েছে।` : `${targetName} has been blocked.`);
      const blockedProfilePath = getProfilePath(targetUid, users);
      if (
        location.pathname === blockedProfilePath ||
        location.pathname === `/profile/${encodeURIComponent(targetUid)}` ||
        location.pathname === `/chat/${encodeURIComponent(targetUid)}`
      ) {
        navigate('/');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUnblockUser = async (blockedUserId: string) => {
    if (!currentUser) return;
    const path = `users/${currentUser.uid}/blocks/${blockedUserId}`;
    try {
      await deleteDoc(doc(db, `users/${currentUser.uid}/blocks`, blockedUserId));
      showToast(isBn ? 'ব্লক সরিয়ে নেওয়া হয়েছে।' : 'User unblocked.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSubmitReport = async (reason: string) => {
    if (!currentUser || !reportTarget) return;
    const reportId = makeSafeId('rep');
    try {
      await setDoc(doc(db, 'reports', reportId), {
        reporterId: currentUser.uid,
        reporterName: currentUser.displayName,
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        postId: reportTarget.postId,
        targetAuthorId: reportTarget.targetAuthorId,
        targetPreview: reportTarget.targetPreview.slice(0, 240),
        reason: reason.slice(0, LIMITS.REPORT_REASON_MAX),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isBn
          ? 'আপনার রিপোর্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।'
          : 'Your report has been submitted to admins.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  };

  // Admin actions

  const handlePublishAnnouncement = async (title: string, body: string) => {
    if (!currentUser || !isAdmin) return;
    const annId = makeSafeId('ann');
    try {
      await setDoc(doc(db, 'announcements', annId), {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        title,
        body,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isBn
          ? 'নতুন ঘোষণা ফিডের শীর্ষে যুক্ত হয়েছে।'
          : 'New announcement added to top of feed.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${annId}`);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'announcements', id));
      showToast(isBn ? 'ঘোষণা মুছে ফেলা হয়েছে।' : 'Announcement deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
    }
  };

  const handleAdminToggleBlockUser = async (target: UserProfile) => {
    if (!isAdmin || target.uid === currentUser?.uid) return;
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        isBlocked: !target.isBlocked,
        updatedAt: serverTimestamp(),
      });
      showToast(
        target.isBlocked
          ? isBn
            ? `${target.displayName}-কে আনব্লক করা হয়েছে।`
            : `${target.displayName} unblocked.`
          : isBn
            ? `${target.displayName}-কে ব্লক করা হয়েছে।`
            : `${target.displayName} blocked.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleAdminDeleteUser = async (target: UserProfile) => {
    if (!isAdmin || target.uid === currentUser?.uid) return;
    try {
      await deleteDoc(doc(db, 'users', target.uid));
      showToast(
        isBn
          ? `${target.displayName}-এর প্রোফাইল মুছে ফেলা হয়েছে।`
          : `${target.displayName}'s profile deleted.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${target.uid}`);
    }
  };

  const handleAdminCascadeDeleteUser = async (
    target: UserProfile,
    plan: CascadeDeletePlan,
    options: CascadeDeleteOptions,
  ): Promise<CascadeDeleteSummary> => {
    if (!isAdmin || target.uid === currentUser?.uid) {
      throw new Error(t('errorGeneric'));
    }
    try {
      const summary = await executeCascadeDelete(plan, options);
      const baseMsg = t('adminCascadeSuccessToast', {
        name: target.displayName,
        deleted: formatNumber(summary.deletedDocsCount),
      });
      const transferSuffix =
        summary.transferredCommunitiesCount > 0
          ? t('adminCascadeTransferSuccessSuffix', {
              count: formatNumber(summary.transferredCommunitiesCount),
            })
          : '';
      showToast(`${baseMsg}${transferSuffix}`);
      return summary;
    } catch (err) {
      showToast(t('adminCascadeErrorToast'));
      throw err;
    }
  };

  const handleAdminToggleApproveMarketplace = async (item: MarketplaceItem) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'marketplace', item.id), {
        isApproved: !item.isApproved,
        updatedAt: serverTimestamp(),
      });
      showToast(
        item.isApproved
          ? isBn
            ? 'পণ্যের অনুমোদন প্রত্যাহার হয়েছে।'
            : 'Listing approval revoked.'
          : isBn
            ? 'পণ্যটি অনুমোদিত হয়েছে।'
            : 'Listing approved.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleAdminToggleFeatureMarketplace = async (item: MarketplaceItem) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'marketplace', item.id), {
        isFeatured: !item.isFeatured,
        updatedAt: serverTimestamp(),
      });
      showToast(
        item.isFeatured
          ? isBn
            ? 'পণ্যটি ফিচার্ড তালিকা থেকে সরানো হয়েছে।'
            : 'Listing removed from featured.'
          : isBn
            ? 'পণ্যটি ফিচার্ড করা হয়েছে।'
            : 'Listing featured.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleAdminUpdateAdStatus = async (
    ad: AdCampaign,
    status: 'approved' | 'paused' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'ads', ad.id), {
        status,
        adminNote: adminNote.slice(0, LIMITS.AD_NOTE_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast(
        status === 'approved'
          ? t('adApprovedToast')
          : status === 'paused'
            ? t('adPausedToast')
            : t('adRejectedToast'),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ads/${ad.id}`);
    }
  };

  const defaultAccountType = isBn ? 'পার্সোনাল / মার্চেন্ট' : 'Personal / Merchant';
  const buildPaymentConfigDoc = (overrides: Partial<Omit<PaymentConfig, 'updatedAtMs'>>) => ({
    bkashNumber: paymentConfig.bkashNumber,
    bkashType: paymentConfig.bkashType || defaultAccountType,
    nagadNumber: paymentConfig.nagadNumber,
    nagadType: paymentConfig.nagadType || defaultAccountType,
    rocketNumber: paymentConfig.rocketNumber,
    rocketType: paymentConfig.rocketType || defaultAccountType,
    upayNumber: paymentConfig.upayNumber,
    upayType: paymentConfig.upayType || defaultAccountType,
    bankDetails: paymentConfig.bankDetails,
    instructions: paymentConfig.instructions || DEFAULT_PAYMENT_CONFIG.instructions,
    allowCustomAdBudget: paymentConfig.allowCustomAdBudget ?? true,
    packagesInitialized: paymentConfig.packagesInitialized ?? false,
    ...overrides,
    updatedAt: serverTimestamp(),
  });

  const handleAdminSavePaymentConfig = async (
    config: Omit<PaymentConfig, 'updatedAtMs'>,
  ) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'paymentConfig'), buildPaymentConfigDoc(config), {
        merge: true,
      });
      showToast(isBn ? 'পেমেন্ট গেটওয়ে সেটিংস সংরক্ষণ করা হয়েছে।' : 'Payment gateway settings saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/paymentConfig');
    }
  };

  const handleAdminSaveAdPackage = async (
    payload: AdPackageFormPayload,
    existing?: AdPackage,
  ) => {
    if (!isAdmin) return;
    const pkgId = existing ? existing.id : makeSafeId('pkg');
    try {
      const batch = writeBatch(db);
      if (existing) {
        batch.update(doc(db, 'adPackages', pkgId), {
          name: payload.name,
          price: payload.price,
          durationDays: payload.durationDays,
          estimatedReach: payload.estimatedReach,
          features: payload.features,
          isActive: payload.isActive,
          sortOrder: payload.sortOrder,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'adPackages', pkgId), {
          name: payload.name,
          price: payload.price,
          durationDays: payload.durationDays,
          estimatedReach: payload.estimatedReach,
          features: payload.features,
          isActive: payload.isActive,
          sortOrder: payload.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (!paymentConfig.packagesInitialized) {
        batch.set(
          doc(db, 'settings', 'paymentConfig'),
          buildPaymentConfigDoc({ packagesInitialized: true }),
          { merge: true },
        );
      }
      await batch.commit();
      showToast(
        existing
          ? isBn
            ? 'অ্যাড প্যাকেজ আপডেট হয়েছে!'
            : 'Ad package updated!'
          : isBn
            ? 'নতুন অ্যাড প্যাকেজ যুক্ত হয়েছে!'
            : 'New ad package added!',
      );
    } catch (err) {
      handleFirestoreError(
        err,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        `adPackages/${pkgId}`,
      );
    }
  };

  const handleAdminToggleAdPackageActive = async (pkg: AdPackage) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'adPackages', pkg.id), {
        isActive: !pkg.isActive,
        updatedAt: serverTimestamp(),
      });
      showToast(
        pkg.isActive
          ? isBn
            ? 'প্যাকেজটি ইউজারদের থেকে লুকানো হয়েছে।'
            : 'Package hidden from users.'
          : isBn
            ? 'প্যাকেজটি সক্রিয় করা হয়েছে!'
            : 'Package activated!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `adPackages/${pkg.id}`);
    }
  };

  const handleAdminDeleteAdPackage = async (pkg: AdPackage) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'adPackages', pkg.id));
      if (!paymentConfig.packagesInitialized) {
        batch.set(
          doc(db, 'settings', 'paymentConfig'),
          buildPaymentConfigDoc({ packagesInitialized: true }),
          { merge: true },
        );
      }
      await batch.commit();
      showToast(isBn ? 'অ্যাড প্যাকেজটি মুছে ফেলা হয়েছে।' : 'Ad package deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `adPackages/${pkg.id}`);
    }
  };

  const handleAdminSeedStarterPackages = async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      STARTER_AD_PACKAGES.forEach((pkg) => {
        batch.set(doc(db, 'adPackages', pkg.id), {
          name: pkg.name,
          price: pkg.price,
          durationDays: pkg.durationDays,
          estimatedReach: pkg.estimatedReach,
          features: pkg.features,
          isActive: pkg.isActive,
          sortOrder: pkg.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      batch.set(
        doc(db, 'settings', 'paymentConfig'),
        buildPaymentConfigDoc({ packagesInitialized: true }),
        { merge: true },
      );
      await batch.commit();
      showToast(
        isBn
          ? 'স্টার্টার অ্যাড প্যাকেজগুলো ডাটাবেসে যুক্ত হয়েছে!'
          : 'Starter ad packages added to database!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'adPackages');
    }
  };

  const handleAdminToggleAllowCustomBudget = async (allow: boolean) => {
    if (!isAdmin) return;
    try {
      await setDoc(
        doc(db, 'settings', 'paymentConfig'),
        buildPaymentConfigDoc({ allowCustomAdBudget: allow }),
        { merge: true },
      );
      showToast(
        allow
          ? isBn
            ? 'কাস্টম বাজেট অপশন চালু করা হয়েছে।'
            : 'Custom budget option enabled.'
          : isBn
            ? 'কাস্টম বাজেট অপশন বন্ধ করা হয়েছে।'
            : 'Custom budget option disabled.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/paymentConfig');
    }
  };

  const handleResolveReport = async (
    report: ReportItem,
    action: 'delete_target' | 'dismiss',
  ) => {
    if (!isAdmin) return;
    let currentOp = OperationType.UPDATE;
    let currentPath = `reports/${report.id}`;
    try {
      if (action === 'delete_target') {
        if (report.targetType === 'post') {
          const inDb = dbPosts.some((p) => p.id === report.targetId);
          if (inDb) {
            currentOp = OperationType.DELETE;
            currentPath = `posts/${report.targetId}`;
            await deleteDoc(doc(db, 'posts', report.targetId));
          }
        } else if (report.targetType === 'comment' && report.postId) {
          currentOp = OperationType.DELETE;
          currentPath = `posts/${report.postId}/comments/${report.targetId}`;
          await deleteDoc(doc(db, `posts/${report.postId}/comments`, report.targetId));
        } else if (report.targetType === 'user' && report.targetAuthorId) {
          currentOp = OperationType.UPDATE;
          currentPath = `users/${report.targetAuthorId}`;
          await updateDoc(doc(db, 'users', report.targetAuthorId), {
            isBlocked: true,
            updatedAt: serverTimestamp(),
          });
        }
      }
      currentOp = OperationType.UPDATE;
      currentPath = `reports/${report.id}`;
      await updateDoc(doc(db, 'reports', report.id), {
        status: action === 'delete_target' ? 'resolved' : 'dismissed',
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'রিপোর্ট নিষ্পত্তি করা হয়েছে।' : 'Report resolved.');
    } catch (err) {
      handleFirestoreError(err, currentOp, currentPath);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const handleSaveCreatorSettings = async (
    scopeId: string,
    scopeType: 'profile' | 'page',
    partial: {
      monetization?: MonetizationSettings;
      moderation?: ModerationRuleSettings;
      linkedAccounts?: LinkedAccounts;
      fanTools?: FanEngagementTools;
    },
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const ref = doc(db, 'creatorSettings', scopeId);
    try {
      const existingSnap = await getDoc(ref);
      const base = createDefaultCreatorSettings(scopeId, scopeType, currentUser.uid);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          scopeId,
          scopeType,
          ownerId: currentUser.uid,
          monetization: partial.monetization || base.monetization,
          moderation: partial.moderation || base.moderation,
          linkedAccounts: partial.linkedAccounts || base.linkedAccounts,
          fanTools: partial.fanTools || base.fanTools,
          policyStatus: 'clean',
          policyNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (partial.monetization) patch.monetization = partial.monetization;
        if (partial.moderation) patch.moderation = partial.moderation;
        if (partial.linkedAccounts) patch.linkedAccounts = partial.linkedAccounts;
        if (partial.fanTools) patch.fanTools = partial.fanTools;
        await updateDoc(ref, patch);
      }
      showToast(isBn ? 'ড্যাশবোর্ড সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে।' : 'Dashboard settings saved successfully.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `creatorSettings/${scopeId}`);
    }
  };

  const handleUpdatePageRoles = async (
    page: Community,
    admins: string[],
    editors: string[],
    moderators?: string[],
  ) => {
    if (!currentUser || (page.creatorId !== currentUser.uid && !isAdmin)) return;
    try {
      await updateDoc(doc(db, 'pages', page.id), {
        admins: Array.from(new Set(admins)).slice(0, 20),
        editors: Array.from(new Set(editors)).slice(0, 30),
        moderators: Array.from(new Set(moderators ?? (page.moderators || []))).slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'পেজের অ্যাক্সেস ও রোল আপডেট করা হয়েছে।' : 'Page access & roles updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pages/${page.id}`);
    }
  };

  const handleTransferPageOwnership = async (page: Community, newOwner: UserProfile) => {
    if (!currentUser || (page.creatorId !== currentUser.uid && !isAdmin)) return;
    try {
      await updateDoc(doc(db, 'pages', page.id), {
        creatorId: newOwner.uid,
        creatorName: newOwner.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isBn
          ? `পেজের মালিকানা ${newOwner.displayName}-কে স্থানান্তর করা হয়েছে।`
          : `Page ownership transferred to ${newOwner.displayName}.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pages/${page.id}`);
    }
  };

  const handleUpdatePostCommentAudience = async (
    post: Post,
    audience: 'public' | 'friends' | 'mentioned',
  ) => {
    if (!currentUser || (post.authorId !== currentUser.uid && !isAdmin)) return;
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        commentAudience: audience,
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'কমেন্ট প্রাইভেসি আপডেট হয়েছে।' : 'Post comment audience updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleSubmitCopyrightClaim = async (payload: {
    target: CopyrightTarget;
    originalProofUrl: string;
    reason: string;
    ownershipDeclaration: boolean;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const strikeId = makeSafeId('cpr');
    await setDoc(doc(db, 'copyrightStrikes', strikeId), {
      reporterId: currentUser.uid,
      reporterName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      reporterEmail: (userPrivateInfo?.email || firebaseUser?.email || '').slice(0, 120),
      accusedUserId: payload.target.accusedUserId,
      accusedUserName: payload.target.accusedUserName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      targetType: payload.target.targetType,
      targetId: payload.target.targetId,
      targetPreview: (payload.target.targetPreview || '').slice(0, 240),
      targetMediaUrl: (payload.target.targetMediaUrl || '').slice(0, 500),
      originalProofUrl: payload.originalProofUrl.slice(0, 500),
      reason: payload.reason.slice(0, 600),
      ownershipDeclaration: true,
      status: 'pending',
      appealMessage: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast(
      isBn
        ? 'কপিরাইট অভিযোগ সফলভাবে জমা হয়েছে।'
        : 'Copyright infringement claim submitted for review.',
    );
  };

  const handleAppealCopyrightStrike = async (
    strike: CopyrightStrike,
    appealMessage: string,
  ) => {
    if (!currentUser || strike.accusedUserId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'copyrightStrikes', strike.id), {
        status: 'appealed',
        appealMessage: appealMessage.slice(0, 600),
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'আপনার আপিল জমা হয়েছে।' : 'Your copyright appeal has been submitted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `copyrightStrikes/${strike.id}`);
    }
  };

  const handleAdminCopyrightAction = async (
    strike: CopyrightStrike,
    action: 'issue_strike' | 'remove_content' | 'dismiss' | 'resolve_appeal' | 'suspend_user',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      if (action === 'issue_strike') {
        await updateDoc(doc(db, 'copyrightStrikes', strike.id), {
          status: 'strike_issued',
          adminNote: adminNote.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', strike.accusedUserId), {
          copyrightStrikesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'remove_content') {
        const colName = strike.targetType === 'short' ? 'shorts' : 'posts';
        await deleteDoc(doc(db, colName, strike.targetId)).catch(() => {});
        await updateDoc(doc(db, 'copyrightStrikes', strike.id), {
          status: 'content_removed',
          adminNote: adminNote.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'dismiss') {
        await updateDoc(doc(db, 'copyrightStrikes', strike.id), {
          status: 'dismissed',
          adminNote: adminNote.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'resolve_appeal') {
        await updateDoc(doc(db, 'copyrightStrikes', strike.id), {
          status: 'appeal_resolved',
          adminNote: adminNote.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'suspend_user') {
        await updateDoc(doc(db, 'users', strike.accusedUserId), {
          isBlocked: true,
          status: 'suspended',
          suspendReason: adminNote.slice(0, 200) || 'Repeated copyright infringement',
          updatedAt: serverTimestamp(),
        });
      }
      showToast(isBn ? 'কপিরাইট অ্যাকশন সম্পন্ন হয়েছে।' : 'Copyright action completed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `copyrightStrikes/${strike.id}`);
    }
  };

  const handleSavePrivacyDefaults = async (next: PrivacyGlobalDefaults) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'siteConfig', 'privacyDefaults'), {
        followersVisibility: next.followersVisibility,
        followingVisibility: next.followingVisibility,
        friendsVisibility: next.friendsVisibility,
        whoCanFollow: next.whoCanFollow,
        publicPostComments: next.publicPostComments,
        publicPostNotifications: next.publicPostNotifications,
        publicProfileInfo: next.publicProfileInfo,
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'গ্লোবাল প্রাইভেসি ডিফল্ট সেভ হয়েছে।' : 'Global privacy defaults saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/privacyDefaults');
    }
  };

  const handleSendInvite = async (
    targetType: 'page' | 'group',
    community: Community,
    recipient: UserProfile,
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const inviteId = makeSafeId('inv');
    try {
      await setDoc(doc(db, 'pageInvites', inviteId), {
        inviterId: currentUser.uid,
        inviterName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        inviterPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        recipientId: recipient.uid,
        recipientName: recipient.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        targetType,
        targetId: community.id,
        targetName: community.name.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await sendNotification(
        recipient.uid,
        'page_invite',
        isBn
          ? `${currentUser.displayName} আপনাকে "${community.name}" ${
              targetType === 'page' ? 'পেজে' : 'গ্রুপে'
            } আমন্ত্রণ জানিয়েছেন`
          : `${currentUser.displayName} invited you to the ${targetType} "${community.name}"`,
      );
      showToast(
        isBn
          ? `${recipient.displayName}-কে আমন্ত্রণ পাঠানো হয়েছে!`
          : `Invitation sent to ${recipient.displayName}!`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `pageInvites/${inviteId}`);
    }
  };

  const handleRespondInvite = async (invite: PageInvite, accept: boolean) => {
    if (!currentUser || invite.recipientId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'pageInvites', invite.id), {
        status: accept ? 'accepted' : 'declined',
        updatedAt: serverTimestamp(),
      });
      if (accept) {
        const colName = invite.targetType === 'group' ? 'groups' : 'pages';
        const commRef = doc(db, colName, invite.targetId);
        const commSnap = await getDoc(commRef);
        if (commSnap.exists()) {
          const existingMembers = Array.isArray(commSnap.data().members)
            ? (commSnap.data().members as string[])
            : [];
          if (!existingMembers.includes(currentUser.uid)) {
            await updateDoc(commRef, {
              members: Array.from(new Set([...existingMembers, currentUser.uid])),
              memberCount: increment(1),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      showToast(
        accept
          ? isBn
            ? `"${invite.targetName}"-এ যোগ দিয়েছেন!`
            : `Joined "${invite.targetName}"!`
          : isBn
            ? 'আমন্ত্রণটি বাতিল করা হয়েছে।'
            : 'Invitation declined.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pageInvites/${invite.id}`);
    }
  };

  const handleSubmitSupportTicket = async (payload: {
    category: SupportTicketCategory;
    subject: string;
    message: string;
    screenshotUrl?: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const ticketId = makeSafeId('tkt');
    try {
      const docData: Record<string, unknown> = {
        userId: currentUser.uid,
        userName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        userPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        category: payload.category,
        subject: payload.subject.slice(0, LIMITS.TICKET_SUBJECT_MAX),
        message: payload.message.slice(0, LIMITS.TICKET_MESSAGE_MAX),
        status: 'open',
        adminReply: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.screenshotUrl && payload.screenshotUrl.trim()) {
        docData.screenshotUrl = payload.screenshotUrl.trim().slice(0, LIMITS.PHOTO_MAX);
      }
      await setDoc(doc(db, 'supportTickets', ticketId), docData);
      showToast(isBn ? 'আপনার সাপোর্ট টিকেট জমা হয়েছে!' : 'Your support ticket has been submitted!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supportTickets/${ticketId}`);
    }
  };

  const handleAdminReplyTicket = async (
    ticket: SupportTicket,
    status: SupportTicket['status'],
    adminReply: string,
  ) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'supportTickets', ticket.id), {
        status,
        adminReply: adminReply.slice(0, LIMITS.TICKET_REPLY_MAX),
        updatedAt: serverTimestamp(),
      });
      await sendNotification(
        ticket.userId,
        'support_reply',
        isBn
          ? `আপনার সাপোর্ট টিকেট "${ticket.subject}"-এ অ্যাডমিনের উত্তর এসেছে`
          : `Admin replied to your support ticket "${ticket.subject}"`,
      );
      showToast(isBn ? 'সাপোর্ট টিকেট আপডেট করা হয়েছে।' : 'Support ticket updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticket.id}`);
    }
  };

  const handleAdminUpdateCreatorStatus = async (
    scopeId: string,
    scopeType: 'profile' | 'page',
    ownerId: string,
    updates: {
      monetization: MonetizationSettings;
      policyStatus: PolicyStatus;
      policyNote: string;
    },
  ) => {
    if (!isAdmin) return;
    const ref = doc(db, 'creatorSettings', scopeId);
    try {
      const existingSnap = await getDoc(ref);
      const base = createDefaultCreatorSettings(scopeId, scopeType, ownerId);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          scopeId,
          scopeType,
          ownerId,
          monetization: updates.monetization,
          moderation: base.moderation,
          linkedAccounts: base.linkedAccounts,
          fanTools: base.fanTools,
          policyStatus: updates.policyStatus,
          policyNote: updates.policyNote.slice(0, 240),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          monetization: updates.monetization,
          policyStatus: updates.policyStatus,
          policyNote: updates.policyNote.slice(0, 240),
          updatedAt: serverTimestamp(),
        });
      }
      showToast(
        isBn
          ? 'ক্রিয়েটর মনিটাইজেশন ও নীতিমালা স্ট্যাটাস আপডেট হয়েছে।'
          : 'Creator monetization & policy status updated.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `creatorSettings/${scopeId}`);
    }
  };

  const handleAdminToggleVerifyUser = async (target: UserProfile) => {
    if (!isAdmin) return;
    const nextVerified = !target.isVerified;
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        isVerified: nextVerified,
        badgeType: nextVerified ? (target.badgeType && target.badgeType !== 'none' ? target.badgeType : 'blue') : 'none',
        verificationStatus: nextVerified ? 'approved' : 'none',
        updatedAt: serverTimestamp(),
      });
      await sendNotification(
        target.uid,
        'verification',
        nextVerified
          ? isBn
            ? 'অভিনন্দন! আপনার অ্যাকাউন্টে ব্লু ব্যাজ (Verified) যুক্ত হয়েছে।'
            : 'Congratulations! Your account has been verified with a Blue Badge.'
          : isBn
            ? 'আপনার অ্যাকাউন্টের ব্লু ব্যাজ স্থগিত করা হয়েছে।'
            : 'Your account Blue Badge verification has been removed.',
      );
      showToast(
        nextVerified
          ? isBn
            ? `${target.displayName}-কে ভেরিফায়েড ব্লু ব্যাজ দেওয়া হয়েছে।`
            : `Blue Badge granted to ${target.displayName}.`
          : isBn
            ? `${target.displayName}-এর ভেরিফায়েড ব্যাজ সরানো হয়েছে।`
            : `Blue Badge removed from ${target.displayName}.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const logAdminAudit = async (
    action: string,
    targetType: AuditTargetType,
    targetId: string,
    targetName: string,
    details: string,
  ) => {
    if (!isAdmin || !currentUser) return;
    try {
      const logId = makeSafeId('aud');
      await setDoc(doc(db, 'adminAuditLogs', logId), {
        adminId: currentUser.uid,
        adminName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        action: action.slice(0, 80),
        targetType,
        targetId: targetId.slice(0, 128),
        targetName: targetName.slice(0, 100),
        details: details.slice(0, 500),
        createdAt: serverTimestamp(),
      });
    } catch {
      // non-blocking audit log write
    }
  };

  const handleToggleFollow = async (targetUser: UserProfile) => {
    if (!currentUser || currentUser.isBlocked || targetUser.uid === currentUser.uid) return;
    const followId = `${currentUser.uid}_${targetUser.uid}`;
    const alreadyFollowing = followingIds.has(targetUser.uid);

    // Optimistic UI update
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (alreadyFollowing) next.delete(targetUser.uid);
      else next.add(targetUser.uid);
      return next;
    });

    try {
      const batch = writeBatch(db);
      if (alreadyFollowing) {
        batch.delete(doc(db, 'follows', followId));
        batch.update(doc(db, 'users', targetUser.uid), {
          followersCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', currentUser.uid), {
          followingCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'follows', followId), {
          followerId: currentUser.uid,
          followingId: targetUser.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', targetUser.uid), {
          followersCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', currentUser.uid), {
          followingCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      if (!alreadyFollowing) {
        sendNotification(
          targetUser.uid,
          'follow',
          isBn
            ? `${currentUser.displayName} আপনাকে ফলো করেছেন।`
            : `${currentUser.displayName} started following you.`,
        ).catch(() => {});
      }
    } catch (err) {
      // Revert optimistic update
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (alreadyFollowing) next.add(targetUser.uid);
        else next.delete(targetUser.uid);
        return next;
      });
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  const handleCreateAdFundRequest = async (payload: {
    amount: number;
    paymentMethod: PaymentMethod;
    senderNumber: string;
    transactionId: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const reqId = makeSafeId('fund');
    try {
      await setDoc(doc(db, 'adFundRequests', reqId), {
        userId: currentUser.uid,
        userName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        userPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        amount: Math.round(Number(payload.amount)),
        paymentMethod: payload.paymentMethod,
        senderNumber: payload.senderNumber.trim().slice(0, 40),
        transactionId: payload.transactionId.trim().slice(0, LIMITS.TRX_ID_MAX),
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `adFundRequests/${reqId}`);
    }
  };

  const handleAdminReviewAdFund = async (
    req: AdFundRequest,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'adFundRequests', req.id), {
        status,
        adminNote: adminNote.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      if (status === 'approved') {
        batch.update(doc(db, 'users', req.userId), {
          adWalletBalance: increment(req.amount),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await logAdminAudit(
        status === 'approved' ? 'Approve Ad Fund Top-Up' : 'Reject Ad Fund Top-Up',
        'ad_fund',
        req.userId,
        req.userName,
        `৳${req.amount} via ${req.paymentMethod} (TrxID: ${req.transactionId})${adminNote ? ` — ${adminNote}` : ''}`,
      );
      await sendNotification(
        req.userId,
        'ad_fund',
        status === 'approved'
          ? isBn
            ? `আপনার ৳${formatNumber(req.amount)} অ্যাড ফান্ড অনুমোদিত হয়েছে!`
            : `Your ৳${formatNumber(req.amount)} ad fund top-up has been approved!`
          : isBn
            ? `আপনার ৳${formatNumber(req.amount)} অ্যাড ফান্ড অনুরোধ বাতিল হয়েছে।`
            : `Your ৳${formatNumber(req.amount)} ad fund request was rejected.`,
      );
      showToast(
        status === 'approved'
          ? isBn
            ? 'অ্যাড ফান্ড অনুমোদিত ও ব্যালেন্স যুক্ত হয়েছে!'
            : 'Ad fund approved & credited!'
          : isBn
            ? 'অ্যাড ফান্ড অনুরোধ বাতিল করা হয়েছে।'
            : 'Ad fund request rejected.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `adFundRequests/${req.id}`);
    }
  };

  const handleAdminEditUserAccount = async (
    target: UserProfile,
    payload: AdminUserEditPayload,
  ) => {
    if (!isAdmin || !currentUser) return;
    const prevAdWallet = Number(target.adWalletBalance || 0);
    const prevEarnings = Number(target.walletBalance || 0);
    const nextAdWallet = Math.max(0, Number((prevAdWallet + payload.adWalletDelta).toFixed(2)));
    const nextEarnings = Math.max(0, Number((prevEarnings + payload.earningsDelta).toFixed(2)));

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', target.uid), {
        displayName: payload.displayName,
        nameLower: payload.displayName.toLowerCase().slice(0, LIMITS.NAME_LOWER_MAX),
        bio: payload.bio,
        city: payload.city,
        emailNote: payload.emailNote,
        role: payload.role,
        isVerified: payload.badgeType !== 'none',
        badgeType: payload.badgeType,
        verificationStatus: payload.verificationStatus,
        isModerator: payload.isModerator,
        isPopular: payload.isPopular,
        monetizationStatus: payload.monetizationStatus,
        adWalletBalance: nextAdWallet,
        walletBalance: nextEarnings,
        updatedAt: serverTimestamp(),
      });

      const reasonText = payload.reason || 'Admin account edit';
      if (payload.earningsDelta !== 0) {
        batch.set(doc(db, 'walletAdjustments', makeSafeId('wadj')), {
          userId: target.uid,
          userName: payload.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
          adminId: currentUser.uid,
          adminName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
          type: payload.earningsDelta > 0 ? 'credit' : 'debit',
          amount: Math.abs(payload.earningsDelta),
          previousBalance: prevEarnings,
          newBalance: nextEarnings,
          reason: `[Earnings] ${reasonText}`.slice(0, 300),
          createdAt: serverTimestamp(),
        });
      }
      if (payload.adWalletDelta !== 0) {
        batch.set(doc(db, 'walletAdjustments', makeSafeId('wadj')), {
          userId: target.uid,
          userName: payload.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
          adminId: currentUser.uid,
          adminName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
          type: payload.adWalletDelta > 0 ? 'credit' : 'debit',
          amount: Math.abs(payload.adWalletDelta),
          previousBalance: prevAdWallet,
          newBalance: nextAdWallet,
          reason: `[Ad Wallet] ${reasonText}`.slice(0, 300),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();

      await logAdminAudit(
        'Edit User Account',
        'user',
        target.uid,
        payload.displayName,
        `Role:${payload.role}, Badge:${payload.badgeType}(${payload.verificationStatus}), Flags:[M:${payload.isModerator},P:${payload.isPopular}], Mon:${payload.monetizationStatus}, AdWalletΔ:${payload.adWalletDelta}, EarningsΔ:${payload.earningsDelta}. Reason: ${reasonText}`,
      );
      showToast(
        isBn
          ? `"${payload.displayName}"-এর অ্যাকাউন্ট আপডেট হয়েছে।`
          : `Updated account for "${payload.displayName}".`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleSaveMonetizationConfig = async (
    config: Omit<MonetizationConfig, 'updatedAtMs'>,
  ) => {
    if (!isAdmin) return;
    try {
      const ratePost = Math.min(50, Math.max(0, Number(config.ratePerViewPost ?? 0.05)));
      const rateVideo = Math.min(50, Math.max(0, Number(config.ratePerViewVideo ?? 0.15)));
      const rateShort = Math.min(50, Math.max(0, Number(config.ratePerViewShort ?? 0.1)));
      await setDoc(doc(db, 'settings', 'monetizationConfig'), {
        requiredFollowers: Math.max(0, Math.round(Number(config.requiredFollowers || 0))),
        requiredViews: Math.max(0, Math.round(Number(config.requiredViews || 0))),
        requiredPosts: Math.max(0, Math.round(Number(config.requiredPosts || 0))),
        adRevenuePerEvent: Math.min(20, Math.max(0.2, Number(config.adRevenuePerEvent || 2))),
        ratePerViewPost: ratePost,
        ratePerViewVideo: rateVideo,
        ratePerViewShort: rateShort,
        creatorSharePercent: 50,
        minWithdrawalAmount: Math.max(50, Number(config.minWithdrawalAmount || 50)),
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit(
        'Update Monetization Config',
        'config',
        'monetizationConfig',
        'Monetization Config',
        `Rates Post:৳${ratePost}, Video:৳${rateVideo}, Short:৳${rateShort}, MinW:৳${config.minWithdrawalAmount}`,
      );
      showToast(
        isBn
          ? 'মনিটাইজেশন টার্গেট ও ৫০/৫০ সেটিংস সংরক্ষণ করা হয়েছে।'
          : 'Monetization targets & 50/50 settings saved.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/monetizationConfig');
    }
  };

  const handleSaveAdRevenueConfig = async (
    config: Omit<AdRevenueConfig, 'updatedAtMs'>,
  ) => {
    if (!isAdmin) return;
    try {
      const advertiserRatePerView = Math.min(100, Math.max(0, Number(config.advertiserRatePerView) || 0));
      const creatorRatePerView = Math.min(100, Math.max(0, Number(config.creatorRatePerView) || 0));
      const postViewRate = Math.min(50, Math.max(0, Number(config.postViewRate) || 0));
      const videoViewRate = Math.min(50, Math.max(0, Number(config.videoViewRate) || 0));
      const shortViewRate = Math.min(50, Math.max(0, Number(config.shortViewRate) || 0));
      const impressionCooldownSeconds = Math.min(
        86400,
        Math.max(5, Math.round(Number(config.impressionCooldownSeconds) || 60)),
      );
      const autoPublishFundedAds =
        typeof config.autoPublishFundedAds === 'boolean' ? config.autoPublishFundedAds : true;
      await setDoc(doc(db, 'settings', 'adRevenueConfig'), {
        advertiserRatePerView,
        creatorRatePerView,
        postViewRate,
        videoViewRate,
        shortViewRate,
        impressionCooldownSeconds,
        autoPublishFundedAds,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit(
        'Update Ad Revenue Config',
        'config',
        'adRevenueConfig',
        'Ad Revenue Config',
        `Adv/View:৳${advertiserRatePerView}, Creator/View:৳${creatorRatePerView}, Cooldown:${impressionCooldownSeconds}s, AutoPublish:${autoPublishFundedAds}`,
      );
      showToast(t('adRevenueConfigSavedToast'));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/adRevenueConfig');
    }
  };

  const handleSaveAdsControlConfig = async (
    next: Omit<AdsControlConfig, 'updatedAtMs'>,
  ) => {
    if (!isAdmin) return;
    try {
      const sanitizedRates = {
        ...next.ratesAndRewards,
        bannerViewRate: Math.min(10, Math.max(0, Number(next.ratesAndRewards.bannerViewRate) || 0)),
        videoViewRate: Math.min(10, Math.max(0, Number(next.ratesAndRewards.videoViewRate) || 0)),
        rewardedViewCredit: Math.min(
          10,
          Math.max(0, Number(next.ratesAndRewards.rewardedViewCredit) || 0),
        ),
        dedupCooldownSeconds: Math.min(
          86400,
          Math.max(5, Math.round(Number(next.ratesAndRewards.dedupCooldownSeconds) || 60)),
        ),
        rewardedCooldownSeconds: Math.min(
          86400,
          Math.max(10, Math.round(Number(next.ratesAndRewards.rewardedCooldownSeconds) || 120)),
        ),
        maxRewardedPerDay: Math.min(
          50,
          Math.max(1, Math.round(Number(next.ratesAndRewards.maxRewardedPerDay) || 5)),
        ),
      };
      const sanitizedRules = {
        ...next.monetizedPostRules,
        videoAdEveryNPosts: Math.min(
          50,
          Math.max(1, Math.round(Number(next.monetizedPostRules.videoAdEveryNPosts) || 3)),
        ),
        maxAdsPerFeedSession: Math.min(
          100,
          Math.max(1, Math.round(Number(next.monetizedPostRules.maxAdsPerFeedSession) || 12)),
        ),
        maxBannerAdsPerUserPerHour: Math.min(
          200,
          Math.max(1, Math.round(Number(next.monetizedPostRules.maxBannerAdsPerUserPerHour) || 20)),
        ),
        maxVideoAdsPerUserPerHour: Math.min(
          100,
          Math.max(1, Math.round(Number(next.monetizedPostRules.maxVideoAdsPerUserPerHour) || 10)),
        ),
      };
      await setDoc(doc(db, 'settings', 'adsControlConfig'), {
        networks: next.networks,
        placements: next.placements,
        monetizedPostRules: sanitizedRules,
        ratesAndRewards: sanitizedRates,
        updatedAt: serverTimestamp(),
      });
      await logAdminAudit(
        'Update Ads Control Config',
        'config',
        'adsControlConfig',
        'Ads Control',
        `VideoEveryN:${sanitizedRules.videoAdEveryNPosts}, BannerRate:৳${sanitizedRates.bannerViewRate}, VideoRate:৳${sanitizedRates.videoViewRate}, RewardCredit:৳${sanitizedRates.rewardedViewCredit}`,
      );
      showToast(t('adsControlSavedToast'));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/adsControlConfig');
      throw err;
    }
  };

  const handleSubmitMonetizationApp = async (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    targetName: string;
    followersCount: number;
    viewsCount: number;
    postsCount: number;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const appId = makeSafeId('mon');
    try {
      await setDoc(doc(db, 'monetizationApplications', appId), {
        applicantId: currentUser.uid,
        applicantName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        applicantPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        targetType: payload.targetType,
        targetId: payload.targetId,
        targetName: payload.targetName.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        followersCount: Math.max(0, Math.round(payload.followersCount)),
        viewsCount: Math.max(0, Math.round(payload.viewsCount)),
        postsCount: Math.max(0, Math.round(payload.postsCount)),
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isBn
          ? 'মনিটাইজেশন প্রোগ্রামের আবেদন জমা হয়েছে!'
          : 'Monetization program application submitted!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `monetizationApplications/${appId}`);
    }
  };

  const handleAdminReviewMonetizationApp = async (
    app: MonetizationApplication,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'monetizationApplications', app.id), {
        status,
        adminNote: adminNote.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      batch.update(
        doc(db, app.targetType === 'page' ? 'pages' : 'users', app.targetId),
        {
          monetizationStatus: status,
          updatedAt: serverTimestamp(),
        },
      );
      await batch.commit();
      await logAdminAudit(
        status === 'approved' ? 'Approve Monetization' : 'Reject Monetization',
        'monetization',
        app.targetId,
        app.targetName,
        `Status: ${status}${adminNote ? ` — ${adminNote}` : ''}`,
      );
      await sendNotification(
        app.applicantId,
        'monetization',
        status === 'approved'
          ? isBn
            ? `অভিনন্দন! "${app.targetName}"-এর মনিটাইজেশন অনুমোদিত হয়েছে।`
            : `Congratulations! Monetization approved for "${app.targetName}".`
          : isBn
            ? `"${app.targetName}"-এর মনিটাইজেশন আবেদনটি বাতিল হয়েছে।`
            : `Monetization application for "${app.targetName}" was rejected.`,
      );
      showToast(
        status === 'approved'
          ? isBn
            ? 'মনিটাইজেশন অনুমোদিত হয়েছে!'
            : 'Monetization approved!'
          : isBn
            ? 'আবেদনটি বাতিল করা হয়েছে।'
            : 'Application rejected.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `monetizationApplications/${app.id}`);
    }
  };

  const handleSubmitWithdrawal = async (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    amount: number;
    method: WithdrawalMethod;
    accountNumber: string;
    accountDetails: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const minAmt = Math.max(50, Number(monetizationConfig.minWithdrawalAmount || 50));
    const currentBalance =
      payload.targetType === 'page'
        ? Number(pages.find((p) => p.id === payload.targetId)?.walletBalance || 0)
        : Number(currentUser.walletBalance || 0);

    if (payload.amount < minAmt || payload.amount > currentBalance) {
      showToast(
        isBn
          ? `উত্তোলনের পরিমাণ ন্যূনতম ৳${formatNumber(minAmt)} এবং ব্যালেন্সের মধ্যে হতে হবে।`
          : `Withdrawal amount must be at least ৳${formatNumber(minAmt)} and within your balance.`,
      );
      return;
    }

    const reqId = makeSafeId('wd');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'withdrawalRequests', reqId), {
        userId: currentUser.uid,
        userName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        userPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        targetType: payload.targetType,
        targetId: payload.targetId,
        amount: Number(payload.amount.toFixed(2)),
        method: payload.method,
        accountNumber: payload.accountNumber.trim().slice(0, 80),
        accountDetails: payload.accountDetails.trim().slice(0, 250),
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(
        doc(db, payload.targetType === 'page' ? 'pages' : 'users', payload.targetId),
        {
          walletBalance: Number((currentBalance - payload.amount).toFixed(2)),
          updatedAt: serverTimestamp(),
        },
      );
      await batch.commit();
      showToast(isBn ? 'টাকা উত্তোলনের অনুরোধ জমা হয়েছে!' : 'Withdrawal request submitted!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `withdrawalRequests/${reqId}`);
    }
  };

  const handleAdminReviewWithdrawal = async (
    req: WithdrawalRequest,
    status: 'approved' | 'paid' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'withdrawalRequests', req.id), {
        status,
        adminNote: adminNote.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      if (status === 'rejected' && req.status !== 'rejected') {
        batch.update(
          doc(db, req.targetType === 'page' ? 'pages' : 'users', req.targetId),
          {
            walletBalance: increment(req.amount),
            updatedAt: serverTimestamp(),
          },
        );
      }
      await batch.commit();
      await sendNotification(
        req.userId,
        'withdrawal',
        status === 'paid'
          ? isBn
            ? `আপনার ৳${formatNumber(req.amount)} উত্তোলন সফলভাবে পরিশোধ করা হয়েছে!`
            : `Your withdrawal of ৳${formatNumber(req.amount)} has been paid!`
          : status === 'approved'
            ? isBn
              ? `আপনার ৳${formatNumber(req.amount)} উত্তোলনের অনুরোধ অনুমোদিত হয়েছে।`
              : `Your withdrawal request of ৳${formatNumber(req.amount)} has been approved.`
            : isBn
              ? `আপনার ৳${formatNumber(req.amount)} উত্তোলনের অনুরোধ বাতিল ও ব্যালেন্স ফেরত দেওয়া হয়েছে।`
              : `Your withdrawal request of ৳${formatNumber(req.amount)} was rejected and refunded.`,
      );
      showToast(isBn ? 'উত্তোলন অনুরোধ আপডেট করা হয়েছে।' : 'Withdrawal request updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `withdrawalRequests/${req.id}`);
    }
  };

  const handleSubmitVerification = async (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    targetName: string;
    badgeType: ApplyableBadgeType;
    channelLink: string;
    followerProof: string;
    reason: string;
    identityType: VerificationIdentityType;
    fullName: string;
    documentNumber: string;
    documentImageUrl: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const reqId = makeSafeId('ver');
    const badgeLabel = getBadgeTypeLabel(payload.badgeType, isBn);
    try {
      await setDoc(doc(db, 'verificationRequests', reqId), {
        userId: currentUser.uid,
        userName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        userPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        targetType: payload.targetType,
        targetId: payload.targetId,
        targetName: payload.targetName.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        badgeType: payload.badgeType,
        channelLink: payload.channelLink.trim().slice(0, LIMITS.LINK_URL_MAX),
        followerProof: payload.followerProof.trim().slice(0, 400),
        reason: payload.reason.trim().slice(0, 600),
        identityType: payload.identityType,
        fullName: payload.fullName.trim().slice(0, 100),
        documentNumber: payload.documentNumber.trim().slice(0, 80),
        documentImageUrl: payload.documentImageUrl.trim().slice(0, LIMITS.PHOTO_MAX),
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (payload.targetType === 'profile') {
        updateDoc(doc(db, 'users', currentUser.uid), {
          verificationStatus: 'pending',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(
        isBn
          ? `${badgeLabel}-এর আবেদন জমা হয়েছে!`
          : `${badgeLabel} verification request submitted!`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `verificationRequests/${reqId}`);
    }
  };

  const handleAdminReviewVerification = async (
    req: VerificationRequest,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    const resolvedBadge: Exclude<VerifiedBadgeType, 'none'> = req.badgeType || 'blue';
    const badgeLabelBn = getBadgeTypeLabel(resolvedBadge, true);
    const badgeLabelEn = getBadgeTypeLabel(resolvedBadge, false);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'verificationRequests', req.id), {
        status,
        adminNote: adminNote.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      if (status === 'approved') {
        batch.update(
          doc(db, req.targetType === 'page' ? 'pages' : 'users', req.targetId),
          req.targetType === 'page'
            ? {
                isVerified: true,
                updatedAt: serverTimestamp(),
              }
            : {
                isVerified: true,
                badgeType: resolvedBadge,
                verificationStatus: 'approved',
                updatedAt: serverTimestamp(),
              },
        );
      } else if (req.targetType === 'profile') {
        batch.update(doc(db, 'users', req.targetId), {
          verificationStatus: 'rejected',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await logAdminAudit(
        status === 'approved' ? 'Approve Verification' : 'Reject Verification',
        'verification',
        req.targetId,
        req.targetName,
        `Badge: ${resolvedBadge}, ID Type: ${req.identityType}, Status: ${status}${adminNote ? ` — ${adminNote}` : ''}`,
      );
      await sendNotification(
        req.userId,
        'verification',
        status === 'approved'
          ? isBn
            ? `অভিনন্দন! "${req.targetName}"-এর ${badgeLabelBn} ভেরিফিকেশন অনুমোদিত হয়েছে।`
            : `Congratulations! ${badgeLabelEn} verification approved for "${req.targetName}".`
          : isBn
            ? `"${req.targetName}"-এর ${badgeLabelBn} ভেরিফিকেশন আবেদন বাতিল করা হয়েছে।${adminNote ? ` কারণ: ${adminNote}` : ''}`
            : `${badgeLabelEn} verification request for "${req.targetName}" was rejected.${adminNote ? ` Reason: ${adminNote}` : ''}`,
      );
      showToast(
        status === 'approved'
          ? isBn
            ? `${badgeLabelBn} অনুমোদিত হয়েছে!`
            : `${badgeLabelEn} approved!`
          : isBn
            ? 'ভেরিফিকেশন আবেদন বাতিল করা হয়েছে।'
            : 'Verification request rejected.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `verificationRequests/${req.id}`);
    }
  };

  const handleCreateEvent = async (payload: CreateEventPayload) => {
    if (!currentUser || currentUser.isBlocked) return;
    const eventId = makeSafeId('evt');
    try {
      await setDoc(doc(db, 'events', eventId), {
        creatorId: currentUser.uid,
        creatorName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        creatorPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        title: payload.title.slice(0, 120),
        description: payload.description.slice(0, 1000),
        location: payload.location.slice(0, 160),
        meetingLink: payload.meetingLink.slice(0, 600),
        startDateIso: payload.startDateIso.slice(0, 60),
        visibility: payload.visibility,
        category: payload.category,
        goingIds: [currentUser.uid],
        interestedIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'ইভেন্ট প্রকাশিত হয়েছে!' : 'Event published!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `events/${eventId}`);
    }
  };

  const handleToggleEventRsvp = async (ev: SocialEvent, status: 'going' | 'interested') => {
    if (!currentUser || currentUser.isBlocked) return;
    const uid = currentUser.uid;
    let nextGoing = [...ev.goingIds];
    let nextInterested = [...ev.interestedIds];
    if (status === 'going') {
      if (nextGoing.includes(uid)) {
        nextGoing = nextGoing.filter((id) => id !== uid);
      } else {
        nextGoing = [uid, ...nextGoing].slice(0, 200);
        nextInterested = nextInterested.filter((id) => id !== uid);
      }
    } else {
      if (nextInterested.includes(uid)) {
        nextInterested = nextInterested.filter((id) => id !== uid);
      } else {
        nextInterested = [uid, ...nextInterested].slice(0, 200);
        nextGoing = nextGoing.filter((id) => id !== uid);
      }
    }
    try {
      await updateDoc(doc(db, 'events', ev.id), {
        goingIds: nextGoing,
        interestedIds: nextInterested,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `events/${ev.id}`);
    }
  };

  const handleDeleteEvent = async (ev: SocialEvent) => {
    if (!currentUser || (!isAdmin && ev.creatorId !== currentUser.uid)) return;
    try {
      await deleteDoc(doc(db, 'events', ev.id));
      showToast(isBn ? 'ইভেন্ট মুছে ফেলা হয়েছে।' : 'Event deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `events/${ev.id}`);
    }
  };

  const handleCreateFundraiser = async (payload: CreateFundraiserPayload) => {
    if (!currentUser || currentUser.isBlocked) return;
    const id = makeSafeId('fnd');
    try {
      await setDoc(doc(db, 'fundraisers', id), {
        creatorId: currentUser.uid,
        creatorName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        creatorPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        title: payload.title.slice(0, 140),
        description: payload.description.slice(0, 1200),
        category: payload.category,
        location: payload.location.slice(0, 120),
        contactInfo: payload.contactInfo.slice(0, 120),
        bloodGroup: payload.bloodGroup.slice(0, 16),
        targetAmount: Math.max(0, Math.min(100000000, payload.targetAmount)),
        raisedAmount: 0,
        supportersCount: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(isBn ? 'ফান্ডরেইজার প্রকাশিত হয়েছে!' : 'Campaign published!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `fundraisers/${id}`);
    }
  };

  const handlePledgeFundraiser = async (item: FundraiserItem, amount: number) => {
    if (!currentUser || currentUser.isBlocked) return;
    const safeAmount = Math.max(0, Math.min(1000000, amount));
    try {
      await updateDoc(doc(db, 'fundraisers', item.id), {
        raisedAmount: Math.min(100000000, Number(item.raisedAmount || 0) + safeAmount),
        supportersCount: Number(item.supportersCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
      showToast(
        item.category === 'blood_donation'
          ? isBn
            ? 'রক্তদানে আগ্রহের জন্য ধন্যবাদ!'
            : 'Thank you for offering to donate!'
          : isBn
            ? 'সহায়তার প্রতিশ্রুতির জন্য ধন্যবাদ!'
            : 'Thank you for pledging support!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `fundraisers/${item.id}`);
    }
  };

  const handleDeleteFundraiser = async (item: FundraiserItem) => {
    if (!currentUser || (!isAdmin && item.creatorId !== currentUser.uid)) return;
    try {
      await deleteDoc(doc(db, 'fundraisers', item.id));
      showToast(isBn ? 'পোস্ট মুছে ফেলা হয়েছে।' : 'Campaign deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `fundraisers/${item.id}`);
    }
  };

  const handleSaveUserSettings = async (nextSettings: UserSettings) => {
    if (!currentUser) return;
    try {
      if (nextSettings.preferences?.darkMode) {
        setLocalDarkPref(nextSettings.preferences.darkMode);
        try {
          localStorage.setItem('bondhumela_dark_mode', nextSettings.preferences.darkMode);
        } catch {
          // ignore
        }
      }
      if (nextSettings.preferences?.language) {
        setLanguage(nextSettings.preferences.language);
      }
      await updateDoc(doc(db, 'users', currentUser.uid), {
        settings: nextSettings,
        updatedAt: serverTimestamp(),
      });
      showToast(t('savedToast'));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  const handleSavePrivateInfo = async (updates: {
    contactEmail: string;
    phone: string;
    birthday: string;
    country: string;
  }) => {
    if (!currentUser || !firebaseUser) return;
    const ref = doc(db, `users/${currentUser.uid}/private`, 'info');
    try {
      const snap = await getDoc(ref);
      const cleanPayload = {
        contactEmail: updates.contactEmail.trim().slice(0, 160),
        phone: updates.phone.trim().slice(0, 40),
        birthday: updates.birthday.trim().slice(0, 40),
        country: updates.country.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      };
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: currentUser.uid,
          email: (firebaseUser.email || '').slice(0, 160),
          ...cleanPayload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, cleanPayload);
      }
      showToast(t('savedToast'));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/private/info`);
    }
  };

  const handleSaveProfileMeta = async (updates: {
    isProfileLocked?: boolean;
    isPictureGuardOn?: boolean;
    work?: string;
    education?: string;
    relationshipStatus?: string;
  }) => {
    if (!currentUser) return;
    try {
      const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.isProfileLocked !== undefined) {
        patch.isProfileLocked = updates.isProfileLocked;
      }
      if (updates.isPictureGuardOn !== undefined) {
        patch.isPictureGuardOn = updates.isPictureGuardOn;
      }
      if (updates.work !== undefined) {
        patch.work = updates.work.trim().slice(0, LIMITS.WORK_MAX);
      }
      if (updates.education !== undefined) {
        patch.education = updates.education.trim().slice(0, LIMITS.EDUCATION_MAX);
      }
      if (updates.relationshipStatus !== undefined) {
        patch.relationshipStatus = updates.relationshipStatus
          .trim()
          .slice(0, LIMITS.RELATIONSHIP_MAX);
      }
      await updateDoc(doc(db, 'users', currentUser.uid), patch);
      showToast(t('savedToast'));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  const handleChangePassword = async (newPassword: string) => {
    if (!firebaseUser) return;
    try {
      await updatePassword(firebaseUser, newPassword);
      showToast(isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।' : 'Password changed successfully.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        throw new Error(
          isBn
            ? 'নিরাপত্তার কারণে অনুগ্রহ করে লগআউট করে পুনরায় লগইন করুন, তারপর পাসওয়ার্ড পরিবর্তন করুন।'
            : 'For security, please log out and log back in, then change your password.',
        );
      }
      throw err;
    }
  };

  const handleDownloadMyData = () => {
    if (!currentUser) return;
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      profile: currentUser,
      privateInfo: userPrivateInfo,
      posts: myOwnPostsAndDrafts,
      shorts: shorts.filter((s) => s.authorId === currentUser.uid),
      pages: pages.filter((p) => p.creatorId === currentUser.uid),
      groups: groups.filter((g) => g.creatorId === currentUser.uid),
      withdrawalRequests: withdrawalRequests.filter((w) => w.userId === currentUser.uid),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bondhumela-data-${currentUser.uid.slice(0, 8)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(
      isBn
        ? 'আপনার তথ্যের JSON কপি ডাউনলোড হচ্ছে।'
        : 'Downloading a JSON copy of your data.',
    );
  };

  const handleToggleDarkModeQuick = async () => {
    const nextMode: 'light' | 'dark' = isDarkActive ? 'light' : 'dark';
    setLocalDarkPref(nextMode);
    try {
      localStorage.setItem('bondhumela_dark_mode', nextMode);
    } catch {
      // ignore
    }
    if (!currentUser) return;
    const baseSettings = currentUser.settings || DEFAULT_USER_SETTINGS;
    const nextSettings: UserSettings = {
      ...baseSettings,
      preferences: {
        ...DEFAULT_USER_SETTINGS.preferences,
        ...(baseSettings.preferences || {}),
        darkMode: nextMode,
      },
    };
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        settings: nextSettings,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // local preference already applied immediately
    }
  };

  const handleChangeLanguageQuick = async (lang: LanguageCode) => {
    setLanguage(lang);
    if (!currentUser) return;
    const baseSettings = currentUser.settings || DEFAULT_USER_SETTINGS;
    const nextSettings: UserSettings = {
      ...baseSettings,
      preferences: {
        ...DEFAULT_USER_SETTINGS.preferences,
        ...(baseSettings.preferences || {}),
        language: lang,
      },
    };
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        settings: nextSettings,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-blocking
    }
  };

  const handleClickNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await updateDoc(doc(db, 'notifications', item.id), { read: true });
      } catch {
        // non-blocking
      }
    }
    if (item.type === 'friend_request' || item.type === 'friend_accept') {
      navigate('/friends');
    } else if (
      item.type === 'page_invite' ||
      item.type === 'support_reply' ||
      item.type === 'verification' ||
      item.type === 'monetization' ||
      item.type === 'withdrawal'
    ) {
      navigate('/creator-dashboard');
    } else if (item.postId) {
      navigate(`/post/${encodeURIComponent(item.postId)}`);
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser || !currentUser) return;
    const uid = firebaseUser.uid;
    try {
      // Clean up user's own posts and profile docs
      const myPosts = dbPosts.filter((p) => p.authorId === uid);
      const batch = writeBatch(db);
      myPosts.forEach((p) => batch.delete(doc(db, 'posts', p.id)));
      notifications.forEach((n) => batch.delete(doc(db, 'notifications', n.id)));
      batch.delete(doc(db, `users/${uid}/private`, 'info'));
      batch.delete(doc(db, 'users', uid));
      await batch.commit();

      await deleteUser(firebaseUser);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        throw new Error(
          isBn
            ? 'নিরাপত্তার কারণে অনুগ্রহ করে লগআউট করে পুনরায় লগইন করুন, তারপর অ্যাকাউন্ট মুছুন।'
            : 'For security, please log out and log back in, then delete your account.',
        );
      }
      throw err;
    }
  };

  // Render Gate 1: Auth loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] dark:bg-[#07111f] flex flex-col items-center justify-center gap-3 p-6">
        <BondhumelaLogo className="w-12 h-12" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t('loadingApp')}</p>
      </div>
    );
  }

  // Render Gate 2: Unauthenticated
  if (!firebaseUser) {
    return <AuthView />;
  }

  // Render Gate 3: Profile loading
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] dark:bg-[#07111f] flex flex-col items-center justify-center gap-3 p-6">
        <BondhumelaLogo className="w-12 h-12" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t('loadingProfile')}</p>
      </div>
    );
  }

  const pendingRequestCount = friendships.filter(
    (f) => f.status === 'pending' && f.recipientId === currentUser.uid && !blockedIds.has(f.requesterId),
  ).length;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const navigateTab = (tab: NavTab) => {
    navigate(TAB_TO_PATH[tab]);
  };

  const openProfile = (uid: string) => {
    navigate(getProfilePath(uid, users));
  };

  const openChat = (uid?: string) => {
    navigate(uid ? `/chat/${encodeURIComponent(uid)}` : '/chat');
  };

  const handleBackNavigation = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleHydrateReaction = (postId: string, type: ReactionType) => {
    setMyReactions((prev) => ({ ...prev, [postId]: type }));
  };

  const openFeedShortComments = async (short: ShortVideo) => {
    setFeedCommentShort(short);
    setFeedShortCommentLoading(true);
    try {
      await handleLoadShortComments(short.id);
    } finally {
      setFeedShortCommentLoading(false);
    }
  };

  const approvedAds = ads.filter(
    (a) => (a.status === 'approved' || a.status === 'active') && Number(a.budgetUsed || 0) < a.budget,
  );
  const hideReactionCounts = Boolean(currentUser.settings?.preferences?.hideReactionCounts);

  const renderHomeFeed = () => {
    const feedPosts = posts.filter((p) => !p.communityId);
    const feedNodes: React.ReactNode[] = [];
    let shortCursor = 0;
    let adCursor = 0;
    let monetizedPostCounter = 0;
    let sessionNetworkAdsShown = 0;
    const postAdRules = adsControlConfig.monetizedPostRules;
    const videoEveryN = Math.max(1, Number(postAdRules.videoAdEveryNPosts || 3));
    const maxSessionAds = Math.max(1, Number(postAdRules.maxAdsPerFeedSession || 12));

    feedPosts.forEach((post, idx) => {
      const monetizedAd = approvedAds.length > 0 ? approvedAds[idx % approvedAds.length] : null;
      const authorMonetized = usersMap[post.authorId]?.monetizationStatus === 'approved';
      const pageMonetized =
        Boolean(post.communityId && post.communityType === 'page') &&
        pages.some((pg) => pg.id === post.communityId && pg.monetizationStatus === 'approved');
      const isMonetizedPostEligible = authorMonetized || pageMonetized;

      let showMonetizedBannerSlot = false;
      let showMonetizedVideoSlot = false;
      if (isMonetizedPostEligible) {
        monetizedPostCounter += 1;
        if (
          postAdRules.bannerEnabledOnMonetizedPosts &&
          sessionNetworkAdsShown < maxSessionAds &&
          resolveEligibleNetworks(adsControlConfig, 'feedBanner').length > 0
        ) {
          showMonetizedBannerSlot = true;
          sessionNetworkAdsShown += 1;
        }
        const meetsMediaRule =
          !postAdRules.requireMediaForVideoAd ||
          Boolean(
            post.photoUrl ||
              (post.linkUrl && (post.linkType === 'video' || post.linkType === 'youtube')),
          );
        if (
          postAdRules.videoEnabledOnMonetizedPosts &&
          meetsMediaRule &&
          monetizedPostCounter % videoEveryN === 0 &&
          sessionNetworkAdsShown < maxSessionAds &&
          resolveEligibleNetworks(adsControlConfig, 'postVideo').length > 0
        ) {
          showMonetizedVideoSlot = true;
          sessionNetworkAdsShown += 1;
        }
      }

      feedNodes.push(
        <PostCard
          key={post.id}
          post={post}
          authorProfile={usersMap[post.authorId]}
          usersMap={usersMap}
          currentUser={currentUser}
          isAdmin={isAdmin}
          myReaction={myReactions[post.id] || null}
          comments={mergedCommentsByPost[post.id] || []}
          onOpenProfile={openProfile}
          onReact={handleReact}
          onEditPost={handleEditPost}
          onDeletePost={handleDeletePost}
          onLoadComments={handleLoadComments}
          onAddComment={handleAddComment}
          onEditComment={handleEditComment}
          onDeleteComment={handleDeleteComment}
          onReport={setReportTarget}
          onBlockUser={handleBlockUser}
          onShare={setShareTarget}
          onOpenLikesList={setLikesModalPost}
          onViewPost={handleViewPost}
          onOpenCommunity={openCommunityDetail}
          moderationRules={
            post.authorId === currentUser.uid
              ? creatorSettingsMap[currentUser.uid]?.moderation
              : undefined
          }
          topFanIds={creatorSettingsMap[post.authorId]?.fanTools.topFanIds}
          hideReactionCounts={hideReactionCounts}
          sponsoredAd={monetizedAd}
          onAdEvent={handlePostAdEvent}
          isSaved={savedPostIdSet.has(post.id)}
          onToggleSave={handleToggleSavePost}
          isFollowingAuthor={followingIds.has(post.authorId)}
          onToggleFollow={handleToggleFollow}
          isFriendWithAuthor={friendships.some(
            (f) =>
              f.status === 'accepted' &&
              ((f.requesterId === currentUser.uid && f.recipientId === post.authorId) ||
                (f.recipientId === currentUser.uid && f.requesterId === post.authorId)),
          )}
          onUpdateCommentAudience={handleUpdatePostCommentAudience}
          onReportCopyright={setCopyrightTarget}
          adsControlConfig={adsControlConfig}
          isMonetizedPostEligible={isMonetizedPostEligible}
          showMonetizedBannerSlot={showMonetizedBannerSlot}
          showMonetizedVideoSlot={showMonetizedVideoSlot}
          onTrackNetworkAdEvent={handleTrackNetworkAdEvent}
        />,
      );

      if ((idx + 1) % 2 === 0 && shortCursor < shorts.length) {
        const short = shorts[shortCursor++];
        const shortAd = approvedAds.length > 0 ? approvedAds[shortCursor % approvedAds.length] : null;
        feedNodes.push(
          <FeedShortCard
            key={`feed-short-${short.id}`}
            short={short}
            authorProfile={usersMap[short.authorId]}
            liked={Boolean(likedShortIds[short.id])}
            canDelete={short.authorId === currentUser.uid || isAdmin}
            onToggleLike={() => handleToggleShortLike(short)}
            onOpenComments={() => openFeedShortComments(short)}
            onShare={() => handleShareShort(short)}
            onDelete={() => handleDeleteShort(short)}
            onViewShort={handleViewShort}
            onOpenProfile={openProfile}
            onOpenShortsTab={() => navigateTab('shorts')}
            sponsoredAd={shortAd}
            onAdEvent={handleShortAdEvent}
          />,
        );
      }

      if ((idx + 1) % 4 === 0) {
        if (adCursor < approvedAds.length) {
          const ad = approvedAds[adCursor++];
          feedNodes.push(
            <SponsoredAdCard
              key={`feed-ad-${ad.id}`}
              ad={ad}
              onAdClick={handleClickAd}
              onOpenProfile={openProfile}
              onAdImpression={handleAdImpression}
            />,
          );
        } else if (
          sessionNetworkAdsShown < maxSessionAds &&
          resolveEligibleNetworks(adsControlConfig, 'feedBanner').length > 0
        ) {
          sessionNetworkAdsShown += 1;
          feedNodes.push(
            <NetworkAdSlot
              key={`feed-net-ad-${idx}`}
              config={adsControlConfig}
              placement="feedBanner"
              targetType="platform"
              contentId={`feed_break_${idx}`}
              onTrackEvent={handleTrackNetworkAdEvent}
            />,
          );
        }
      }

      if (!isAdmin && yandexAdsSettings.enabled.native) {
        const nativeEvery = Math.max(1, yandexAdsSettings.nativeIntervalPosts || 5);
        if ((idx + 1) % nativeEvery === 0) {
          feedNodes.push(
            <YandexNativeAdCard
              key={`yandex-native-${idx}`}
              slotIndex={idx}
              isAdmin={isAdmin}
            />,
          );
        }
      }

      if (!isAdmin && yandexAdsSettings.enabled.feed) {
        const feedEvery = Math.max(1, yandexAdsSettings.feedIntervalPosts || 6);
        if ((idx + 1) % feedEvery === 0) {
          feedNodes.push(
            <YandexFeedAd
              key={`yandex-feed-${idx}`}
              variant="feed"
              slotId={`post_${idx}`}
              isAdmin={isAdmin}
            />,
          );
        }
      }
    });

    while (shortCursor < shorts.length) {
      const short = shorts[shortCursor++];
      const shortAd = approvedAds.length > 0 ? approvedAds[shortCursor % approvedAds.length] : null;
      feedNodes.push(
        <FeedShortCard
          key={`feed-short-${short.id}`}
          short={short}
          authorProfile={usersMap[short.authorId]}
          liked={Boolean(likedShortIds[short.id])}
          canDelete={short.authorId === currentUser.uid || isAdmin}
          onToggleLike={() => handleToggleShortLike(short)}
          onOpenComments={() => openFeedShortComments(short)}
          onShare={() => handleShareShort(short)}
          onDelete={() => handleDeleteShort(short)}
          onViewShort={handleViewShort}
          onOpenProfile={openProfile}
          onOpenShortsTab={() => navigateTab('shorts')}
          sponsoredAd={shortAd}
          onAdEvent={handleShortAdEvent}
        />,
      );
    }

    while (adCursor < approvedAds.length) {
      const ad = approvedAds[adCursor++];
      feedNodes.push(
        <SponsoredAdCard
          key={`feed-ad-${ad.id}`}
          ad={ad}
          onAdClick={handleClickAd}
          onOpenProfile={openProfile}
          onAdImpression={handleAdImpression}
        />,
      );
    }

    return (
      <div className="space-y-4">
        <StoriesStrip currentUser={currentUser} usersMap={usersMap} />

        {!isAdmin && (
          <YandexBannerAd placement="top" id="ad-banner-top" isAdmin={isAdmin} />
        )}

        {announcements.map((ann) => (
          <section
            key={ann.id}
            className="bg-gradient-to-r from-[#1877f2] to-[#2563eb] text-white rounded-[14px] p-4 sm:p-5 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-100">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>{t('announcementBadge')} · {ann.authorName}</span>
            </div>
            <h2 className="font-display text-lg font-bold leading-snug">{ann.title}</h2>
            <p className="text-sm text-blue-50 leading-relaxed">{ann.body}</p>
          </section>
        ))}

        <ComposeView
          currentUser={currentUser}
          mentionCandidates={users}
          onCreatePost={(payload) => handleCreatePost(payload)}
          onCreateShort={handleCreateShort}
          compact
        />

        {feedNodes.length > 0 ? (
          feedNodes
        ) : (
          <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center space-y-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('emptyFeedTitle')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('emptyFeedDesc')}
            </p>
          </div>
        )}
      </div>
    );
  };

  const isRouteActive = (tab: NavTab): boolean => {
    const pathname = location.pathname;
    if (tab === 'home') return pathname === '/';
    if (tab === 'pages') return pathname === '/pages' || pathname.startsWith('/pages/');
    if (tab === 'groups') return pathname === '/groups' || pathname.startsWith('/groups/');
    return pathname === TAB_TO_PATH[tab];
  };

  const isChatRouteActive =
    location.pathname === '/chat' || location.pathname.startsWith('/chat/');
  const isAdminRouteActive = location.pathname === '/admin';
  const isSettingsRouteActive = location.pathname === '/settings';
  const isHelpRouteActive = location.pathname === '/help' || location.pathname === '/support';
  const isSavedRouteActive = location.pathname === '/saved';
  const isMenuRoute = location.pathname === '/menu';
  const acceptedFriendIds = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => f.users.find((uid) => uid !== currentUser.uid) || '')
    .filter(Boolean);
  const activeFriendsList = users.filter(
    (u) => u.uid !== currentUser.uid && !u.isBlocked && !blockedIds.has(u.uid),
  );
  const sidebarAd = approvedAds[0] || null;
  const savedPostsList = posts.filter((p) => savedPostIdSet.has(p.id));

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/search');
  };

  const bottomItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'friends', label: t('navFriends'), icon: Users, badge: pendingRequestCount },
    { id: 'compose', label: t('navCompose'), icon: PlusSquare },
    { id: 'notifications', label: t('navNotifications'), icon: Bell, badge: unreadNotifCount },
    { id: 'menu', label: t('navMenu'), icon: Menu },
  ];

  // Center topbar tabs matching 11.png & 22.png (dynamically controlled by Admin Feature Manager)
  const topCenterTabs: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: 'home',
      label: featureFlags.getLabel('nav_home', isBn ? 'Home' : t('navHome'), isBn),
      icon: Home,
    },
    ...(featureFlags.isVisible('nav_reels')
      ? [
          {
            id: 'shorts' as NavTab,
            label: featureFlags.getLabel('nav_reels', isBn ? 'Shorts' : t('navShorts'), isBn),
            icon: Film,
          },
        ]
      : []),
    ...(featureFlags.isVisible('nav_friends')
      ? [
          {
            id: 'friends' as NavTab,
            label: featureFlags.getLabel('nav_friends', isBn ? 'Friends' : t('navFriends'), isBn),
            icon: UserPlus,
            badge: pendingRequestCount,
          },
        ]
      : []),
    ...(featureFlags.isVisible('nav_marketplace')
      ? [
          {
            id: 'marketplace' as NavTab,
            label: featureFlags.getLabel(
              'nav_marketplace',
              isBn ? 'Marketplace' : t('navMarketplace'),
              isBn,
            ),
            icon: Store,
          },
        ]
      : []),
    ...(featureFlags.isVisible('nav_menu')
      ? [
          {
            id: 'menu' as NavTab,
            label: featureFlags.getLabel('nav_menu', isBn ? 'Menu' : t('navMenu'), isBn),
            icon: LayoutGrid,
          },
        ]
      : []),
  ];

  // Left sidebar nav matching 11.png color-coded icons
  const leftNavItems: {
    id: string;
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    iconClass: string;
    isActive: boolean;
    badge?: number;
  }[] = [
    {
      id: 'home',
      label: isBn ? 'Home' : t('navHome'),
      to: '/',
      icon: Home,
      iconClass: 'text-blue-600 dark:text-[#3b82f6]',
      isActive: isRouteActive('home'),
    },
    {
      id: 'shorts',
      label: isBn ? 'Shorts' : t('navShorts'),
      to: '/shorts',
      icon: Film,
      iconClass: 'text-rose-500 dark:text-rose-400',
      isActive: isRouteActive('shorts'),
    },
    {
      id: 'friends',
      label: isBn ? 'Friends' : t('navFriends'),
      to: '/friends',
      icon: UserPlus,
      iconClass: 'text-sky-500 dark:text-sky-400',
      isActive: isRouteActive('friends'),
      badge: pendingRequestCount,
    },
    {
      id: 'messages',
      label: isBn ? 'Messages' : t('navMessages'),
      to: '/chat',
      icon: MessageCircle,
      iconClass: 'text-indigo-500 dark:text-indigo-400',
      isActive: isChatRouteActive,
    },
    {
      id: 'pages',
      label: isBn ? 'Pages' : t('navPages'),
      to: '/pages',
      icon: Flag,
      iconClass: 'text-amber-500 dark:text-amber-400',
      isActive: isRouteActive('pages'),
    },
    {
      id: 'groups',
      label: isBn ? 'Groups' : t('navGroups'),
      to: '/groups',
      icon: Users,
      iconClass: 'text-teal-500 dark:text-teal-400',
      isActive: isRouteActive('groups'),
    },
    {
      id: 'marketplace',
      label: isBn ? 'মার্কেটপ্লেস' : t('navMarketplace'),
      to: '/marketplace',
      icon: ShoppingBag,
      iconClass: 'text-emerald-500 dark:text-emerald-400',
      isActive: isRouteActive('marketplace'),
    },
    {
      id: 'watch',
      label: isBn ? 'ওয়াচ / ভিডিও' : 'Watch / Video',
      to: '/watch',
      icon: Tv,
      iconClass: 'text-blue-500 dark:text-blue-400',
      isActive: location.pathname === '/watch',
    },
    {
      id: 'events',
      label: isBn ? 'ইভেন্টস' : 'Events',
      to: '/events',
      icon: Calendar,
      iconClass: 'text-pink-500 dark:text-pink-400',
      isActive: location.pathname === '/events',
    },
    {
      id: 'gaming',
      label: isBn ? 'গেমিং' : 'Gaming',
      to: '/gaming',
      icon: Gamepad2,
      iconClass: 'text-emerald-500 dark:text-emerald-400',
      isActive: location.pathname === '/gaming',
    },
    {
      id: 'fundraisers',
      label: isBn ? 'ফান্ডরেইজার' : 'Fundraisers',
      to: '/fundraisers',
      icon: HeartHandshake,
      iconClass: 'text-rose-500 dark:text-rose-400',
      isActive: location.pathname === '/fundraisers',
    },
    {
      id: 'memories',
      label: isBn ? 'স্মৃতিসমূহ' : 'Memories',
      to: '/memories',
      icon: Clock,
      iconClass: 'text-sky-500 dark:text-sky-400',
      isActive: location.pathname === '/memories',
    },
    {
      id: 'feeds',
      label: isBn ? 'ফিডস' : 'Feeds',
      to: '/feeds',
      icon: Compass,
      iconClass: 'text-indigo-500 dark:text-indigo-400',
      isActive: location.pathname === '/feeds',
    },
    {
      id: 'ads',
      label: isBn ? 'Ads Manager' : t('navAds'),
      to: '/ads',
      icon: Megaphone,
      iconClass: 'text-orange-500 dark:text-orange-400',
      isActive: isRouteActive('ads'),
    },
    {
      id: 'creator-dashboard',
      label: isBn ? 'Creator Dashboard' : t('navCreatorDashboard'),
      to: '/creator-dashboard',
      icon: BarChart3,
      iconClass: 'text-blue-600 dark:text-[#3b82f6]',
      isActive: isRouteActive('creator-dashboard'),
    },
    {
      id: 'saved',
      label: isBn ? 'Saved' : 'Saved',
      to: '/saved',
      icon: Bookmark,
      iconClass: 'text-purple-500 dark:text-purple-400',
      isActive: isSavedRouteActive,
      badge: savedPostIds.length > 0 ? savedPostIds.length : undefined,
    },
    {
      id: 'settings',
      label: isBn ? 'Settings & Privacy' : t('navSettings'),
      to: '/settings',
      icon: Settings,
      iconClass: 'text-slate-500 dark:text-slate-300',
      isActive: isSettingsRouteActive,
    },
    {
      id: 'help',
      label: isBn ? 'Help & Support' : t('navHelp'),
      to: '/help',
      icon: HelpCircle,
      iconClass: 'text-cyan-500 dark:text-cyan-400',
      isActive: isHelpRouteActive,
    },
  ];

  if (isAdmin) {
    leftNavItems.push({
      id: 'admin',
      label: isBn ? 'Admin Panel' : t('navAdmin'),
      to: '/admin',
      icon: Shield,
      iconClass: 'text-rose-500 dark:text-rose-400',
      isActive: isAdminRouteActive,
    });
  }

  const mobileQuickTabs: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'creator-dashboard', label: isBn ? 'ড্যাশবোর্ড' : 'Dashboard', icon: BarChart3 },
    { id: 'shorts', label: t('navShorts'), icon: Film },
    { id: 'marketplace', label: t('navMarketplace'), icon: ShoppingBag },
    { id: 'pages', label: t('navPages'), icon: FileText },
    { id: 'groups', label: t('navGroups'), icon: Users },
    { id: 'ads', label: isBn ? 'অ্যাডস' : 'Ads', icon: Megaphone },
  ];

  const communitySharedProps = {
    currentUser,
    isAdmin,
    posts,
    usersMap,
    allUsers: users,
    myReactions,
    commentsByPost: mergedCommentsByPost,
    hideReactionCounts,
    sponsoredAds: approvedAds,
    onAdEvent: handlePostAdEvent,
    onOpenProfile: openProfile,
    onReact: handleReact,
    onEditPost: handleEditPost,
    onDeletePost: handleDeletePost,
    onLoadComments: handleLoadComments,
    onAddComment: handleAddComment,
    onEditComment: handleEditComment,
    onDeleteComment: handleDeleteComment,
    onReport: setReportTarget,
    onBlockUser: handleBlockUser,
    onShare: setShareTarget,
    onOpenLikesList: setLikesModalPost,
    onViewPost: handleViewPost,
    onOpenCommunity: openCommunityDetail,
  };

  // Maintenance Mode Gate (Admins can always bypass to manage the site)
  if (featureFlags.generalConfig.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#07111f] text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4">
        <BondhumelaLogo className="w-16 h-16" />
        <h1 className="text-2xl font-bold">{featureFlags.generalConfig.siteName || 'Bondhumela'}</h1>
        <p className="max-w-md text-sm text-slate-300">
          {featureFlags.generalConfig.maintenanceMessage ||
            'We are performing scheduled maintenance. Please check back shortly.'}
        </p>
      </div>
    );
  }

  const activeBanner = featureFlags.bannerConfig;
  const showBanner = activeBanner.enabled && Boolean(activeBanner.title || activeBanner.message) && !bannerDismissed;
  const bannerStyleClass =
    activeBanner.type === 'urgent'
      ? 'bg-rose-600 text-white'
      : activeBanner.type === 'warning'
        ? 'bg-amber-500 text-slate-950'
        : activeBanner.type === 'success'
          ? 'bg-emerald-600 text-white'
          : 'bg-blue-600 text-white';

  return (
    <div className="min-h-screen bg-[#f0f2f5] dark:bg-[#07111f] text-slate-900 dark:text-slate-100 pb-20 lg:pb-8 transition-colors duration-200">
      {showBanner && (
        <div className={`px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-center gap-2 ${bannerStyleClass}`}>
          {activeBanner.title && <span className="font-bold">{activeBanner.title}</span>}
          {activeBanner.message && <span>{activeBanner.message}</span>}
          {activeBanner.ctaLabel && activeBanner.ctaUrl && (
            <Link
              to={activeBanner.ctaUrl.startsWith('/') ? activeBanner.ctaUrl : '/'}
              className="underline font-bold ml-1"
            >
              {activeBanner.ctaLabel}
            </Link>
          )}
          {activeBanner.dismissible && (
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="ml-2 px-1.5 py-0.5 rounded bg-black/15 hover:bg-black/25 text-[11px]"
            >
              ×
            </button>
          )}
        </div>
      )}
      {/* Top Navigation Bar matching 11.png & 22.png */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0b1628]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1c2c42]">
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-4 flex items-center justify-between gap-3">
          {/* Left: Logo + Brand + Search */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <BondhumelaLogo className="w-9 h-9 ring-1 ring-slate-200/60 dark:ring-[#1c2c42]" />
              <span className="font-display text-lg sm:text-[19px] font-bold text-blue-600 dark:text-[#3b82f6] tracking-tight whitespace-nowrap hidden sm:inline">
                Bondhumela
              </span>
            </Link>

            <form
              onSubmit={handleHeaderSearchSubmit}
              className="hidden md:flex items-center relative w-52 xl:w-64"
            >
              <Search className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5" />
              <input
                type="search"
                value={headerSearchQuery}
                onChange={(e) => setHeaderSearchQuery(e.target.value)}
                onFocus={() => {
                  if (location.pathname !== '/search' && headerSearchQuery.trim()) {
                    navigate('/search');
                  }
                }}
                placeholder={isBn ? 'Bondhumela' : 'Search Bondhumela'}
                aria-label={t('searchLabel')}
                className="w-full h-9 rounded-full bg-slate-100 dark:bg-[#142338] border border-transparent focus:border-blue-500/50 pl-9 pr-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
              />
            </form>
          </div>

          {/* Center Tabs: Home, Shorts, Friends, Marketplace, Menu */}
          <nav
            aria-label={isBn ? 'প্রধান ট্যাব' : 'Primary tabs'}
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {topCenterTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = isRouteActive(tab.id);
              return (
                <Link
                  key={tab.id}
                  to={TAB_TO_PATH[tab.id]}
                  className={`relative h-10 px-4 xl:px-5 rounded-xl flex items-center gap-2 text-sm font-semibold transition-all whitespace-nowrap border ${
                    isActive
                      ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#3b82f6] border-blue-200 dark:border-[#224675]'
                      : 'border-transparent text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#142338]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{tab.label}</span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {formatNumber(tab.badge)}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Right Utility Circular Icons: Messages, Notifications, Theme, Avatar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/search"
              aria-label={t('searchLabel')}
              className="md:hidden w-9 h-9 rounded-full bg-slate-100 dark:bg-[#142338] text-slate-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1c2f4a] flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4" />
            </Link>

            <Link
              to="/chat"
              aria-label={t('navMessages')}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                isChatRouteActive
                  ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#3b82f6] ring-1 ring-blue-200 dark:ring-[#224675]'
                  : 'bg-slate-100 dark:bg-[#142338] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1c2f4a]'
              }`}
            >
              <MessageCircle className="w-[18px] h-[18px]" />
            </Link>

            <Link
              to="/notifications"
              aria-label={t('navNotifications')}
              className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                isRouteActive('notifications')
                  ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#3b82f6] ring-1 ring-blue-200 dark:ring-[#224675]'
                  : 'bg-slate-100 dark:bg-[#142338] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1c2f4a]'
              }`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums border border-white dark:border-[#0b1628]">
                  {formatNumber(unreadNotifCount)}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={handleToggleDarkModeQuick}
              aria-label={
                isDarkActive
                  ? isBn
                    ? 'লাইট মোড চালু করুন'
                    : 'Enable light mode'
                  : isBn
                    ? 'ডার্ক মোড চালু করুন'
                    : 'Enable dark mode'
              }
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#142338] hover:bg-slate-200 dark:hover:bg-[#1c2f4a] flex items-center justify-center transition-colors"
            >
              {isDarkActive ? (
                <Sun className="w-[18px] h-[18px] text-amber-400" />
              ) : (
                <Moon className="w-[18px] h-[18px] text-slate-700" />
              )}
            </button>

            <Link
              to={getProfilePath(currentUser, users)}
              aria-label={t('navProfile')}
              className="rounded-full shrink-0 ring-2 ring-transparent hover:ring-blue-500/40 transition-all"
            >
              <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="sm" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Responsive Layout: Centered 3-column Menu Grid on /menu (matching 22.png) OR 3-column Home Feed (matching 11.png) */}
      <div
        className={
          isMenuRoute
            ? 'max-w-[960px] mx-auto px-3 sm:px-4 pt-5'
            : 'max-w-[1440px] mx-auto px-3 sm:px-4 pt-4 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_300px] gap-5 items-start'
        }
      >
        {/* Desktop Left Sidebar (~240px) matching 11.png */}
        {!isMenuRoute && (
          <aside className="hidden lg:block sticky top-[72px] max-h-[calc(100vh-88px)] overflow-y-auto bm-scroll pr-1 space-y-2">
            <Link
              to={getProfilePath(currentUser, users)}
              className="w-full rounded-[14px] p-2.5 flex items-center gap-3 hover:bg-white dark:hover:bg-[#0e1a2b] transition-colors text-left"
            >
              <UserAvatar
                name={currentUser.displayName}
                photoUrl={currentUser.photoUrl}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1 min-w-0">
                  <span className="truncate">{currentUser.displayName}</span>
                  <UserBadges user={currentUser} size="xs" />
                </p>
              </div>
            </Link>

            <nav className="space-y-0.5">
              {leftNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                      item.isActive
                        ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#3b82f6] border border-blue-200/80 dark:border-[#1f3f6c]'
                        : 'border border-transparent text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#0e1a2b]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-5 h-5 shrink-0 ${item.iconClass}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span className="text-[11px] font-bold text-blue-600 dark:text-[#60a5fa] tabular-nums shrink-0">
                        {formatNumber(item.badge)}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </aside>
        )}

        {/* Main Center Feed Column */}
        <main className="min-w-0 space-y-4">
          {/* Mobile Horizontal Quick Feature Navigation Strip */}
          {!isMenuRoute && (
            <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {mobileQuickTabs.map((item) => {
                const Icon = item.icon;
                const isActive = isRouteActive(item.id);
                return (
                  <Link
                    key={item.id}
                    to={TAB_TO_PATH[item.id]}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors border ${
                      isActive
                        ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#3b82f6] border-blue-200 dark:border-[#224675]'
                        : 'bg-white dark:bg-[#0e1a2b] border-slate-200 dark:border-[#1c2c42] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          <Routes>
            <Route path="/" element={renderHomeFeed()} />

            <Route
              path="/profile/:username"
              element={
                <ProfileRoute
                  users={users}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  friendships={friendships}
                  blockedIds={blockedIds}
                  posts={posts}
                  shorts={shorts}
                  likedShortIds={likedShortIds}
                  usersMap={usersMap}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  creatorSettingsMap={creatorSettingsMap}
                  hideReactionCounts={hideReactionCounts}
                  sponsoredAd={approvedAds[0] || null}
                  onAdEvent={handlePostAdEvent}
                  onBack={handleBackNavigation}
                  onUpdateProfile={handleUpdateProfile}
                  onSendRequest={handleSendFriendRequest}
                  onAcceptRequest={handleAcceptFriendRequest}
                  onRemoveFriendship={handleRemoveFriendship}
                  onOpenChat={(uid) => openChat(uid)}
                  onOpenProfile={openProfile}
                  onBlockUser={handleBlockUser}
                  onReport={setReportTarget}
                  onReact={handleReact}
                  onEditPost={handleEditPost}
                  onDeletePost={handleDeletePost}
                  onLoadComments={handleLoadComments}
                  onAddComment={handleAddComment}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onShare={setShareTarget}
                  onOpenLikesList={setLikesModalPost}
                  onViewPost={handleViewPost}
                  onToggleShortLike={handleToggleShortLike}
                  onOpenShortComments={openFeedShortComments}
                  onShareShort={handleShareShort}
                  onDeleteShort={handleDeleteShort}
                  onOpenShortsTab={() => navigateTab('shorts')}
                  onOpenCommunity={openCommunityDetail}
                  onOpenCreatorDashboard={() => navigateTab('creator-dashboard')}
                  onOpenSettings={() => navigate('/settings')}
                  followingIds={followingIds}
                  onToggleFollow={handleToggleFollow}
                  onSaveProfileMeta={handleSaveProfileMeta}
                  onReportCopyright={setCopyrightTarget}
                  onUpdateCommentAudience={handleUpdatePostCommentAudience}
                  rewardCoinsBalance={yandexCoins}
                  rewardCoinsAmount={yandexAdsSettings.rewardedCoins}
                  yandexRewardEnabled={yandexAdsSettings.enabled.rewarded}
                  onWatchRewardedAd={() => setYandexRewardedOpen(true)}
                />
              }
            />

            <Route
              path="/post/:postId"
              element={
                <PostDetailsRoute
                  posts={posts}
                  myOwnPostsAndDrafts={myOwnPostsAndDrafts}
                  usersMap={usersMap}
                  blockedIds={blockedIds}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  creatorSettingsMap={creatorSettingsMap}
                  hideReactionCounts={hideReactionCounts}
                  sponsoredAd={approvedAds[0] || null}
                  onAdEvent={handlePostAdEvent}
                  onHydrateReaction={handleHydrateReaction}
                  onOpenProfile={openProfile}
                  onReact={handleReact}
                  onEditPost={handleEditPost}
                  onDeletePost={handleDeletePost}
                  onLoadComments={handleLoadComments}
                  onAddComment={handleAddComment}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onReport={setReportTarget}
                  onBlockUser={handleBlockUser}
                  onShare={setShareTarget}
                  onOpenLikesList={setLikesModalPost}
                  onViewPost={handleViewPost}
                  onOpenCommunity={openCommunityDetail}
                />
              }
            />

            <Route
              path="/friends"
              element={
                <FriendsView
                  currentUser={currentUser}
                  users={users}
                  friendships={friendships}
                  blockedIds={blockedIds}
                  onOpenProfile={openProfile}
                  onOpenChat={(uid) => openChat(uid)}
                  onSendRequest={handleSendFriendRequest}
                  onAcceptRequest={handleAcceptFriendRequest}
                  onRemoveFriendship={handleRemoveFriendship}
                  followingIds={followingIds}
                  onToggleFollow={handleToggleFollow}
                />
              }
            />

            <Route
              path="/shorts"
              element={
                <ShortsView
                  shorts={shorts}
                  loading={shortsLoading}
                  likedShortIds={likedShortIds}
                  commentsByShort={commentsByShort}
                  usersMap={usersMap}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  onCreateShort={handleCreateShort}
                  onToggleLike={handleToggleShortLike}
                  onLoadComments={handleLoadShortComments}
                  onAddComment={handleAddShortComment}
                  onDeleteShort={handleDeleteShort}
                  onShareShort={handleShareShort}
                  onViewShort={handleViewShort}
                  onOpenProfile={openProfile}
                  sponsoredAd={approvedAds[0] || null}
                  onAdEvent={handleShortAdEvent}
                  onReportCopyright={setCopyrightTarget}
                />
              }
            />

            <Route
              path="/marketplace"
              element={
                <MarketplaceView
                  items={marketplaceItems}
                  loading={marketplaceLoading}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  onCreateItem={handleCreateMarketplaceItem}
                  onUpdateItem={handleUpdateMarketplaceItem}
                  onToggleSold={handleToggleMarketplaceSold}
                  onDeleteItem={handleDeleteMarketplaceItem}
                  onMessageSeller={(sellerId) => openChat(sellerId)}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route
              path="/pages"
              element={
                <CommunityRoute
                  mode="page"
                  items={pages}
                  loading={pagesLoading}
                  {...communitySharedProps}
                  onSelect={(pageId) =>
                    navigate(pageId ? `/pages/${encodeURIComponent(pageId)}` : '/pages')
                  }
                  onCreate={(payload) => handleCreateCommunity('page', payload)}
                  onUpdate={(comm, payload) => handleUpdateCommunity('page', comm, payload)}
                  onUpdateRoles={(comm, roles) => handleUpdateCommunityRoles('page', comm, roles)}
                  onToggleJoin={(comm) => handleToggleJoinCommunity('page', comm)}
                  onDelete={(comm) => handleDeleteCommunity('page', comm)}
                  onCreatePost={(comm, payload) =>
                    handleCreatePost(payload, { id: comm.id, name: comm.name, type: 'page' })
                  }
                />
              }
            />

            <Route
              path="/pages/:pageId"
              element={
                <CommunityRoute
                  mode="page"
                  items={pages}
                  loading={pagesLoading}
                  {...communitySharedProps}
                  onSelect={(pageId) =>
                    navigate(pageId ? `/pages/${encodeURIComponent(pageId)}` : '/pages')
                  }
                  onCreate={(payload) => handleCreateCommunity('page', payload)}
                  onUpdate={(comm, payload) => handleUpdateCommunity('page', comm, payload)}
                  onUpdateRoles={(comm, roles) => handleUpdateCommunityRoles('page', comm, roles)}
                  onToggleJoin={(comm) => handleToggleJoinCommunity('page', comm)}
                  onDelete={(comm) => handleDeleteCommunity('page', comm)}
                  onCreatePost={(comm, payload) =>
                    handleCreatePost(payload, { id: comm.id, name: comm.name, type: 'page' })
                  }
                />
              }
            />

            <Route
              path="/groups"
              element={
                <CommunityRoute
                  mode="group"
                  items={groups}
                  loading={groupsLoading}
                  {...communitySharedProps}
                  onSelect={(groupId) =>
                    navigate(groupId ? `/groups/${encodeURIComponent(groupId)}` : '/groups')
                  }
                  onCreate={(payload) => handleCreateCommunity('group', payload)}
                  onUpdate={(comm, payload) => handleUpdateCommunity('group', comm, payload)}
                  onUpdateRoles={(comm, roles) => handleUpdateCommunityRoles('group', comm, roles)}
                  onToggleJoin={(comm) => handleToggleJoinCommunity('group', comm)}
                  onDelete={(comm) => handleDeleteCommunity('group', comm)}
                  onCreatePost={(comm, payload) =>
                    handleCreatePost(payload, { id: comm.id, name: comm.name, type: 'group' })
                  }
                />
              }
            />

            <Route
              path="/groups/:groupId"
              element={
                <CommunityRoute
                  mode="group"
                  items={groups}
                  loading={groupsLoading}
                  {...communitySharedProps}
                  onSelect={(groupId) =>
                    navigate(groupId ? `/groups/${encodeURIComponent(groupId)}` : '/groups')
                  }
                  onCreate={(payload) => handleCreateCommunity('group', payload)}
                  onUpdate={(comm, payload) => handleUpdateCommunity('group', comm, payload)}
                  onUpdateRoles={(comm, roles) => handleUpdateCommunityRoles('group', comm, roles)}
                  onToggleJoin={(comm) => handleToggleJoinCommunity('group', comm)}
                  onDelete={(comm) => handleDeleteCommunity('group', comm)}
                  onCreatePost={(comm, payload) =>
                    handleCreatePost(payload, { id: comm.id, name: comm.name, type: 'group' })
                  }
                />
              }
            />

            <Route
              path="/ads"
              element={
                <AdsManagerView
                  currentUser={currentUser}
                  myAds={ads.filter((a) => a.advertiserId === currentUser.uid)}
                  myFundRequests={adFundRequests.filter((f) => f.userId === currentUser.uid)}
                  myPosts={dbPosts.filter((p) => p.authorId === currentUser.uid)}
                  myPages={pages.filter((p) => p.creatorId === currentUser.uid)}
                  myGroups={groups.filter((g) => g.creatorId === currentUser.uid)}
                  myProducts={marketplaceItems.filter((m) => m.sellerId === currentUser.uid)}
                  adPackages={adPackages}
                  adPackagesLoading={adPackagesLoading}
                  paymentConfig={paymentConfig}
                  adRevenueConfig={adRevenueConfig}
                  loading={adsLoading}
                  onCreateAd={handleCreateAd}
                  onDeleteAd={handleDeleteAd}
                  onCreateFundRequest={handleCreateAdFundRequest}
                />
              }
            />

            <Route
              path="/compose"
              element={
                <div className="space-y-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {isBn ? 'নতুন পোস্ট ও শর্টস তৈরি করুন' : 'Create New Post & Shorts'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isBn
                        ? 'আপনার লেখা, পছন্দের ছবি, ভিডিও বা ওয়েব লিঙ্ক বন্ধুদের সাথে শেয়ার করুন'
                        : 'Share your thoughts, photos, videos, or web links with friends'}
                    </p>
                  </div>
                  <ComposeView
                    currentUser={currentUser}
                    mentionCandidates={users}
                    onCreatePost={(payload) => handleCreatePost(payload)}
                    onCreateShort={handleCreateShort}
                    onDone={() => navigateTab('home')}
                  />
                </div>
              }
            />

            <Route
              path="/notifications"
              element={
                <NotificationsView
                  notifications={notifications}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                  onClickNotification={handleClickNotification}
                />
              }
            />

            <Route
              path="/creator-dashboard"
              element={
                <CreatorDashboardView
                  currentUser={currentUser}
                  users={users}
                  myPosts={myOwnPostsAndDrafts.filter((p) => p.visibility === 'public')}
                  myDrafts={myOwnPostsAndDrafts.filter((p) => p.visibility === 'draft')}
                  myShorts={shorts.filter((s) => s.authorId === currentUser.uid)}
                  myPages={pages.filter((p) => p.creatorId === currentUser.uid)}
                  allPages={pages}
                  allGroups={groups}
                  friendships={friendships}
                  myAds={ads.filter((a) => a.advertiserId === currentUser.uid)}
                  adPackages={adPackages}
                  paymentConfig={paymentConfig}
                  creatorSettingsMap={creatorSettingsMap}
                  sentInvites={sentInvites}
                  receivedInvites={receivedInvites}
                  supportTickets={supportTickets.filter((t) => t.userId === currentUser.uid)}
                  monetizationConfig={monetizationConfig}
                  monetizationApps={monetizationApps.filter(
                    (m) => m.applicantId === currentUser.uid,
                  )}
                  withdrawalRequests={withdrawalRequests.filter(
                    (w) => w.userId === currentUser.uid,
                  )}
                  verificationRequests={verificationRequests.filter(
                    (v) => v.userId === currentUser.uid,
                  )}
                  revenueEntries={adminRevenueEntries.filter(
                    (r) => r.creatorId === currentUser.uid,
                  )}
                  onSaveCreatorSettings={handleSaveCreatorSettings}
                  onUpdatePageRoles={handleUpdatePageRoles}
                  onTransferPageOwnership={handleTransferPageOwnership}
                  copyrightStrikes={copyrightStrikes}
                  onAppealCopyrightStrike={handleAppealCopyrightStrike}
                  onSendInvite={handleSendInvite}
                  onRespondInvite={handleRespondInvite}
                  onUpdatePostMeta={handleUpdatePostMeta}
                  onDeletePost={handleDeletePost}
                  onDeleteShort={handleDeleteShort}
                  onSubmitSupportTicket={handleSubmitSupportTicket}
                  onSubmitMonetizationApp={handleSubmitMonetizationApp}
                  onSubmitWithdrawal={handleSubmitWithdrawal}
                  onSubmitVerification={handleSubmitVerification}
                  onOpenAdsManager={() => navigateTab('ads')}
                  onOpenCompose={() => navigateTab('compose')}
                  onOpenShorts={() => navigateTab('shorts')}
                  onOpenPages={() => navigateTab('pages')}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route
              path="/settings"
              element={
                <SettingsPrivacyView
                  currentUser={currentUser}
                  userPrivateInfo={userPrivateInfo}
                  blockedUsers={blockedUsers}
                  withdrawalRequests={withdrawalRequests.filter(
                    (w) => w.userId === currentUser.uid,
                  )}
                  postsCount={myOwnPostsAndDrafts.filter((p) => p.visibility === 'public').length}
                  friendsCount={
                    friendships.filter((f) => f.status === 'accepted').length
                  }
                  sessionMinutesToday={sessionMinutesToday}
                  onSaveSettings={handleSaveUserSettings}
                  onSavePrivateInfo={handleSavePrivateInfo}
                  onSaveProfileMeta={handleSaveProfileMeta}
                  onChangePassword={handleChangePassword}
                  onDownloadMyData={handleDownloadMyData}
                  onUnblockUser={handleUnblockUser}
                  onDeleteAccount={handleDeleteAccount}
                  onNavigateVerification={() => navigate('/creator-dashboard')}
                  onNavigateHelp={() => navigate('/help')}
                  onBack={handleBackNavigation}
                  myPages={pages.filter((p) => p.creatorId === currentUser.uid)}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route
              path="/help"
              element={
                <HelpSupportView
                  currentUser={currentUser}
                  supportTickets={supportTickets.filter((t) => t.userId === currentUser.uid)}
                  myReports={myReports}
                  onSubmitTicket={handleSubmitSupportTicket}
                  onBack={handleBackNavigation}
                />
              }
            />

            <Route
              path="/support"
              element={
                <HelpSupportView
                  currentUser={currentUser}
                  supportTickets={supportTickets.filter((t) => t.userId === currentUser.uid)}
                  myReports={myReports}
                  onSubmitTicket={handleSubmitSupportTicket}
                  onBack={handleBackNavigation}
                />
              }
            />

            <Route
              path="/saved"
              element={
                <SavedPostsView
                  savedPosts={savedPostsList}
                  savedPostIds={savedPostIdSet}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  usersMap={usersMap}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  hideReactionCounts={hideReactionCounts}
                  onBack={handleBackNavigation}
                  onToggleSave={handleToggleSavePost}
                  onOpenProfile={openProfile}
                  onReact={handleReact}
                  onEditPost={handleEditPost}
                  onDeletePost={handleDeletePost}
                  onLoadComments={handleLoadComments}
                  onAddComment={handleAddComment}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onReport={setReportTarget}
                  onBlockUser={handleBlockUser}
                  onShare={setShareTarget}
                  onOpenLikesList={setLikesModalPost}
                  onViewPost={handleViewPost}
                  onOpenCommunity={openCommunityDetail}
                />
              }
            />

            <Route
              path="/menu"
              element={
                <MenuView
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  blockedUsers={blockedUsers}
                  darkMode={isDarkActive}
                  onOpenProfile={() => openProfile(currentUser.uid)}
                  onOpenCreatorDashboard={() => navigateTab('creator-dashboard')}
                  onOpenFriends={() => navigateTab('friends')}
                  onOpenPages={() => navigateTab('pages')}
                  onOpenGroups={() => navigateTab('groups')}
                  onOpenMarketplace={() => navigateTab('marketplace')}
                  onOpenWatch={() => navigate('/watch')}
                  onOpenEvents={() => navigate('/events')}
                  onOpenGaming={() => navigate('/gaming')}
                  onOpenFundraisers={() => navigate('/fundraisers')}
                  onOpenMemories={() => navigate('/memories')}
                  onOpenFeeds={() => navigate('/feeds')}
                  onOpenAds={() => navigateTab('ads')}
                  onOpenShorts={() => navigateTab('shorts')}
                  onOpenChat={() => openChat()}
                  onOpenSaved={() => navigate('/saved')}
                  onOpenSearch={() => navigate('/search')}
                  onOpenSettings={() => navigate('/settings')}
                  onOpenHelp={() => navigate('/help')}
                  onOpenAdmin={() => navigate('/admin')}
                  onToggleDarkMode={handleToggleDarkModeQuick}
                  onChangeLanguage={handleChangeLanguageQuick}
                  onUnblockUser={handleUnblockUser}
                  onDeleteAccount={handleDeleteAccount}
                  onSignOut={async () => {
                    try {
                      await updateDoc(doc(db, 'users', currentUser.uid), {
                        isOnline: false,
                        lastSeen: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                      });
                    } catch {
                      // non-blocking
                    }
                    await signOut(auth);
                  }}
                />
              }
            />

            <Route
              path="/chat"
              element={
                <ChatRoute
                  currentUser={currentUser}
                  users={users}
                  blockedIds={blockedIds}
                  onSelectThread={(uid) => openChat(uid || undefined)}
                  onBack={() => navigate('/')}
                />
              }
            />

            <Route
              path="/chat/:otherUserId"
              element={
                <ChatRoute
                  currentUser={currentUser}
                  users={users}
                  blockedIds={blockedIds}
                  onSelectThread={(uid) => openChat(uid || undefined)}
                  onBack={() => navigate('/')}
                />
              }
            />

            <Route
              path="/search"
              element={
                <SearchView
                  initialQuery={headerSearchQuery}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  users={users}
                  posts={posts}
                  usersMap={usersMap}
                  blockedIds={blockedIds}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  hideReactionCounts={hideReactionCounts}
                  onBack={handleBackNavigation}
                  onOpenProfile={openProfile}
                  onOpenChat={(uid) => openChat(uid)}
                  onReact={handleReact}
                  onEditPost={handleEditPost}
                  onDeletePost={handleDeletePost}
                  onLoadComments={handleLoadComments}
                  onAddComment={handleAddComment}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onReport={setReportTarget}
                  onBlockUser={handleBlockUser}
                  onShare={setShareTarget}
                  onOpenLikesList={setLikesModalPost}
                  onViewPost={handleViewPost}
                  onOpenCommunity={openCommunityDetail}
                  followingIds={followingIds}
                  onToggleFollow={handleToggleFollow}
                />
              }
            />

            <Route
              path="/admin"
              element={
                isAdmin ? (
                  <AdminPanel
                    currentUser={currentUser}
                    users={users}
                    posts={posts}
                    shorts={shorts}
                    pages={pages}
                    groups={groups}
                    marketplaceItems={marketplaceItems}
                    ads={ads}
                    adPackages={adPackages}
                    adPackagesLoading={adPackagesLoading}
                    reports={reports}
                    announcements={announcements}
                    paymentConfig={paymentConfig}
                    monetizationConfig={monetizationConfig}
                    adRevenueConfig={adRevenueConfig}
                    adsControlConfig={adsControlConfig}
                    adNetworkEvents={adNetworkEvents}
                    monetizationApps={monetizationApps}
                    withdrawalRequests={withdrawalRequests}
                    verificationRequests={verificationRequests}
                    adminRevenueEntries={adminRevenueEntries}
                    onBack={() => navigate('/')}
                    onPublishAnnouncement={handlePublishAnnouncement}
                    onDeleteAnnouncement={handleDeleteAnnouncement}
                    onToggleBlockUser={handleAdminToggleBlockUser}
                    onToggleVerifyUser={handleAdminToggleVerifyUser}
                    onDeleteUser={handleAdminDeleteUser}
                    onCascadeDeleteUser={handleAdminCascadeDeleteUser}
                    onDeletePost={handleDeletePost}
                    onDeleteShort={handleDeleteShort}
                    onDeletePage={(page) => handleDeleteCommunity('page', page)}
                    onDeleteGroup={(group) => handleDeleteCommunity('group', group)}
                    onResolveReport={handleResolveReport}
                    onToggleApproveMarketplace={handleAdminToggleApproveMarketplace}
                    onToggleFeatureMarketplace={handleAdminToggleFeatureMarketplace}
                    onDeleteMarketplaceItem={handleDeleteMarketplaceItem}
                    onUpdateAdStatus={handleAdminUpdateAdStatus}
                    onDeleteAd={handleDeleteAd}
                    onSavePaymentConfig={handleAdminSavePaymentConfig}
                    onSaveAdPackage={handleAdminSaveAdPackage}
                    onToggleAdPackageActive={handleAdminToggleAdPackageActive}
                    onDeleteAdPackage={handleAdminDeleteAdPackage}
                    onSeedStarterPackages={handleAdminSeedStarterPackages}
                    onToggleAllowCustomBudget={handleAdminToggleAllowCustomBudget}
                    onSaveMonetizationConfig={handleSaveMonetizationConfig}
                    onSaveAdRevenueConfig={handleSaveAdRevenueConfig}
                    onSaveAdsControlConfig={handleSaveAdsControlConfig}
                    onRebackupPost={handleAdminRebackupPost}
                    onRebackupShort={handleAdminRebackupShort}
                    onReviewMonetizationApp={handleAdminReviewMonetizationApp}
                    onReviewWithdrawal={handleAdminReviewWithdrawal}
                    onReviewVerification={handleAdminReviewVerification}
                    supportTickets={supportTickets}
                    creatorSettingsMap={creatorSettingsMap}
                    onReplySupportTicket={handleAdminReplyTicket}
                    onUpdateCreatorStatus={handleAdminUpdateCreatorStatus}
                    adFundRequests={adFundRequests}
                    auditLogs={auditLogs}
                    onReviewAdFund={handleAdminReviewAdFund}
                    onEditUserAccount={handleAdminEditUserAccount}
                    onOpenProfile={(uid) => navigate(`/profile/${uid}`)}
                    events={events}
                    fundraisers={fundraisers}
                    onDeleteEvent={handleDeleteEvent}
                    onDeleteFundraiser={handleDeleteFundraiser}
                    siteFeatures={featureFlags.features}
                    featuresSeeded={featureFlags.isSeeded}
                    friendships={friendships}
                    copyrightStrikes={copyrightStrikes}
                    privacyDefaults={privacyDefaults}
                    onUpdatePageRoles={handleUpdatePageRoles}
                    onTransferPageOwnership={handleTransferPageOwnership}
                    onSavePrivacyDefaults={handleSavePrivacyDefaults}
                    onCopyrightAction={handleAdminCopyrightAction}
                  />
                ) : (
                  renderHomeFeed()
                )
              }
            />

            <Route
              path="/watch"
              element={
                <WatchVideoView
                  posts={posts}
                  shorts={shorts}
                  usersMap={usersMap}
                  savedPostIds={savedPostIds}
                  onToggleSavePost={handleToggleSavePost}
                  onViewPost={(postId) => navigate(`/post/${postId}`)}
                  onOpenShorts={() => navigateTab('shorts')}
                  onOpenProfile={openProfile}
                  onOpenCompose={() => navigate('/compose')}
                />
              }
            />

            <Route
              path="/events"
              element={
                <EventsView
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  events={events}
                  friends={activeFriendsList.filter((u) => acceptedFriendIds.includes(u.uid))}
                  onCreateEvent={handleCreateEvent}
                  onToggleRsvp={handleToggleEventRsvp}
                  onDeleteEvent={handleDeleteEvent}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route
              path="/gaming"
              element={
                <GamingHubView
                  users={users}
                  posts={posts}
                  groups={groups}
                  onOpenProfile={openProfile}
                  onOpenGroup={(groupId) => navigate(`/groups/${groupId}`)}
                  onViewPost={(postId) => navigate(`/post/${postId}`)}
                />
              }
            />

            <Route
              path="/fundraisers"
              element={
                <SocialGoodView
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  fundraisers={fundraisers}
                  onCreateFundraiser={handleCreateFundraiser}
                  onPledgeSupport={handlePledgeFundraiser}
                  onDeleteFundraiser={handleDeleteFundraiser}
                />
              }
            />

            <Route
              path="/memories"
              element={
                <MemoriesFeedsView
                  mode="memories"
                  currentUser={currentUser}
                  posts={posts}
                  friendIds={acceptedFriendIds}
                  usersMap={usersMap}
                  onViewPost={(postId) => navigate(`/post/${postId}`)}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route
              path="/feeds"
              element={
                <MemoriesFeedsView
                  mode="feeds"
                  currentUser={currentUser}
                  posts={posts}
                  friendIds={acceptedFriendIds}
                  usersMap={usersMap}
                  onViewPost={(postId) => navigate(`/post/${postId}`)}
                  onOpenProfile={openProfile}
                />
              }
            />

            <Route path="*" element={renderHomeFeed()} />
          </Routes>
        </main>

        {/* Desktop Right Sidebar (~300px): Sponsored Ad & Active Friends matching 11.png */}
        {!isMenuRoute && (
          <aside className="hidden lg:block sticky top-[72px] space-y-4">
            <SidebarSponsoredAdCard
              ad={sidebarAd}
              onAdClick={handleClickAd}
              onOpenAdsManager={() => navigateTab('ads')}
              onAdImpression={handleAdImpression}
            />

            {!sidebarAd && resolveEligibleNetworks(adsControlConfig, 'sidebarBanner').length > 0 && (
              <NetworkAdSlot
                config={adsControlConfig}
                placement="sidebarBanner"
                targetType="platform"
                contentId="sidebar_slot"
                onTrackEvent={handleTrackNetworkAdEvent}
              />
            )}

            {!isAdmin && (
              <YandexBannerAd placement="sidebar" isAdmin={isAdmin} />
            )}

            {!isAdmin && yandexAdsSettings.enabled.rewarded && (
              <button
                type="button"
                onClick={() => setYandexRewardedOpen(true)}
                className="w-full min-h-[42px] px-3.5 rounded-[14px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-sm transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>Watch ad to earn coins</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/20 tabular-nums">
                  +{yandexAdsSettings.rewardedCoins} ({formatNumber(yandexCoins)})
                </span>
              </button>
            )}

            {resolveEligibleNetworks(adsControlConfig, 'rewardedModal').length > 0 &&
              adsControlConfig.ratesAndRewards.rewardedViewCredit > 0 && (
                <button
                  type="button"
                  onClick={handleOpenRewardedAd}
                  className="w-full min-h-[42px] px-3.5 rounded-[14px] bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-sm transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>{t('rewardedWatchBtn')}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/20 tabular-nums">
                    +৳ {formatNumber(Number(adsControlConfig.ratesAndRewards.rewardedViewCredit.toFixed(2)))}
                  </span>
                </button>
              )}

            <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  {isBn
                    ? `সক্রিয় বন্ধুরা (${formatNumber(activeFriendsList.length)})`
                    : `Active Friends (${formatNumber(activeFriendsList.length)})`}
                </h3>
                <Link
                  to="/friends"
                  className="text-xs font-semibold text-blue-600 dark:text-[#3b82f6] hover:underline whitespace-nowrap"
                >
                  {isBn ? 'সব দেখুন' : 'See all'}
                </Link>
              </div>
              <div className="space-y-1">
                {activeFriendsList.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                    {isBn ? 'এখনো কোনো অন্য সদস্য সক্রিয় নেই।' : 'No other active members yet.'}
                  </p>
                ) : (
                  activeFriendsList.slice(0, 8).map((u) => (
                    <div
                      key={u.uid}
                      className="rounded-xl px-2 py-2 hover:bg-slate-50 dark:hover:bg-[#142338] flex items-center justify-between gap-2 transition-colors"
                    >
                      <Link
                        to={getProfilePath(u, users)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <UserAvatar
                          name={u.displayName}
                          photoUrl={u.photoUrl}
                          size="sm"
                          online={isUserActive(u)}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1 min-w-0">
                            <span className="truncate">{u.displayName}</span>
                            <UserBadges user={u} size="xs" />
                          </p>
                        </div>
                      </Link>
                      <Link
                        to={`/chat/${encodeURIComponent(u.uid)}`}
                        aria-label={
                          isBn
                            ? `${u.displayName}-কে বার্তা পাঠান`
                            : `Send message to ${u.displayName}`
                        }
                        className="w-8 h-8 rounded-full text-slate-400 hover:text-blue-600 dark:hover:text-[#3b82f6] hover:bg-blue-50 dark:hover:bg-[#122b4d] flex items-center justify-center shrink-0 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Fixed Bottom Navigation (mobile) */}
      <nav
        aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Main navigation'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0b1628]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#1c2c42] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14 max-w-xl mx-auto">
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.id);
            return (
              <Link
                key={item.id}
                to={TAB_TO_PATH[item.id]}
                className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-[#3b82f6]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {formatNumber(item.badge)}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Post Likes & Reactions Modal */}
      {likesModalPost && (
        <PostLikesModal
          postId={likesModalPost.id}
          usersMap={usersMapInstance}
          onClose={() => setLikesModalPost(null)}
          onOpenProfile={(uid) => {
            setLikesModalPost(null);
            openProfile(uid);
          }}
        />
      )}

      {/* Feed Short Comments Modal */}
      <ShortCommentsModal
        short={feedCommentShort}
        comments={feedCommentShort ? commentsByShort[feedCommentShort.id] || [] : []}
        loading={feedShortCommentLoading}
        currentUser={currentUser}
        onClose={() => setFeedCommentShort(null)}
        onAddComment={handleAddShortComment}
      />

      {/* Share Modal */}
      <ShareModal
        post={shareTarget}
        authorProfile={shareTarget ? usersMap[shareTarget.authorId] : undefined}
        currentUser={currentUser}
        onClose={() => setShareTarget(null)}
        onCopyLink={handleCopyPostLink}
        onShareToFeed={handleShareToFeed}
      />

      {/* Report Modal */}
      <ReportModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
      />

      {/* Copyright Infringement Modal */}
      <CopyrightModal
        target={copyrightTarget}
        onClose={() => setCopyrightTarget(null)}
        onSubmit={handleSubmitCopyrightClaim}
      />

      {/* Rewarded Video Ad Modal */}
      <RewardedAdModal
        open={rewardedModalOpen}
        config={adsControlConfig}
        onClose={() => setRewardedModalOpen(false)}
        onComplete={handleCompleteRewardedAd}
        onFallbackError={(net) =>
          handleTrackNetworkAdEvent({
            eventType: 'fallback_error',
            adFormat: 'rewarded',
            placement: 'rewardedModal',
            networkKey: net.key,
            networkName: net.name,
            targetType: 'platform',
            targetId: '',
            contentId: 'rewarded_modal',
          })
        }
      />

      {/* Mobile Sticky Bottom Banner (Yandex RTB, hidden for admins) */}
      {!isAdmin && (
        <YandexBannerAd placement="mobile-sticky" isAdmin={isAdmin} />
      )}

      {/* Yandex App Open Ad (once per session, hidden for admins) */}
      {!isAdmin && <YandexAppOpenAd isAdmin={isAdmin} />}

      {/* Yandex Interstitial Ad (on section navigation, hidden for admins) */}
      {!isAdmin && (
        <YandexInterstitialAd routeKey={location.pathname} isAdmin={isAdmin} />
      )}

      {/* Yandex Rewarded Ad Modal (15s timer -> +coins, hidden for admins) */}
      {!isAdmin && (
        <YandexRewardedAdModal
          open={yandexRewardedOpen}
          isAdmin={isAdmin}
          onClose={() => setYandexRewardedOpen(false)}
          onComplete={(coinsEarned) => {
            const nextTotal = addYandexCoins(currentUser?.uid, coinsEarned);
            setYandexCoins(nextTotal);
            showToast(
              `+${coinsEarned} coins earned! Total balance: ${nextTotal} coins.`,
            );
          }}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-18 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-slate-800 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <BrowserRouter>
          <BondhumelaApp />
        </BrowserRouter>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
