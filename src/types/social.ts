export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad';

export type LinkType = 'youtube' | 'video' | 'web' | '';

export type LanguageCode = 'bn' | 'en' | 'hi' | 'ur' | 'ar' | 'es' | 'fr';

export type DarkModePreference = 'system' | 'light' | 'dark';

export type AudienceVisibility = 'public' | 'friends' | 'only_me';

export type UserRole = 'user' | 'moderator' | 'admin';

export type AccountStatus = 'active' | 'suspended' | 'banned';

export type NavTab =
  | 'home'
  | 'friends'
  | 'shorts'
  | 'marketplace'
  | 'pages'
  | 'groups'
  | 'ads'
  | 'creator-dashboard'
  | 'compose'
  | 'notifications'
  | 'menu';

export type SubView =
  | { type: 'tab' }
  | { type: 'profile'; userId: string }
  | { type: 'chat-list' }
  | { type: 'chat-room'; otherUserId: string }
  | { type: 'search'; initialQuery?: string }
  | { type: 'page-detail'; pageId: string }
  | { type: 'group-detail'; groupId: string }
  | { type: 'admin' }
  | { type: 'blocked-users' }
  | { type: 'settings' }
  | { type: 'help' };

export const LIMITS = {
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 80,
  NAME_LOWER_MAX: 100,
  BIO_MAX: 300,
  CITY_MAX: 60,
  WORK_MAX: 120,
  EDUCATION_MAX: 120,
  RELATIONSHIP_MAX: 60,
  PHOTO_MAX: 220000,
  POST_TEXT_MAX: 2000,
  COMMENT_TEXT_MAX: 800,
  MESSAGE_TEXT_MAX: 1000,
  REPORT_REASON_MAX: 300,
  ANNOUNCEMENT_TITLE_MAX: 140,
  ANNOUNCEMENT_BODY_MAX: 1000,
  LINK_URL_MAX: 600,
  COMMUNITY_NAME_MAX: 80,
  COMMUNITY_CATEGORY_MAX: 50,
  COMMUNITY_DESC_MAX: 400,
  SHORT_TITLE_MAX: 180,
  SHORT_VIDEO_URL_MAX: 800,
  PRODUCT_TITLE_MAX: 120,
  PRODUCT_DESC_MAX: 1000,
  PRODUCT_LOCATION_MAX: 80,
  PRODUCT_PHONE_MAX: 40,
  AD_TITLE_MAX: 120,
  AD_DESC_MAX: 600,
  AD_CTA_MAX: 40,
  AD_NOTE_MAX: 300,
  AD_PACKAGE_NAME_MAX: 80,
  AD_PACKAGE_REACH_MAX: 80,
  AD_FEATURE_MAX: 120,
  TRX_ID_MAX: 80,
  PAYMENT_NUMBER_MAX: 120,
  BRAND_PARTNER_MAX: 80,
  TICKET_SUBJECT_MAX: 140,
  TICKET_MESSAGE_MAX: 1500,
  TICKET_REPLY_MAX: 1000,
  MOD_WORD_MAX: 60,
} as const;

export interface UserSettings {
  security?: {
    twoFactorEnabled?: boolean;
    savedLogin?: boolean;
    loginAlerts?: boolean;
    offSiteActivity?: boolean;
    adTopicsPreference?: 'personalized' | 'general';
    supervisionEnabled?: boolean;
    supervisionDailyLimitMins?: number;
  };
  preferences?: {
    language?: LanguageCode;
    darkMode?: DarkModePreference;
    hideReactionCounts?: boolean;
    pushNotifications?: boolean;
    emailNotifications?: boolean;
    smsNotifications?: boolean;
    commentNotifications?: boolean;
    tagNotifications?: boolean;
    videoQuality?: 'auto' | 'hd' | 'data_saver';
    autoplayVideos?: boolean;
    videoSoundDefault?: boolean;
    uploadHdMedia?: boolean;
    dailyTimeLimitMins?: number;
    quietModeEnabled?: boolean;
    openLinksExternally?: boolean;
    autoCaptions?: boolean;
    reducedMotion?: boolean;
    showShortcutsBar?: boolean;
  };
  audience?: {
    defaultPostAudience?: AudienceVisibility;
    defaultReelAudience?: AudienceVisibility;
    whoCanFriendRequest?: 'everyone' | 'friends_of_friends';
    friendsListVisibility?: AudienceVisibility;
    emailLookup?: 'everyone' | 'friends' | 'only_me';
    phoneLookup?: 'everyone' | 'friends' | 'only_me';
    searchEngineIndexing?: boolean;
    storyPrivacy?: AudienceVisibility;
    storyArchive?: boolean;
    storyReshare?: boolean;
    tagReviewEnabled?: boolean;
    showActiveStatus?: boolean;
    followersVisibility?: AudienceVisibility;
    followingVisibility?: AudienceVisibility;
    friendsVisibility?: AudienceVisibility;
  };
  publicContent?: {
    whoCanFollow?: 'public' | 'friends';
    publicPostComments?: 'public' | 'friends' | 'mentioned';
    publicPostNotifications?: 'public' | 'friends';
    publicProfileInfo?: 'public' | 'friends' | 'only_me';
  };
  accountsCenter?: {
    crossAccountLogin?: boolean;
    connectedExperiences?: boolean;
    passkeyEnabled?: boolean;
    memorializationContact?: string;
    linkedPaymentMethods?: string[];
    activeSessions?: {
      id: string;
      device: string;
      location: string;
      lastActiveMs: number;
      current?: boolean;
    }[];
    recentAdvertisers?: string[];
    securityCheckupDoneAtMs?: number;
    deactivationRequested?: boolean;
  };
}

export const DEFAULT_USER_SETTINGS: Required<UserSettings> = {
  security: {
    twoFactorEnabled: false,
    savedLogin: true,
    loginAlerts: true,
    offSiteActivity: true,
    adTopicsPreference: 'personalized',
    supervisionEnabled: false,
    supervisionDailyLimitMins: 120,
  },
  preferences: {
    language: 'en',
    darkMode: 'light',
    hideReactionCounts: false,
    pushNotifications: true,
    emailNotifications: true,
    smsNotifications: false,
    commentNotifications: true,
    tagNotifications: true,
    videoQuality: 'auto',
    autoplayVideos: true,
    videoSoundDefault: false,
    uploadHdMedia: true,
    dailyTimeLimitMins: 0,
    quietModeEnabled: false,
    openLinksExternally: false,
    autoCaptions: true,
    reducedMotion: false,
    showShortcutsBar: true,
  },
  audience: {
    defaultPostAudience: 'public',
    defaultReelAudience: 'public',
    whoCanFriendRequest: 'everyone',
    friendsListVisibility: 'public',
    emailLookup: 'friends',
    phoneLookup: 'friends',
    searchEngineIndexing: true,
    storyPrivacy: 'friends',
    storyArchive: true,
    storyReshare: true,
    tagReviewEnabled: false,
    showActiveStatus: true,
    followersVisibility: 'public',
    followingVisibility: 'public',
    friendsVisibility: 'public',
  },
  publicContent: {
    whoCanFollow: 'public',
    publicPostComments: 'public',
    publicPostNotifications: 'public',
    publicProfileInfo: 'public',
  },
  accountsCenter: {
    crossAccountLogin: true,
    connectedExperiences: true,
    passkeyEnabled: false,
    memorializationContact: '',
    linkedPaymentMethods: [],
    activeSessions: [],
    recentAdvertisers: [],
    securityCheckupDoneAtMs: 0,
    deactivationRequested: false,
  },
};

export interface UserProfile {
  uid: string;
  displayName: string;
  nameLower?: string;
  bio: string;
  city: string;
  photoUrl: string;
  coverUrl: string;
  isBlocked: boolean;
  isBanned?: boolean;
  status?: AccountStatus;
  suspendReason?: string;
  role?: UserRole;
  isSample: boolean;
  isVerified?: boolean;
  badgeType?: VerifiedBadgeType;
  verificationStatus?: VerificationStatusType;
  isModerator?: boolean;
  isPopular?: boolean;
  isOnline?: boolean;
  lastSeenMs?: number;
  followersCount?: number;
  followingCount?: number;
  copyrightStrikesCount?: number;
  monetizationStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  walletBalance?: number;
  adWalletBalance?: number;
  emailNote?: string;
  isProfileLocked?: boolean;
  isPictureGuardOn?: boolean;
  work?: string;
  education?: string;
  relationshipStatus?: string;
  settings?: UserSettings;
  photoTelegramFileId?: string;
  coverTelegramFileId?: string;
  telegramMessageId?: number;
  telegramMessageUrl?: string;
  telegramBackupStatus?: 'synced' | 'backup_pending' | 'failed' | 'none';
  telegramBackupError?: string;
  telegramLastBackupAtMs?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FollowRelation {
  id: string;
  followerId: string;
  followingId: string;
  createdAtMs: number;
}

export interface AdFundRequest {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  amount: number;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AuditTargetType =
  | 'user'
  | 'monetization'
  | 'verification'
  | 'ad_fund'
  | 'wallet'
  | 'earnings'
  | 'config'
  | 'ad';

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  targetName: string;
  details: string;
  source?: string;
  createdAtMs: number;
}

export interface WalletAdjustment {
  id: string;
  userId: string;
  userName: string;
  adminId: string;
  adminName: string;
  type: 'credit' | 'debit';
  amount: number;
  previousBalance: number;
  newBalance: number;
  reason: string;
  createdAtMs: number;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  contactEmail?: string;
  phone?: string;
  birthday?: string;
  country?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserBlock {
  blockerId: string;
  blockedUserId: string;
  blockedName: string;
  createdAtMs: number;
}

export interface SharedPostRef {
  originalPostId: string;
  originalAuthor: string;
  originalContent: string;
  originalPhotoUrl?: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  photoUrl: string;
  visibility: 'public' | 'draft';
  likeCount: number;
  loveCount: number;
  hahaCount: number;
  wowCount: number;
  sadCount: number;
  commentCount: number;
  shareCount?: number;
  viewCount?: number;
  mentions?: string[];
  sharedPost?: SharedPostRef | null;
  communityId?: string;
  communityName?: string;
  communityType?: 'page' | 'group' | '';
  linkUrl?: string;
  linkType?: LinkType;
  isBranded?: boolean;
  brandPartnerName?: string;
  commentAudience?: 'public' | 'friends' | 'mentioned';
  checkIn?: string;
  telegramFileId?: string;
  telegramFileUniqueId?: string;
  telegramMessageId?: number;
  telegramMessageUrl?: string;
  telegramFileSize?: number;
  telegramBackupStatus?: 'synced' | 'backup_pending' | 'failed' | 'none';
  telegramBackupError?: string;
  telegramLastBackupAtMs?: number;
  telegramMediaType?: 'image' | 'video' | 'short' | 'document' | 'text';
  isSample: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PostReactionEntry {
  postId: string;
  userId: string;
  type: ReactionType;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Community {
  id: string;
  name: string;
  type: 'page' | 'group';
  category: string;
  description: string;
  coverUrl: string;
  profileUrl: string;
  creatorId: string;
  creatorName: string;
  members: string[];
  memberCount: number;
  admins?: string[];
  editors?: string[];
  moderators?: string[];
  isVerified?: boolean;
  monetizationStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  walletBalance?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ShortVideo {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  title: string;
  videoUrl: string;
  sourceType: 'upload' | 'youtube' | 'direct';
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount?: number;
  mentions?: string[];
  telegramFileId?: string;
  telegramFileUniqueId?: string;
  telegramMessageId?: number;
  telegramMessageUrl?: string;
  telegramFileSize?: number;
  telegramBackupStatus?: 'synced' | 'backup_pending' | 'failed' | 'none';
  telegramBackupError?: string;
  telegramLastBackupAtMs?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ShortComment {
  id: string;
  shortId: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  createdAtMs: number;
}

export type MarketplaceCategory =
  | 'ইলেকট্রনিক্স'
  | 'মোবাইল'
  | 'ফ্যাশন'
  | 'হোম অ্যান্ড লিভিং'
  | 'গাড়ি ও বাইক'
  | 'প্রপার্টি'
  | 'বই'
  | 'সার্ভিস'
  | 'অন্যান্য';

export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  'ইলেকট্রনিক্স',
  'মোবাইল',
  'ফ্যাশন',
  'হোম অ্যান্ড লিভিং',
  'গাড়ি ও বাইক',
  'প্রপার্টি',
  'বই',
  'সার্ভিস',
  'অন্যান্য',
];

export interface MarketplaceItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhoto: string;
  title: string;
  price: number;
  category: MarketplaceCategory;
  condition: 'new' | 'used';
  location: string;
  description: string;
  contactPhone: string;
  images: string[];
  status: 'active' | 'sold';
  isApproved: boolean;
  isFeatured: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PaymentMethod =
  | 'bkash'
  | 'nagad'
  | 'rocket'
  | 'upay'
  | 'card'
  | 'bank'
  | 'sslcommerz'
  | 'card_bank'
  | 'ad_wallet';

export interface PaymentConfig {
  bkashNumber: string;
  bkashType: string;
  nagadNumber: string;
  nagadType: string;
  rocketNumber: string;
  rocketType: string;
  upayNumber: string;
  upayType: string;
  bankDetails: string;
  instructions: string;
  allowCustomAdBudget?: boolean;
  packagesInitialized?: boolean;
  updatedAtMs: number;
}

export interface AdPackage {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  estimatedReach: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export const STARTER_AD_PACKAGES: Omit<AdPackage, 'createdAtMs' | 'updatedAtMs'>[] = [
  {
    id: 'starter_boost',
    name: 'Starter Boost',
    price: 100,
    durationDays: 1,
    estimatedReach: '2,000+ Reach',
    features: ['Sponsored card in main feed', 'Standard display'],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'popular_promotion',
    name: 'Popular Promotion',
    price: 250,
    durationDays: 3,
    estimatedReach: '5,000+ Reach',
    features: ['Sponsored card in main feed', 'Highlighted badge', 'Priority placement'],
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'mega_campaign',
    name: 'Mega Campaign',
    price: 500,
    durationDays: 7,
    estimatedReach: '15,000+ Reach',
    features: [
      'Sponsored card in main feed',
      'Highlighted badge',
      'Priority placement',
      'Maximum reach boost',
    ],
    isActive: true,
    sortOrder: 3,
  },
];

export interface AdCampaign {
  id: string;
  userId?: string;
  advertiserId: string;
  advertiserName: string;
  advertiserPhoto: string;
  title: string;
  targetType: 'post' | 'page' | 'group' | 'product' | 'custom';
  targetId: string;
  targetUrl: string;
  ctaLabel: string;
  description: string;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'none';
  packageId?: string;
  packageName?: string;
  budget: number;
  durationDays: number;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  status: 'pending' | 'approved' | 'active' | 'paused' | 'low_balance' | 'rejected';
  autoPublished?: boolean;
  source?: 'wallet_auto_publish' | 'manual_payment' | 'admin';
  adminNote: string;
  clicks: number;
  impressions?: number;
  budgetUsed?: number;
  lastRatePerView?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  parentCommentId: string;
  text: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Friendship {
  id: string;
  users: [string, string];
  requesterId: string;
  recipientId: string;
  requesterName: string;
  requesterPhoto: string;
  recipientName: string;
  recipientPhoto: string;
  status: 'pending' | 'accepted';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ChatThread {
  id: string;
  participants: [string, string];
  userAId: string;
  userAName: string;
  userAPhoto: string;
  userBId: string;
  userBName: string;
  userBPhoto: string;
  lastMessage: string;
  lastSenderId: string;
  lastMessageAtMs: number;
  updatedAtMs: number;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAtMs: number;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorPhoto: string;
  type:
    | 'friend_request'
    | 'friend_accept'
    | 'reaction'
    | 'comment'
    | 'reply'
    | 'announcement'
    | 'page_invite'
    | 'support_reply'
    | 'mention'
    | 'verification'
    | 'monetization'
    | 'withdrawal'
    | 'wallet_adjustment'
    | 'account_status'
    | 'follow'
    | 'ad_fund';
  title: string;
  postId: string;
  read: boolean;
  createdAtMs: number;
}

export type MonetizationProgramStatus =
  | 'in_progress'
  | 'eligible'
  | 'pending_review'
  | 'enabled';

export interface MonetizationSettings {
  stars: MonetizationProgramStatus;
  reelsAds: MonetizationProgramStatus;
  inStream: MonetizationProgramStatus;
  subscriptions: MonetizationProgramStatus;
  bonuses: MonetizationProgramStatus;
  adminOverrideNote?: string;
}

export interface ModerationRuleSettings {
  enabled: boolean;
  blockLinks: boolean;
  hideSpam: boolean;
  blockedWords: string[];
}

export interface LinkedAccounts {
  instagram: string;
  whatsapp: string;
  youtube: string;
  tiktok: string;
  website: string;
}

export interface FanEngagementTools {
  topFanBadgeEnabled: boolean;
  topFanIds: string[];
  welcomeMessage: string;
}

export type PolicyStatus = 'clean' | 'warning' | 'restricted';

export interface CreatorSettings {
  scopeId: string;
  scopeType: 'profile' | 'page';
  ownerId: string;
  monetization: MonetizationSettings;
  moderation: ModerationRuleSettings;
  linkedAccounts: LinkedAccounts;
  fanTools: FanEngagementTools;
  policyStatus: PolicyStatus;
  policyNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PageInvite {
  id: string;
  inviterId: string;
  inviterName: string;
  inviterPhoto: string;
  recipientId: string;
  recipientName: string;
  targetType: 'page' | 'group';
  targetId: string;
  targetName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
  updatedAtMs: number;
}

export type SupportTicketCategory =
  | 'monetization'
  | 'account'
  | 'page'
  | 'ads'
  | 'policy'
  | 'technical'
  | 'other';

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  screenshotUrl?: string;
  status: 'open' | 'in_review' | 'resolved';
  adminReply: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MonetizationConfig {
  requiredFollowers: number;
  requiredViews: number;
  requiredPosts: number;
  adRevenuePerEvent: number;
  ratePerViewPost?: number;
  ratePerViewVideo?: number;
  ratePerViewShort?: number;
  creatorSharePercent: number;
  minWithdrawalAmount: number;
  updatedAtMs: number;
}

export const DEFAULT_MONETIZATION_CONFIG: Omit<MonetizationConfig, 'updatedAtMs'> = {
  requiredFollowers: 10,
  requiredViews: 100,
  requiredPosts: 3,
  adRevenuePerEvent: 2,
  ratePerViewPost: 0.05,
  ratePerViewVideo: 0.15,
  ratePerViewShort: 0.1,
  creatorSharePercent: 50,
  minWithdrawalAmount: 100,
};

export interface AdRevenueConfig {
  advertiserRatePerView: number;
  creatorRatePerView: number;
  postViewRate: number;
  videoViewRate: number;
  shortViewRate: number;
  impressionCooldownSeconds: number;
  autoPublishFundedAds: boolean;
  updatedAtMs: number;
}

export const DEFAULT_AD_REVENUE_CONFIG: Omit<AdRevenueConfig, 'updatedAtMs'> = {
  advertiserRatePerView: 0.25,
  creatorRatePerView: 0.12,
  postViewRate: 0.05,
  videoViewRate: 0.15,
  shortViewRate: 0.1,
  impressionCooldownSeconds: 60,
  autoPublishFundedAds: true,
};

export type AdNetworkKey = 'networkA' | 'networkB' | 'networkC';
export type AdFormatType = 'banner' | 'video' | 'rewarded';
export type AdRenderType = 'iframe' | 'script' | 'video_url' | 'direct_url';
export type AdPlacementKey =
  | 'feedBanner'
  | 'sidebarBanner'
  | 'postVideo'
  | 'shortsVideo'
  | 'rewardedModal';

export interface AdFormatConfig {
  enabled: boolean;
  renderType: AdRenderType;
  codeOrUrl: string;
  clickUrl: string;
  title: string;
  ctaLabel: string;
  skipAfterSeconds: number;
  completionSeconds: number;
}

export interface AdNetworkSlot {
  key: AdNetworkKey;
  name: string;
  enabled: boolean;
  priority: number; // 1, 2, 3
  banner: AdFormatConfig;
  video: AdFormatConfig;
  rewarded: AdFormatConfig;
}

export interface AdPlacementRule {
  enabled: boolean;
  format: AdFormatType;
  fallbackChain: AdNetworkKey[];
  fallbackToNextOnError: boolean;
}

export interface MonetizedPostAdRules {
  bannerEnabledOnMonetizedPosts: boolean;
  videoEnabledOnMonetizedPosts: boolean;
  videoAdEveryNPosts: number;
  maxAdsPerFeedSession: number;
  maxBannerAdsPerUserPerHour: number;
  maxVideoAdsPerUserPerHour: number;
  requireMediaForVideoAd: boolean;
}

export interface AdRatesAndRewards {
  bannerViewRate: number;
  videoViewRate: number;
  rewardedViewCredit: number;
  dedupCooldownSeconds: number;
  rewardedCooldownSeconds: number;
  maxRewardedPerDay: number;
}

export interface AdsControlConfig {
  networks: Record<AdNetworkKey, AdNetworkSlot>;
  placements: Record<AdPlacementKey, AdPlacementRule>;
  monetizedPostRules: MonetizedPostAdRules;
  ratesAndRewards: AdRatesAndRewards;
  updatedAtMs: number;
}

export interface AdNetworkEvent {
  id: string;
  userId: string;
  eventType: 'impression' | 'click' | 'reward_completed' | 'fallback_error';
  adFormat: AdFormatType;
  placement: AdPlacementKey;
  networkKey: AdNetworkKey;
  networkName: string;
  targetType: 'profile' | 'page' | 'viewer' | 'platform';
  targetId: string;
  contentId: string;
  creditAmount: number;
  createdAtMs: number;
}

export const DEFAULT_ADS_CONTROL_CONFIG: Omit<AdsControlConfig, 'updatedAtMs'> = {
  networks: {
    networkA: {
      key: 'networkA',
      name: 'Adsterra',
      enabled: true,
      priority: 1,
      banner: {
        enabled: true,
        renderType: 'iframe',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Sponsored by Adsterra',
        ctaLabel: 'Learn More',
        skipAfterSeconds: 0,
        completionSeconds: 0,
      },
      video: {
        enabled: true,
        renderType: 'video_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Sponsored Video',
        ctaLabel: 'Visit',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
      rewarded: {
        enabled: true,
        renderType: 'video_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Watch & Earn Reward',
        ctaLabel: 'Claim Reward',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
    },
    networkB: {
      key: 'networkB',
      name: 'Start.io',
      enabled: true,
      priority: 2,
      banner: {
        enabled: true,
        renderType: 'script',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Sponsored by Start.io',
        ctaLabel: 'Open',
        skipAfterSeconds: 0,
        completionSeconds: 0,
      },
      video: {
        enabled: true,
        renderType: 'video_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Featured Video Ad',
        ctaLabel: 'Learn More',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
      rewarded: {
        enabled: true,
        renderType: 'video_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Rewarded Video Sponsor',
        ctaLabel: 'Collect Reward',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
    },
    networkC: {
      key: 'networkC',
      name: 'Custom Network',
      enabled: false,
      priority: 3,
      banner: {
        enabled: true,
        renderType: 'direct_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Partner Promotion',
        ctaLabel: 'View Offer',
        skipAfterSeconds: 0,
        completionSeconds: 0,
      },
      video: {
        enabled: false,
        renderType: 'video_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Partner Video',
        ctaLabel: 'Watch Now',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
      rewarded: {
        enabled: false,
        renderType: 'direct_url',
        codeOrUrl: '',
        clickUrl: '',
        title: 'Partner Reward',
        ctaLabel: 'Claim Bonus',
        skipAfterSeconds: 5,
        completionSeconds: 15,
      },
    },
  },
  placements: {
    feedBanner: {
      enabled: true,
      format: 'banner',
      fallbackChain: ['networkA', 'networkB', 'networkC'],
      fallbackToNextOnError: true,
    },
    sidebarBanner: {
      enabled: true,
      format: 'banner',
      fallbackChain: ['networkA', 'networkB', 'networkC'],
      fallbackToNextOnError: true,
    },
    postVideo: {
      enabled: true,
      format: 'video',
      fallbackChain: ['networkA', 'networkB', 'networkC'],
      fallbackToNextOnError: true,
    },
    shortsVideo: {
      enabled: true,
      format: 'video',
      fallbackChain: ['networkB', 'networkA', 'networkC'],
      fallbackToNextOnError: true,
    },
    rewardedModal: {
      enabled: true,
      format: 'rewarded',
      fallbackChain: ['networkA', 'networkB', 'networkC'],
      fallbackToNextOnError: true,
    },
  },
  monetizedPostRules: {
    bannerEnabledOnMonetizedPosts: true,
    videoEnabledOnMonetizedPosts: true,
    videoAdEveryNPosts: 3,
    maxAdsPerFeedSession: 12,
    maxBannerAdsPerUserPerHour: 20,
    maxVideoAdsPerUserPerHour: 10,
    requireMediaForVideoAd: false,
  },
  ratesAndRewards: {
    bannerViewRate: 0.08,
    videoViewRate: 0.2,
    rewardedViewCredit: 0.5,
    dedupCooldownSeconds: 60,
    rewardedCooldownSeconds: 120,
    maxRewardedPerDay: 5,
  },
};

export interface MonetizationApplication {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantPhoto: string;
  targetType: 'profile' | 'page';
  targetId: string;
  targetName: string;
  followersCount: number;
  viewsCount: number;
  postsCount: number;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type WithdrawalMethod = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'bank';

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  targetType: 'profile' | 'page';
  targetId: string;
  amount: number;
  method: WithdrawalMethod;
  accountNumber: string;
  accountDetails: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type VerifiedBadgeType = 'none' | 'blue' | 'creator' | 'short_creator' | 'gaming';
export type ApplyableBadgeType = 'creator' | 'short_creator' | 'gaming';
export type VerificationStatusType = 'none' | 'pending' | 'approved' | 'rejected';

export interface VerifiedBadgeCategoryMeta {
  id: ApplyableBadgeType;
  label: string;
  labelBn: string;
  shortLabel: string;
  description: string;
  descriptionBn: string;
  eligibilityHint: string;
  eligibilityHintBn: string;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  pillClass: string;
}

export const VERIFIED_BADGE_CATEGORIES: VerifiedBadgeCategoryMeta[] = [
  {
    id: 'creator',
    label: 'Creator Badge',
    labelBn: 'ক্রিয়েটর ব্যাজ',
    shortLabel: 'Creator',
    description: 'For long-form video creators, vloggers, educators, and filmmakers.',
    descriptionBn: 'দীর্ঘ ভিডিও নির্মাতা, ভ্লগার, শিক্ষামূলক কনটেন্ট ও ফিল্মমেকারদের জন্য।',
    eligibilityHint: 'Original long-form videos, active channel/page, and authentic audience.',
    eligibilityHintBn: 'মৌলিক দীর্ঘ ভিডিও, সক্রিয় চ্যানেল/পেজ এবং প্রকৃত দর্শকসংখ্যা।',
    accentBorder: 'border-rose-500 ring-2 ring-rose-500/20',
    accentBg: 'bg-rose-50 dark:bg-rose-950/35',
    accentText: 'text-rose-700 dark:text-rose-300',
    pillClass: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70',
  },
  {
    id: 'short_creator',
    label: 'Short Creator Badge',
    labelBn: 'শর্ট ক্রিয়েটর ব্যাজ',
    shortLabel: 'Short Creator',
    description: 'For short-form video, reel, and fast-paced clip creators.',
    descriptionBn: 'শর্ট ভিডিও, রিলস এবং দ্রুতগতির ক্লিপ নির্মাতাদের জন্য।',
    eligibilityHint: 'Consistent vertical Shorts/Reels uploads with real views and engagement.',
    eligibilityHintBn: 'নিয়মিত শর্টস/রিলস আপলোড, প্রকৃত ভিউ এবং এনগেজমেন্ট।',
    accentBorder: 'border-violet-500 ring-2 ring-violet-500/20',
    accentBg: 'bg-violet-50 dark:bg-violet-950/35',
    accentText: 'text-violet-700 dark:text-violet-300',
    pillClass: 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/70',
  },
  {
    id: 'gaming',
    label: 'Gaming Badge',
    labelBn: 'গেমিং ব্যাজ',
    shortLabel: 'Gaming',
    description: 'For gamers, live streamers, esports players, and gaming commentators.',
    descriptionBn: 'গেমার, লাইভ স্ট্রিমার, ইস্পোর্টস প্লেয়ার এবং গেমিং কনটেন্ট নির্মাতাদের জন্য।',
    eligibilityHint: 'Active gameplay clips, streams, or tournaments linked to your channel.',
    eligibilityHintBn: 'সক্রিয় গেমপ্লে ক্লিপ, লাইভ স্ট্রিম বা টুর্নামেন্ট চ্যানেলের প্রমাণ।',
    accentBorder: 'border-emerald-500 ring-2 ring-emerald-500/20',
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/35',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    pillClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70',
  },
];

export function getBadgeTypeLabel(badgeType?: VerifiedBadgeType | null, isBn = false): string {
  switch (badgeType) {
    case 'creator':
      return isBn ? 'ক্রিয়েটর ব্যাজ' : 'Creator Badge';
    case 'short_creator':
      return isBn ? 'শর্ট ক্রিয়েটর ব্যাজ' : 'Short Creator Badge';
    case 'gaming':
      return isBn ? 'গেমিং ব্যাজ' : 'Gaming Badge';
    case 'blue':
      return isBn ? 'ব্লু ভেরিফাইড' : 'Blue Verified';
    default:
      return isBn ? 'কোনো ব্যাজ নেই' : 'None';
  }
}

export type VerificationIdentityType = 'nid' | 'passport' | 'driving_license' | 'identity_card';

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  targetType: 'profile' | 'page';
  targetId: string;
  targetName: string;
  badgeType?: Exclude<VerifiedBadgeType, 'none'>;
  channelLink?: string;
  followerProof?: string;
  reason?: string;
  identityType: VerificationIdentityType;
  fullName: string;
  documentNumber: string;
  documentImageUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminRevenueEntry {
  id: string;
  creatorId: string;
  creatorName: string;
  targetType: 'profile' | 'page';
  targetId: string;
  contentType: 'post' | 'short';
  contentId: string;
  adId: string;
  totalAmount: number;
  creatorShare: number;
  adminShare: number;
  createdAtMs: number;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  postId: string;
  targetAuthorId: string;
  targetPreview: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Announcement {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  active: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type EventVisibility = 'public' | 'private' | 'online';
export type EventCategory = 'community' | 'gaming' | 'music' | 'business' | 'education' | 'sports' | 'other';

export interface SocialEvent {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  title: string;
  description: string;
  location: string;
  meetingLink: string;
  startDateIso: string;
  visibility: EventVisibility;
  category: EventCategory;
  goingIds: string[];
  interestedIds: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export type FundraiserCategory =
  | 'crisis_response'
  | 'blood_donation'
  | 'community_help'
  | 'education'
  | 'medical'
  | 'climate';

export interface FundraiserItem {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  title: string;
  description: string;
  category: FundraiserCategory;
  location: string;
  contactInfo: string;
  bloodGroup: string;
  targetAmount: number;
  raisedAmount: number;
  supportersCount: number;
  status: 'active' | 'closed';
  createdAtMs: number;
  updatedAtMs: number;
}

export type FeatureStatus = 'enabled' | 'disabled' | 'hidden' | 'coming_soon';

export type FeatureVisibility = 'all' | 'verified_only' | 'admin_only' | 'specific_country';

export type FeatureCategoryId =
  | 'main_navigation'
  | 'post_create'
  | 'stories'
  | 'reels'
  | 'messenger'
  | 'profile'
  | 'friends_follow'
  | 'groups'
  | 'pages'
  | 'marketplace'
  | 'events'
  | 'video_live'
  | 'fundraisers'
  | 'gaming'
  | 'saved_others'
  | 'settings_privacy'
  | 'security_safety'
  | 'monetization'
  | 'language_region';

export interface SiteFeature {
  id: string;
  name: string;
  nameBn?: string;
  description: string;
  icon: string;
  category: FeatureCategoryId;
  status: FeatureStatus;
  visibility: FeatureVisibility;
  countryCode?: string;
  order: number;
  parentId?: string;
  routePath?: string;
  updatedAtMs: number;
}

export interface SiteGeneralConfig {
  siteName: string;
  tagline: string;
  logoUrl: string;
  defaultLanguage: 'en' | 'bn';
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationEnabled: boolean;
  minAgeLimit: number;
  seoTitle: string;
  seoDescription: string;
  updatedAtMs: number;
}

export interface SiteBannerConfig {
  enabled: boolean;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  ctaLabel?: string;
  ctaUrl?: string;
  dismissible: boolean;
  updatedAtMs: number;
}

export interface MessengerControlsConfig {
  voiceCallsEnabled: boolean;
  videoCallsEnabled: boolean;
  groupChatsEnabled: boolean;
  voiceMessagesEnabled: boolean;
  fileAttachmentsEnabled: boolean;
  disappearingMessagesEnabled: boolean;
  vanishModeEnabled: boolean;
  e2eEncryptionLabel: boolean;
  messageRequestsEnabled: boolean;
  pollsEnabled: boolean;
  locationSharingEnabled: boolean;
  maxAttachmentMb: number;
  updatedAtMs: number;
}

export interface SecurityCenterConfig {
  blockedIps: string[];
  bannedWords: string[];
  maxPostsPerHour: number;
  maxMessagesPerMinute: number;
  maxReportsBeforeAutoFlag: number;
  requireEmailVerification: boolean;
  autoBlockSuspiciousLinks: boolean;
  updatedAtMs: number;
}

export interface StorageMediaConfig {
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  maxShortDurationSec: number;
  allowedImageTypes: string[];
  allowedVideoTypes: string[];
  compressionEnabled: boolean;
  updatedAtMs: number;
}

export interface RolePermissionItem {
  role: 'admin' | 'moderator' | 'creator' | 'user';
  canManageFeatures: boolean;
  canModerateContent: boolean;
  canManageUsers: boolean;
  canApproveMonetization: boolean;
  canSendBroadcasts: boolean;
  canManageAds: boolean;
  canViewAnalytics: boolean;
}

export interface RolePermissionsConfig {
  roles: RolePermissionItem[];
  updatedAtMs: number;
}

export interface BroadcastItem {
  id: string;
  title: string;
  message: string;
  audience: 'all' | 'verified' | 'creators' | 'admins';
  channel: 'notification' | 'banner' | 'both';
  authorId: string;
  authorName: string;
  createdAtMs: number;
}

export type CopyrightTargetType = 'post' | 'short' | 'image';

export type CopyrightStrikeStatus =
  | 'pending'
  | 'strike_issued'
  | 'content_removed'
  | 'dismissed'
  | 'appealed'
  | 'appeal_resolved';

export interface CopyrightStrike {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  accusedUserId: string;
  accusedUserName: string;
  targetType: CopyrightTargetType;
  targetId: string;
  targetPreview: string;
  targetMediaUrl: string;
  originalProofUrl: string;
  reason: string;
  ownershipDeclaration: boolean;
  status: CopyrightStrikeStatus;
  appealMessage: string;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PrivacyGlobalDefaults {
  followersVisibility: AudienceVisibility;
  followingVisibility: AudienceVisibility;
  friendsVisibility: AudienceVisibility;
  whoCanFollow: 'public' | 'friends';
  publicPostComments: 'public' | 'friends' | 'mentioned';
  publicPostNotifications: 'public' | 'friends';
  publicProfileInfo: 'public' | 'friends' | 'only_me';
  updatedAtMs: number;
}


