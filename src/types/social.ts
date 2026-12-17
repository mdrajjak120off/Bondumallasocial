export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad';

export type LinkType = 'youtube' | 'video' | 'web' | '';

export type NavTab =
  | 'home'
  | 'friends'
  | 'shorts'
  | 'marketplace'
  | 'pages'
  | 'groups'
  | 'ads'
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
  | { type: 'blocked-users' };

export const LIMITS = {
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 80,
  NAME_LOWER_MAX: 100,
  BIO_MAX: 300,
  CITY_MAX: 60,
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
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  nameLower?: string;
  bio: string;
  city: string;
  photoUrl: string;
  coverUrl: string;
  isBlocked: boolean;
  isSample: boolean;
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
  visibility: 'public';
  likeCount: number;
  loveCount: number;
  hahaCount: number;
  wowCount: number;
  sadCount: number;
  commentCount: number;
  shareCount?: number;
  sharedPost?: SharedPostRef | null;
  communityId?: string;
  communityName?: string;
  communityType?: 'page' | 'group' | '';
  linkUrl?: string;
  linkType?: LinkType;
  isSample: boolean;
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

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'card_bank';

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
    name: 'স্টার্টার বুস্ট',
    price: 100,
    durationDays: 1,
    estimatedReach: '২,০০০+ রিচ',
    features: ['মেইন ফিডে স্পন্সরড কার্ড', 'স্ট্যান্ডার্ড ডিসপ্লে'],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'popular_promotion',
    name: 'পপুলার প্রোমোশন',
    price: 250,
    durationDays: 3,
    estimatedReach: '৫,০০০+ রিচ',
    features: ['মেইন ফিডে স্পন্সরড কার্ড', 'হাইলাইটেড ব্যাজ', 'প্রায়োরিটি ডিসপ্লে'],
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'mega_campaign',
    name: 'মেগা ক্যাম্পেইন',
    price: 500,
    durationDays: 7,
    estimatedReach: '১৫,০০০+ রিচ',
    features: [
      'মেইন ফিডে স্পন্সরড কার্ড',
      'হাইলাইটেড ব্যাজ',
      'প্রায়োরিটি ডিসপ্লে',
      'সর্বোচ্চ রিচ বুস্ট',
    ],
    isActive: true,
    sortOrder: 3,
  },
];

export interface AdCampaign {
  id: string;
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
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  clicks: number;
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
  type: 'friend_request' | 'friend_accept' | 'reaction' | 'comment' | 'reply' | 'announcement';
  title: string;
  postId: string;
  read: boolean;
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
