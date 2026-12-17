export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad';

export type LinkType = 'youtube' | 'video' | 'web' | '';

export type NavTab = 'home' | 'friends' | 'shorts' | 'compose' | 'notifications' | 'menu';

export type SubView =
  | { type: 'tab' }
  | { type: 'profile'; userId: string }
  | { type: 'chat-list' }
  | { type: 'chat-room'; otherUserId: string }
  | { type: 'search'; initialQuery?: string }
  | { type: 'communities' }
  | { type: 'community-detail'; communityId: string }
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
