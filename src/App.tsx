import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  FileText,
  Film,
  Home,
  Megaphone,
  Menu,
  MessageCircle,
  PlusSquare,
  Search,
  Shield,
  ShoppingBag,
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
  toBanglaDigits,
} from './lib/bangla';
import {
  SAMPLE_ANNOUNCEMENT,
  SAMPLE_COMMENTS,
  SAMPLE_POSTS,
  SAMPLE_USERS,
} from './data/sampleData';
import {
  AdCampaign,
  AdPackage,
  Announcement,
  CommentItem,
  Community,
  CreatorSettings,
  FanEngagementTools,
  Friendship,
  LIMITS,
  LinkedAccounts,
  MarketplaceItem,
  ModerationRuleSettings,
  MonetizationSettings,
  NavTab,
  NotificationItem,
  PageInvite,
  PaymentConfig,
  PolicyStatus,
  Post,
  ReactionType,
  ReportItem,
  ShortComment,
  ShortVideo,
  STARTER_AD_PACKAGES,
  SupportTicket,
  SupportTicketCategory,
  UserBlock,
  UserProfile,
} from './types/social';
import { BrandMark, UserAvatar } from './components/Avatar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthView } from './components/AuthView';
import { ComposePostPayload, ComposeView } from './components/ComposeView';
import { PostCard } from './components/PostCard';
import { PostDetailsView } from './components/PostDetailsView';
import { FriendsView } from './components/FriendsView';
import { ChatView } from './components/ChatView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { SearchView } from './components/SearchView';
import { AdminPanel, AdPackageFormPayload } from './components/AdminPanel';
import { MenuView } from './components/MenuView';
import { ReportModal } from './components/ReportModal';
import { ShareModal } from './components/ShareModal';
import { CommunityFormPayload, CommunitySpaceView } from './components/CommunitySpaceView';
import { FeedShortCard, ShortCommentsModal, ShortsView } from './components/ShortsView';
import { MarketplaceFormPayload, MarketplaceView } from './components/MarketplaceView';
import {
  AdCampaignFormPayload,
  AdsManagerView,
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
    displayName: String(data.displayName || 'সদস্য'),
    nameLower: String(data.nameLower || data.displayName || '').toLowerCase(),
    bio: String(data.bio || ''),
    city: String(data.city || ''),
    photoUrl: String(data.photoUrl || ''),
    coverUrl: String(data.coverUrl || ''),
    isBlocked: Boolean(data.isBlocked),
    isSample: Boolean(data.isSample),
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
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  creatorSettingsMap: Record<string, CreatorSettings>;
  onBack: () => void;
  onUpdateProfile: (updates: {
    displayName: string;
    bio: string;
    city: string;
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
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
  onOpenCreatorDashboard: () => void;
}

function ProfileRoute({
  users,
  currentUser,
  isAdmin,
  friendships,
  blockedIds,
  posts,
  usersMap,
  myReactions,
  commentsByPost,
  creatorSettingsMap,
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
  onOpenCommunity,
  onOpenCreatorDashboard,
}: ProfileRouteProps) {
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
    if (!cleanId || cleanId.startsWith('sample_')) {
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
      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
        প্রোফাইল লোড হচ্ছে...
      </div>
    );
  }

  if (!targetProfile || (blockedIds.has(targetProfile.uid) && targetProfile.uid !== currentUser.uid)) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
        <UserX className="w-8 h-8 text-slate-300 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900">প্রোফাইল পাওয়া যায়নি</h2>
          <p className="text-xs text-slate-500">
            এই অ্যাকাউন্টটি মুছে ফেলা হয়েছে অথবা প্রোফাইল লিঙ্কটি সঠিক নয়।
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
        >
          হোম ফিডে ফিরে যান
        </Link>
      </div>
    );
  }

  const pairId = getPairId(currentUser.uid, targetProfile.uid);
  const rel = friendships.find((f) => f.id === pairId);

  return (
    <ProfileView
      profile={targetProfile}
      currentUser={currentUser}
      isAdmin={isAdmin}
      friendship={rel}
      posts={posts}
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
      onOpenCommunity={onOpenCommunity}
      onOpenCreatorDashboard={
        targetProfile.uid === currentUser.uid ? onOpenCreatorDashboard : undefined
      }
      linkedAccounts={creatorSettingsMap[targetProfile.uid]?.linkedAccounts}
      moderationRules={creatorSettingsMap[currentUser.uid]?.moderation}
      topFanIds={creatorSettingsMap[targetProfile.uid]?.fanTools.topFanIds}
    />
  );
}

interface PostDetailsRouteProps {
  posts: Post[];
  myOwnPostsAndDrafts: Post[];
  localSamplePosts: Post[];
  usersMap: Record<string, UserProfile>;
  blockedIds: Set<string>;
  currentUser: UserProfile;
  isAdmin: boolean;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  creatorSettingsMap: Record<string, CreatorSettings>;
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
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
}

function PostDetailsRoute({
  posts,
  myOwnPostsAndDrafts,
  localSamplePosts,
  usersMap,
  blockedIds,
  currentUser,
  isAdmin,
  myReactions,
  commentsByPost,
  creatorSettingsMap,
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
      localSamplePosts.find((p) => p.id === decodedPostId) ||
      null
    );
  }, [decodedPostId, posts, myOwnPostsAndDrafts, localSamplePosts]);

  const [fetchedPost, setFetchedPost] = useState<Post | null>(null);
  const [fetchedAuthor, setFetchedAuthor] = useState<UserProfile | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFetchedPost(null);
    if (!decodedPostId || localPost || decodedPostId.startsWith('sample_')) {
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
    if (!activePost || activePost.id.startsWith('sample_') || myReactions[activePost.id]) return;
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
    if (!activePost || usersMap[activePost.authorId] || activePost.authorId.startsWith('sample_')) {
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
      currentUser={currentUser}
      isAdmin={isAdmin}
      myReaction={visiblePost ? myReactions[visiblePost.id] || null : null}
      comments={visiblePost ? commentsByPost[visiblePost.id] || [] : []}
      moderationRules={
        visiblePost && visiblePost.authorId === currentUser.uid
          ? creatorSettingsMap[currentUser.uid]?.moderation
          : undefined
      }
      topFanIds={visiblePost ? creatorSettingsMap[visiblePost.authorId]?.fanTools.topFanIds : undefined}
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
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  onSelect: (communityId: string | null) => void;
  onCreate: (payload: CommunityFormPayload) => Promise<void>;
  onUpdate: (community: Community, payload: CommunityFormPayload) => Promise<void>;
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
  myReactions,
  commentsByPost,
  onSelect,
  onCreate,
  onUpdate,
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
      myReactions={myReactions}
      commentsByPost={commentsByPost}
      onSelect={onSelect}
      onCreate={onCreate}
      onUpdate={onUpdate}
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
  bkashType: 'পার্সোনাল / মার্চেন্ট',
  nagadNumber: '',
  nagadType: 'পার্সোনাল / মার্চেন্ট',
  rocketNumber: '',
  rocketType: 'পার্সোনাল / মার্চেন্ট',
  upayNumber: '',
  upayType: 'পার্সোনাল / মার্চেন্ট',
  bankDetails: '',
  instructions:
    'বিজ্ঞাপনের বাজেট অনুযায়ী Send Money বা Payment সম্পন্ন করে সঠিক প্রেরকের নম্বর ও Transaction ID (TrxID) নিচে দিন।',
  allowCustomAdBudget: true,
  packagesInitialized: false,
  updatedAtMs: 0,
};

function BondhumelaApp() {
  const navigate = useNavigate();
  const location = useLocation();

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSeeded, setIsSeeded] = useState(false);

  const [dbUsers, setDbUsers] = useState<UserProfile[]>([]);
  const [dbPosts, setDbPosts] = useState<Post[]>([]);
  const [dbAnnouncements, setDbAnnouncements] = useState<Announcement[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserBlock[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);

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

  const [myOwnPostsAndDrafts, setMyOwnPostsAndDrafts] = useState<Post[]>([]);
  const [creatorSettingsMap, setCreatorSettingsMap] = useState<Record<string, CreatorSettings>>({});
  const [sentInvites, setSentInvites] = useState<PageInvite[]>([]);
  const [receivedInvites, setReceivedInvites] = useState<PageInvite[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);

  const [myReactions, setMyReactions] = useState<Record<string, ReactionType>>({});
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>({});
  const [localSamplePosts, setLocalSamplePosts] = useState<Post[]>(SAMPLE_POSTS);
  const [localSampleComments, setLocalSampleComments] =
    useState<Record<string, CommentItem[]>>(SAMPLE_COMMENTS);

  const [shareTarget, setShareTarget] = useState<Post | null>(null);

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
      try {
        const userRef = doc(db, 'users', uid);
        const snap = await getDoc(userRef);

        const fallbackName = (
          firebaseUser!.displayName ||
          firebaseUser!.email?.split('@')[0] ||
          'নতুন বন্ধু'
        )
          .trim()
          .slice(0, LIMITS.DISPLAY_NAME_MAX);

        const emailPrefix = (firebaseUser!.email || '').split('@')[0] || '';
        const computedNameLower = `${fallbackName} ${emailPrefix}`
          .trim()
          .toLowerCase()
          .slice(0, LIMITS.NAME_LOWER_MAX);

        if (!snap.exists()) {
          await setDoc(
            userRef,
            {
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
            },
            { merge: true },
          );

          await setDoc(
            doc(db, `users/${uid}/private`, 'info'),
            {
              uid,
              email: (firebaseUser!.email || '').slice(0, 160),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } else if (!snap.data()?.nameLower) {
          const existingName = String(snap.data()?.displayName || fallbackName);
          await updateDoc(userRef, {
            nameLower: `${existingName} ${emailPrefix}`
              .trim()
              .toLowerCase()
              .slice(0, LIMITS.NAME_LOWER_MAX),
            updatedAt: serverTimestamp(),
          });
        }

        const adminSnap = await getDoc(doc(db, 'admins', uid));
        const adminCheck =
          Boolean(firebaseUser!.emailVerified) &&
          (firebaseUser!.email === ADMIN_EMAIL || adminSnap.exists());

        const seedSnap = await getDoc(doc(db, 'meta', 'seedStatus'));

        if (!cancelled) {
          setIsAdmin(adminCheck);
          setIsSeeded(seedSnap.exists() && Boolean(seedSnap.data()?.seeded));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    }

    bootstrap();

    // Live own profile listener
    const unsubMe = onSnapshot(
      doc(db, 'users', uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          setCurrentUser({
            uid: docSnap.id,
            displayName: String(d.displayName || 'বন্ধু'),
            nameLower: String(d.nameLower || d.displayName || '').toLowerCase(),
            bio: String(d.bio || ''),
            city: String(d.city || ''),
            photoUrl: String(d.photoUrl || ''),
            coverUrl: String(d.coverUrl || ''),
            isBlocked: Boolean(d.isBlocked),
            isSample: Boolean(d.isSample),
            createdAtMs: tsToMs(d.createdAt),
            updatedAtMs: tsToMs(d.updatedAt),
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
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
      ? query(collection(db, 'users'), limit(60))
      : query(collection(db, 'users'), where('isBlocked', '==', false), limit(60));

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
      limit(60),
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
            blockedName: String(data.blockedName || 'সদস্য'),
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
        ctaLabel: String(data.ctaLabel || 'বিস্তারিত দেখুন'),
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
        adminNote: String(data.adminNote || ''),
        clicks: Number(data.clicks || 0),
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
          where('status', 'in', ['pending', 'approved', 'rejected']),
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
        query(collection(db, 'ads'), where('status', '==', 'approved'), limit(20)),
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
            bkashType: String(d.bkashType || 'পার্সোনাল / মার্চেন্ট'),
            nagadNumber: String(d.nagadNumber || ''),
            nagadType: String(d.nagadType || 'পার্সোনাল / মার্চেন্ট'),
            rocketNumber: String(d.rocketNumber || ''),
            rocketType: String(d.rocketType || 'পার্সোনাল / মার্চেন্ট'),
            upayNumber: String(d.upayNumber || ''),
            upayType: String(d.upayType || 'পার্সোনাল / মার্চেন্ট'),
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
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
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
              sharedPost: data.sharedPost || null,
              communityId: String(data.communityId || ''),
              communityName: String(data.communityName || ''),
              communityType: (data.communityType === 'page' || data.communityType === 'group'
                ? data.communityType
                : '') as Post['communityType'],
              linkUrl: String(data.linkUrl || ''),
              linkType: (data.linkType || '') as Post['linkType'],
              isBranded: Boolean(data.isBranded),
              brandPartnerName: String(data.brandPartnerName || ''),
              isSample: Boolean(data.isSample),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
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

  // Admin-only reports listener
  useEffect(() => {
    if (!verifiedUid || !isAdmin) {
      setReports([]);
      return;
    }
    const q = query(
      collection(db, 'reports'),
      where('status', 'in', ['open', 'resolved', 'dismissed']),
      limit(50),
    );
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
        setReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reports'),
    );
    return unsub;
  }, [verifiedUid, isAdmin]);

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

  // Merge Firestore data with built-in 10 sample users & 15 sample posts (if not seeded yet)
  const users = useMemo(() => {
    const map = new Map<string, UserProfile>();
    if (!isSeeded) {
      SAMPLE_USERS.forEach((u) => map.set(u.uid, u));
    }
    dbUsers.forEach((u) => map.set(u.uid, u));
    if (currentUser) map.set(currentUser.uid, currentUser);
    return Array.from(map.values());
  }, [dbUsers, currentUser, isSeeded]);

  const usersMap = useMemo(() => {
    const record: Record<string, UserProfile> = {};
    users.forEach((u) => {
      record[u.uid] = u;
    });
    return record;
  }, [users]);

  const blockedIds = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUserId)),
    [blockedUsers],
  );

  const posts = useMemo(() => {
    const dbIds = new Set(dbPosts.map((p) => p.id));
    const combined = isSeeded
      ? dbPosts
      : [...dbPosts, ...localSamplePosts.filter((sp) => !dbIds.has(sp.id))];
    return combined
      .filter((p) => !blockedIds.has(p.authorId))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [dbPosts, localSamplePosts, isSeeded, blockedIds]);

  const announcements = useMemo(() => {
    if (dbAnnouncements.length > 0) return dbAnnouncements;
    return isSeeded ? [] : [SAMPLE_ANNOUNCEMENT];
  }, [dbAnnouncements, isSeeded]);

  const mergedCommentsByPost = useMemo(() => {
    const out: Record<string, CommentItem[]> = { ...localSampleComments };
    Object.entries(commentsByPost).forEach(([postId, list]) => {
      out[postId] = list;
    });
    return out;
  }, [localSampleComments, commentsByPost]);

  // Handlers
  const sendNotification = async (
    recipientId: string,
    type: NotificationItem['type'],
    title: string,
    postId = '',
  ) => {
    if (!currentUser || recipientId === currentUser.uid || recipientId.startsWith('sample_')) {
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
      if (community) {
        docBody.communityId = community.id.slice(0, LIMITS.ID_MAX);
        docBody.communityName = community.name.slice(0, LIMITS.COMMUNITY_NAME_MAX);
        if (community.type) {
          docBody.communityType = community.type;
        }
      }

      await setDoc(doc(db, 'posts', postId), docBody);
      showToast(
        visibility === 'draft'
          ? 'পোস্টটি ড্রাফট হিসেবে সংরক্ষণ করা হয়েছে।'
          : 'আপনার পোস্টটি প্রকাশিত হয়েছে।',
      );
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
    if (!ok) throw new Error('কপি করা যায়নি');
  };

  const isFirestorePost = (postId: string, postObj?: Post) =>
    dbPosts.some((p) => p.id === postId) ||
    myOwnPostsAndDrafts.some((p) => p.id === postId) ||
    (postObj ? !postObj.isSample && !postId.startsWith('sample_') : !postId.startsWith('sample_'));

  const handleCopyPostLink = async (post: Post) => {
    const shareUrl = `${window.location.origin}/post/${encodeURIComponent(post.id)}`;
    await copyTextWithFallback(shareUrl);
    showToast('পোস্টের লিঙ্ক কপি করা হয়েছে!');
  };

  const handleShareToFeed = async (post: Post, caption: string) => {
    if (!currentUser || currentUser.isBlocked) return;
    const newPostId = makeSafeId('post');
    const origId = (post.sharedPost?.originalPostId || post.id).slice(0, LIMITS.ID_MAX);
    const origAuthor = (
      post.sharedPost?.originalAuthor ||
      usersMap[post.authorId]?.displayName ||
      post.authorName ||
      'সদস্য'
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

    const inFirestore = isFirestorePost(post.id, post);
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
        sharedPost: sharedPostPayload,
        isSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (inFirestore) {
        batch.update(doc(db, 'posts', post.id), {
          shareCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      if (!inFirestore) {
        setLocalSamplePosts((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, shareCount: Number(p.shareCount || 0) + 1 } : p,
          ),
        );
      }

      showToast('পোস্টটি আপনার ফিডে শেয়ার করা হয়েছে।');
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
          ? 'নতুন পেজ সফলভাবে তৈরি হয়েছে!'
          : 'নতুন গ্রুপ সফলভাবে তৈরি হয়েছে!',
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
    if (!currentUser || community.creatorId !== currentUser.uid) return;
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
      showToast(mode === 'page' ? 'পেজের তথ্য আপডেট হয়েছে।' : 'গ্রুপের তথ্য আপডেট হয়েছে।');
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
            ? 'পেজ আনফলো করা হয়েছে।'
            : 'পেজ ফলো করা হয়েছে!'
          : isMember
            ? 'গ্রুপ থেকে প্রস্থান করেছেন।'
            : 'গ্রুপে যোগ দিয়েছেন!',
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
      showToast(mode === 'page' ? 'পেজ মুছে ফেলা হয়েছে।' : 'গ্রুপ মুছে ফেলা হয়েছে।');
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
      showToast('আপনার পণ্যটি মার্কেটপ্লেসে প্রকাশিত হয়েছে!');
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
      showToast('পণ্যের তথ্য আপডেট হয়েছে।');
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
      showToast(nextStatus === 'sold' ? 'পণ্যটি বিক্রিত হিসেবে চিহ্নিত হয়েছে।' : 'পণ্যটি পুনরায় সক্রিয় হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleDeleteMarketplaceItem = async (item: MarketplaceItem) => {
    if (!currentUser) return;
    if (item.sellerId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'marketplace', item.id));
      showToast('পণ্যটি মুছে ফেলা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `marketplace/${item.id}`);
    }
  };

  // Ads Manager Handlers
  const handleCreateAd = async (payload: AdCampaignFormPayload) => {
    if (!currentUser || currentUser.isBlocked) return;
    const adId = makeSafeId('ad');
    try {
      await setDoc(doc(db, 'ads', adId), {
        advertiserId: currentUser.uid,
        advertiserName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        advertiserPhoto: currentUser.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        title: payload.title.slice(0, LIMITS.AD_TITLE_MAX),
        targetType: payload.targetType,
        targetId: payload.targetId.slice(0, LIMITS.ID_MAX),
        targetUrl: payload.targetUrl.slice(0, LIMITS.LINK_URL_MAX),
        ctaLabel: payload.ctaLabel.slice(0, LIMITS.AD_CTA_MAX),
        description: payload.description.slice(0, LIMITS.AD_DESC_MAX),
        mediaUrl: payload.mediaUrl.slice(0, LIMITS.PHOTO_MAX),
        mediaType: payload.mediaType,
        packageId: payload.packageId.slice(0, LIMITS.ID_MAX),
        packageName: payload.packageName.slice(0, LIMITS.AD_PACKAGE_NAME_MAX),
        budget: payload.budget,
        durationDays: payload.durationDays,
        paymentMethod: payload.paymentMethod,
        senderNumber: payload.senderNumber.slice(0, 40),
        transactionId: payload.transactionId.slice(0, LIMITS.TRX_ID_MAX),
        status: 'pending',
        adminNote: '',
        clicks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('বিজ্ঞাপনটি যাচাইয়ের জন্য অ্যাডমিনের কাছে পাঠানো হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `ads/${adId}`);
    }
  };

  const handleDeleteAd = async (ad: AdCampaign) => {
    if (!currentUser) return;
    if (ad.advertiserId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'ads', ad.id));
      showToast('বিজ্ঞাপনটি মুছে ফেলা হয়েছে।');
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
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const shortId = makeSafeId('short');
    try {
      await setDoc(doc(db, 'shorts', shortId), {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        title: payload.title.slice(0, LIMITS.SHORT_TITLE_MAX),
        videoUrl: payload.videoUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
        sourceType: payload.sourceType,
        likeCount: 0,
        commentCount: 0,
        shareCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('আপনার শর্টস ভিডিওটি প্রকাশিত হয়েছে!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shorts/${shortId}`);
    }
  };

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
      showToast('শর্টস ভিডিওটি মুছে ফেলা হয়েছে।');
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
      showToast('শর্টস ভিডিওর লিঙ্ক কপি করা হয়েছে!');
    } catch {
      showToast('লিঙ্ক কপি করা যায়নি।');
    }
  };

  const handleEditPost = async (post: Post, newText: string) => {
    if (!currentUser || post.authorId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        text: newText.slice(0, LIMITS.POST_TEXT_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast('পোস্ট আপডেট করা হয়েছে।');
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
      showToast('কনটেন্ট লাইব্রেরি আপডেট হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleDeletePost = async (post: Post) => {
    if (!currentUser) return;
    if (post.authorId !== currentUser.uid && !isAdmin) return;

    const inFirestore = isFirestorePost(post.id, post);
    if (!inFirestore) {
      setLocalSamplePosts((prev) => prev.filter((p) => p.id !== post.id));
      showToast('পোস্ট মুছে ফেলা হয়েছে।');
      return;
    }

    try {
      await deleteDoc(doc(db, 'posts', post.id));
      showToast('পোস্ট মুছে ফেলা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `posts/${post.id}`);
    }
  };

  const handleReact = async (post: Post, type: ReactionType) => {
    if (!currentUser || currentUser.isBlocked) return;

    const prevType = myReactions[post.id] || null;
    const isSame = prevType === type;
    const countKey = (t: ReactionType) => `${t}Count` as const;

    const inFirestore = isFirestorePost(post.id, post);

    // Optimistic update
    setMyReactions((prev) => {
      const copy = { ...prev };
      if (isSame) delete copy[post.id];
      else copy[post.id] = type;
      return copy;
    });

    if (!inFirestore) {
      setLocalSamplePosts((prev) =>
        prev.map((p) => {
          if (p.id !== post.id) return p;
          const next = { ...p };
          if (prevType) next[countKey(prevType)] = Math.max(0, next[countKey(prevType)] - 1);
          if (!isSame) next[countKey(type)] += 1;
          return next;
        }),
      );
      return;
    }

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
          `${currentUser.displayName} আপনার পোস্টে প্রতিক্রিয়া জানিয়েছেন`,
          post.id,
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `posts/${post.id}/reactions`);
    }
  };

  const handleLoadComments = async (postId: string) => {
    const inFirestore = isFirestorePost(postId);
    if (!inFirestore) return;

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
    const inFirestore = isFirestorePost(post.id, post);

    if (!inFirestore) {
      const newC: CommentItem = {
        id: commentId,
        postId: post.id,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        parentCommentId,
        text,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setLocalSampleComments((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), newC],
      }));
      setLocalSamplePosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p)),
      );
      return;
    }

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
        `${currentUser.displayName} আপনার পোস্টে মন্তব্য করেছেন`,
        post.id,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleEditComment = async (postId: string, commentId: string, text: string) => {
    if (!currentUser) return;
    const inFirestore = isFirestorePost(postId);
    if (!inFirestore) {
      setLocalSampleComments((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) =>
          c.id === commentId ? { ...c, text, updatedAtMs: Date.now() } : c,
        ),
      }));
      return;
    }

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
    if (comment.authorId !== currentUser.uid && !isAdmin) return;

    const inFirestore = isFirestorePost(post.id, post);
    if (!inFirestore) {
      setLocalSampleComments((prev) => ({
        ...prev,
        [post.id]: (prev[post.id] || []).filter((c) => c.id !== comment.id),
      }));
      setLocalSamplePosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, commentCount: Math.max(0, p.commentCount - 1) } : p,
        ),
      );
      return;
    }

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
      showToast('মন্তব্য মুছে ফেলা হয়েছে।');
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
        `${currentUser.displayName} আপনাকে বন্ধু হওয়ার অনুরোধ পাঠিয়েছেন`,
      );
      showToast(`${target.displayName}-কে বন্ধু অনুরোধ পাঠানো হয়েছে।`);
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
        `${currentUser.displayName} আপনার বন্ধু অনুরোধ গ্রহণ করেছেন`,
      );
      showToast('বন্ধু অনুরোধ গ্রহণ করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `friendships/${friendship.id}`);
    }
  };

  const handleRemoveFriendship = async (friendship: Friendship) => {
    try {
      await deleteDoc(doc(db, 'friendships', friendship.id));
      showToast('বন্ধুত্ব তালিকা আপডেট করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friendships/${friendship.id}`);
    }
  };

  const handleUpdateProfile = async (updates: {
    displayName: string;
    bio: string;
    city: string;
    photoUrl: string;
    coverUrl: string;
  }) => {
    if (!currentUser) return;
    try {
      const cleanName = updates.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX);
      await updateDoc(doc(db, 'users', currentUser.uid), {
        displayName: cleanName,
        nameLower: cleanName.toLowerCase().slice(0, LIMITS.NAME_LOWER_MAX),
        bio: updates.bio.slice(0, LIMITS.BIO_MAX),
        city: updates.city.slice(0, LIMITS.CITY_MAX),
        photoUrl: updates.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        coverUrl: updates.coverUrl.slice(0, LIMITS.PHOTO_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast('আপনার প্রোফাইল আপডেট হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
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
      showToast(`${targetName}-কে ব্লক করা হয়েছে।`);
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
      showToast('ব্লক সরিয়ে নেওয়া হয়েছে।');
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
      showToast('আপনার রিপোর্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  };

  // Admin actions
  const handleSeedSampleData = async () => {
    if (!currentUser || !isAdmin) return;
    try {
      const batch = writeBatch(db);

      SAMPLE_USERS.forEach((u) => {
        batch.set(doc(db, 'users', u.uid), {
          uid: u.uid,
          displayName: u.displayName,
          nameLower: u.nameLower || u.displayName.toLowerCase(),
          bio: u.bio,
          city: u.city,
          photoUrl: u.photoUrl,
          coverUrl: u.coverUrl,
          isBlocked: false,
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      SAMPLE_POSTS.forEach((p) => {
        batch.set(doc(db, 'posts', p.id), {
          authorId: p.authorId,
          authorName: p.authorName,
          authorPhoto: p.authorPhoto,
          text: p.text,
          photoUrl: p.photoUrl,
          visibility: 'public',
          likeCount: p.likeCount,
          loveCount: p.loveCount,
          hahaCount: p.hahaCount,
          wowCount: p.wowCount,
          sadCount: p.sadCount,
          commentCount: p.commentCount,
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      Object.entries(SAMPLE_COMMENTS).forEach(([postId, cList]) => {
        cList.forEach((c) => {
          batch.set(doc(db, `posts/${postId}/comments`, c.id), {
            postId,
            authorId: c.authorId,
            authorName: c.authorName,
            authorPhoto: c.authorPhoto,
            parentCommentId: c.parentCommentId,
            text: c.text,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      });

      batch.set(doc(db, 'announcements', SAMPLE_ANNOUNCEMENT.id), {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        title: SAMPLE_ANNOUNCEMENT.title,
        body: SAMPLE_ANNOUNCEMENT.body,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'meta', 'seedStatus'), {
        seeded: true,
        seededBy: currentUser.uid,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      setIsSeeded(true);
      showToast('নমুনা ব্যবহারকারী ও পোস্ট ডাটাবেসে সংরক্ষিত হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'meta/seedStatus');
    }
  };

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
      showToast('নতুন ঘোষণা ফিডের শীর্ষে যুক্ত হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${annId}`);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'announcements', id));
      showToast('ঘোষণা মুছে ফেলা হয়েছে।');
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
          ? `${target.displayName}-কে আনব্লক করা হয়েছে।`
          : `${target.displayName}-কে ব্লক করা হয়েছে।`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleAdminDeleteUser = async (target: UserProfile) => {
    if (!isAdmin || target.uid === currentUser?.uid) return;
    try {
      await deleteDoc(doc(db, 'users', target.uid));
      showToast(`${target.displayName}-এর প্রোফাইল মুছে ফেলা হয়েছে।`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${target.uid}`);
    }
  };

  const handleAdminToggleApproveMarketplace = async (item: MarketplaceItem) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'marketplace', item.id), {
        isApproved: !item.isApproved,
        updatedAt: serverTimestamp(),
      });
      showToast(item.isApproved ? 'পণ্যের অনুমোদন প্রত্যাহার হয়েছে।' : 'পণ্যটি অনুমোদিত হয়েছে।');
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
      showToast(item.isFeatured ? 'পণ্যটি ফিচার্ড তালিকা থেকে সরানো হয়েছে।' : 'পণ্যটি ফিচার্ড করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace/${item.id}`);
    }
  };

  const handleAdminUpdateAdStatus = async (
    ad: AdCampaign,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'ads', ad.id), {
        status,
        adminNote: adminNote.slice(0, LIMITS.AD_NOTE_MAX),
        updatedAt: serverTimestamp(),
      });
      showToast(status === 'approved' ? 'বিজ্ঞাপনটি অনুমোদিত হয়েছে!' : 'বিজ্ঞাপনটি বাতিল করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ads/${ad.id}`);
    }
  };

  const buildPaymentConfigDoc = (overrides: Partial<Omit<PaymentConfig, 'updatedAtMs'>>) => ({
    bkashNumber: paymentConfig.bkashNumber,
    bkashType: paymentConfig.bkashType || 'পার্সোনাল / মার্চেন্ট',
    nagadNumber: paymentConfig.nagadNumber,
    nagadType: paymentConfig.nagadType || 'পার্সোনাল / মার্চেন্ট',
    rocketNumber: paymentConfig.rocketNumber,
    rocketType: paymentConfig.rocketType || 'পার্সোনাল / মার্চেন্ট',
    upayNumber: paymentConfig.upayNumber,
    upayType: paymentConfig.upayType || 'পার্সোনাল / মার্চেন্ট',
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
      showToast('পেমেন্ট গেটওয়ে সেটিংস সংরক্ষণ করা হয়েছে।');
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
      showToast(existing ? 'অ্যাড প্যাকেজ আপডেট হয়েছে!' : 'নতুন অ্যাড প্যাকেজ যুক্ত হয়েছে!');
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
      showToast(pkg.isActive ? 'প্যাকেজটি ইউজারদের থেকে লুকানো হয়েছে।' : 'প্যাকেজটি সক্রিয় করা হয়েছে!');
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
      showToast('অ্যাড প্যাকেজটি মুছে ফেলা হয়েছে।');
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
      showToast('স্টার্টার অ্যাড প্যাকেজগুলো ডাটাবেসে যুক্ত হয়েছে!');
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
      showToast(allow ? 'কাস্টম বাজেট অপশন চালু করা হয়েছে।' : 'কাস্টম বাজেট অপশন বন্ধ করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/paymentConfig');
    }
  };

  const handleResolveReport = async (
    report: ReportItem,
    action: 'delete_target' | 'dismiss',
  ) => {
    if (!isAdmin) return;
    try {
      if (action === 'delete_target') {
        if (report.targetType === 'post') {
          const inDb = dbPosts.some((p) => p.id === report.targetId);
          if (inDb) await deleteDoc(doc(db, 'posts', report.targetId));
        } else if (report.targetType === 'comment' && report.postId) {
          await deleteDoc(doc(db, `posts/${report.postId}/comments`, report.targetId));
        } else if (report.targetType === 'user' && report.targetAuthorId) {
          await updateDoc(doc(db, 'users', report.targetAuthorId), {
            isBlocked: true,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await updateDoc(doc(db, 'reports', report.id), {
        status: action === 'delete_target' ? 'resolved' : 'dismissed',
        updatedAt: serverTimestamp(),
      });
      showToast('রিপোর্ট নিষ্পত্তি করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${report.id}`);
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
      showToast('ড্যাশবোর্ড সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `creatorSettings/${scopeId}`);
    }
  };

  const handleUpdatePageRoles = async (
    page: Community,
    admins: string[],
    editors: string[],
  ) => {
    if (!currentUser || page.creatorId !== currentUser.uid) return;
    try {
      await updateDoc(doc(db, 'pages', page.id), {
        admins: Array.from(new Set(admins)).slice(0, 20),
        editors: Array.from(new Set(editors)).slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      showToast('পেজের অ্যাক্সেস ও রোল আপডেট করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pages/${page.id}`);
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
        `${currentUser.displayName} আপনাকে "${community.name}" ${
          targetType === 'page' ? 'পেজে' : 'গ্রুপে'
        } আমন্ত্রণ জানিয়েছেন`,
      );
      showToast(`${recipient.displayName}-কে আমন্ত্রণ পাঠানো হয়েছে!`);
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
      showToast(accept ? `"${invite.targetName}"-এ যোগ দিয়েছেন!` : 'আমন্ত্রণটি বাতিল করা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pageInvites/${invite.id}`);
    }
  };

  const handleSubmitSupportTicket = async (payload: {
    category: SupportTicketCategory;
    subject: string;
    message: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const ticketId = makeSafeId('tkt');
    try {
      await setDoc(doc(db, 'supportTickets', ticketId), {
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
      });
      showToast('আপনার সাপোর্ট টিকেট জমা হয়েছে!');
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
        `আপনার সাপোর্ট টিকেট "${ticket.subject}"-এ অ্যাডমিনের উত্তর এসেছে`,
      );
      showToast('সাপোর্ট টিকেট আপডেট করা হয়েছে।');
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
      showToast('ক্রিয়েটর মনিটাইজেশন ও নীতিমালা স্ট্যাটাস আপডেট হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `creatorSettings/${scopeId}`);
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
    } else if (item.type === 'page_invite' || item.type === 'support_reply') {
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
          'নিরাপত্তার কারণে অনুগ্রহ করে লগআউট করে পুনরায় লগইন করুন, তারপর অ্যাকাউন্ট মুছুন।',
        );
      }
      throw err;
    }
  };

  // Render Gate 1: Auth loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-6">
        <BrandMark className="w-12 h-12" />
        <p className="text-sm font-medium text-slate-600">বন্ধুমেলা চালু হচ্ছে...</p>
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
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-6">
        <BrandMark className="w-12 h-12" />
        <p className="text-sm font-medium text-slate-600">আপনার প্রোফাইল প্রস্তুত হচ্ছে...</p>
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

  const approvedAds = ads.filter((a) => a.status === 'approved');

  const renderHomeFeed = () => {
    const feedPosts = posts.filter((p) => !p.communityId);
    const feedNodes: React.ReactNode[] = [];
    let shortCursor = 0;
    let adCursor = 0;

    feedPosts.forEach((post, idx) => {
      feedNodes.push(
        <PostCard
          key={post.id}
          post={post}
          authorProfile={usersMap[post.authorId]}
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
          onOpenCommunity={openCommunityDetail}
          moderationRules={
            post.authorId === currentUser.uid
              ? creatorSettingsMap[currentUser.uid]?.moderation
              : undefined
          }
          topFanIds={creatorSettingsMap[post.authorId]?.fanTools.topFanIds}
        />,
      );

      if ((idx + 1) % 2 === 0 && shortCursor < shorts.length) {
        const short = shorts[shortCursor++];
        feedNodes.push(
          <FeedShortCard
            key={`feed-short-${short.id}`}
            short={short}
            liked={Boolean(likedShortIds[short.id])}
            canDelete={short.authorId === currentUser.uid || isAdmin}
            onToggleLike={() => handleToggleShortLike(short)}
            onOpenComments={() => openFeedShortComments(short)}
            onShare={() => handleShareShort(short)}
            onDelete={() => handleDeleteShort(short)}
            onOpenProfile={openProfile}
            onOpenShortsTab={() => navigateTab('shorts')}
          />,
        );
      }

      if ((idx + 1) % 4 === 0 && adCursor < approvedAds.length) {
        const ad = approvedAds[adCursor++];
        feedNodes.push(
          <SponsoredAdCard
            key={`feed-ad-${ad.id}`}
            ad={ad}
            onAdClick={handleClickAd}
            onOpenProfile={openProfile}
          />,
        );
      }
    });

    while (shortCursor < shorts.length) {
      const short = shorts[shortCursor++];
      feedNodes.push(
        <FeedShortCard
          key={`feed-short-${short.id}`}
          short={short}
          liked={Boolean(likedShortIds[short.id])}
          canDelete={short.authorId === currentUser.uid || isAdmin}
          onToggleLike={() => handleToggleShortLike(short)}
          onOpenComments={() => openFeedShortComments(short)}
          onShare={() => handleShareShort(short)}
          onDelete={() => handleDeleteShort(short)}
          onOpenProfile={openProfile}
          onOpenShortsTab={() => navigateTab('shorts')}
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
        />,
      );
    }

    return (
      <div className="space-y-4">
        {announcements.map((ann) => (
          <section
            key={ann.id}
            className="bg-blue-600 text-white rounded-2xl p-4 sm:p-5 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-100">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>ঘোষণা · {ann.authorName}</span>
            </div>
            <h2 className="font-display text-lg font-bold leading-snug">{ann.title}</h2>
            <p className="text-sm text-blue-50 leading-relaxed">{ann.body}</p>
          </section>
        ))}

        <ComposeView
          currentUser={currentUser}
          onCreatePost={(payload) => handleCreatePost(payload)}
          compact
        />

        {feedNodes}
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

  const bottomItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'friends', label: 'বন্ধুরা', icon: Users, badge: pendingRequestCount },
    { id: 'compose', label: 'পোস্ট করুন', icon: PlusSquare },
    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell, badge: unreadNotifCount },
    { id: 'menu', label: 'মেনু', icon: Menu },
  ];

  const desktopRailItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'creator-dashboard', label: 'ক্রিয়েটর ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'friends', label: 'বন্ধুরা', icon: Users, badge: pendingRequestCount },
    { id: 'shorts', label: 'শর্টস', icon: Film },
    { id: 'marketplace', label: 'মার্কেটপ্লেস', icon: ShoppingBag },
    { id: 'pages', label: 'পেজ', icon: FileText },
    { id: 'groups', label: 'গ্রুপ', icon: Users },
    { id: 'ads', label: 'অ্যাডস ম্যানেজার', icon: Megaphone },
    { id: 'compose', label: 'পোস্ট করুন', icon: PlusSquare },
    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell, badge: unreadNotifCount },
  ];

  const mobileQuickTabs: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'creator-dashboard', label: 'ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'shorts', label: 'শর্টস', icon: Film },
    { id: 'marketplace', label: 'মার্কেটপ্লেস', icon: ShoppingBag },
    { id: 'pages', label: 'পেজ', icon: FileText },
    { id: 'groups', label: 'গ্রুপ', icon: Users },
    { id: 'ads', label: 'অ্যাডস', icon: Megaphone },
  ];

  const communitySharedProps = {
    currentUser,
    isAdmin,
    posts,
    usersMap,
    myReactions,
    commentsByPost: mergedCommentsByPost,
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
    onOpenCommunity: openCommunityDetail,
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 lg:pb-8">
      {/* Compact Sticky Top Bar (48px height on mobile) */}
      <header className="sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <BrandMark className="w-7 h-7" />
            <span className="font-display text-xl font-bold text-blue-700 tracking-tight whitespace-nowrap">
              বন্ধুমেলা
            </span>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/search"
              aria-label="অনুসন্ধান"
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <Search className="w-5 h-5" />
            </Link>

            <Link
              to="/notifications"
              aria-label="নোটিফিকেশন"
              className="relative min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center transition-colors lg:hidden"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {toBanglaDigits(unreadNotifCount)}
                </span>
              )}
            </Link>

            <Link
              to="/chat"
              aria-label="ব্যক্তিগত বার্তা"
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                aria-label="অ্যাডমিন প্যানেল"
                className="hidden sm:flex min-h-[38px] px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 items-center gap-1.5 whitespace-nowrap"
              >
                <Shield className="w-4 h-4" />
                <span>অ্যাডমিন</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Desktop 3-Column / Mobile Single-Column Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-3 sm:pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-16 space-y-3">
          <Link
            to={getProfilePath(currentUser, users)}
            className="w-full bg-white rounded-2xl border border-slate-200/80 p-3.5 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
          >
            <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {currentUser.displayName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {currentUser.city || 'আমার প্রোফাইল'}
              </p>
            </div>
          </Link>

          <nav className="bg-white rounded-2xl border border-slate-200/80 p-2 space-y-1">
            {desktopRailItems.map((item) => {
              const Icon = item.icon;
              const isActive = isRouteActive(item.id);
              return (
                <Link
                  key={item.id}
                  to={TAB_TO_PATH[item.id]}
                  className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="text-xs font-bold text-blue-600 tabular-nums">
                      {toBanglaDigits(item.badge)}
                    </span>
                  ) : null}
                </Link>
              );
            })}

            <Link
              to="/chat"
              className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                isChatRouteActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>ব্যক্তিগত বার্তা</span>
            </Link>

            <Link
              to="/menu"
              className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                isRouteActive('menu')
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Menu className="w-4 h-4" />
              <span>মেনু ও সেটিংস</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  isAdminRouteActive
                    ? 'bg-blue-600 text-white'
                    : 'text-blue-700 hover:bg-blue-50'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>অ্যাডমিন প্যানেল</span>
              </Link>
            )}
          </nav>
        </aside>

        {/* Main Center Feed Column */}
        <main className="lg:col-span-6 min-w-0 space-y-3">
          {/* Mobile Horizontal Quick Feature Navigation Strip (non-sticky to protect viewport budget) */}
          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
            {mobileQuickTabs.map((item) => {
              const Icon = item.icon;
              const isActive = isRouteActive(item.id);
              return (
                <Link
                  key={item.id}
                  to={TAB_TO_PATH[item.id]}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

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
                  usersMap={usersMap}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  creatorSettingsMap={creatorSettingsMap}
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
                  onOpenCommunity={openCommunityDetail}
                  onOpenCreatorDashboard={() => navigateTab('creator-dashboard')}
                />
              }
            />

            <Route
              path="/post/:postId"
              element={
                <PostDetailsRoute
                  posts={posts}
                  myOwnPostsAndDrafts={myOwnPostsAndDrafts}
                  localSamplePosts={localSamplePosts}
                  usersMap={usersMap}
                  blockedIds={blockedIds}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
                  creatorSettingsMap={creatorSettingsMap}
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
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  onCreateShort={handleCreateShort}
                  onToggleLike={handleToggleShortLike}
                  onLoadComments={handleLoadShortComments}
                  onAddComment={handleAddShortComment}
                  onDeleteShort={handleDeleteShort}
                  onShareShort={handleShareShort}
                  onOpenProfile={openProfile}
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
                  myPosts={dbPosts.filter((p) => p.authorId === currentUser.uid)}
                  myPages={pages.filter((p) => p.creatorId === currentUser.uid)}
                  myGroups={groups.filter((g) => g.creatorId === currentUser.uid)}
                  myProducts={marketplaceItems.filter((m) => m.sellerId === currentUser.uid)}
                  adPackages={adPackages}
                  adPackagesLoading={adPackagesLoading}
                  paymentConfig={paymentConfig}
                  loading={adsLoading}
                  onCreateAd={handleCreateAd}
                  onDeleteAd={handleDeleteAd}
                />
              }
            />

            <Route
              path="/compose"
              element={
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <h2 className="text-lg font-bold text-slate-900">নতুন পোস্ট তৈরি করুন</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      আপনার লেখা, পছন্দের ছবি বা ওয়েব লিঙ্ক বন্ধুদের সাথে শেয়ার করুন
                    </p>
                  </div>
                  <ComposeView
                    currentUser={currentUser}
                    onCreatePost={(payload) => handleCreatePost(payload)}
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
                  onSaveCreatorSettings={handleSaveCreatorSettings}
                  onUpdatePageRoles={handleUpdatePageRoles}
                  onSendInvite={handleSendInvite}
                  onRespondInvite={handleRespondInvite}
                  onUpdatePostMeta={handleUpdatePostMeta}
                  onDeletePost={handleDeletePost}
                  onDeleteShort={handleDeleteShort}
                  onSubmitSupportTicket={handleSubmitSupportTicket}
                  onOpenAdsManager={() => navigateTab('ads')}
                  onOpenCompose={() => navigateTab('compose')}
                  onOpenShorts={() => navigateTab('shorts')}
                  onOpenPages={() => navigateTab('pages')}
                  onOpenProfile={openProfile}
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
                  onOpenProfile={() => openProfile(currentUser.uid)}
                  onOpenCreatorDashboard={() => navigateTab('creator-dashboard')}
                  onOpenPages={() => navigateTab('pages')}
                  onOpenGroups={() => navigateTab('groups')}
                  onOpenMarketplace={() => navigateTab('marketplace')}
                  onOpenAds={() => navigateTab('ads')}
                  onOpenShorts={() => navigateTab('shorts')}
                  onOpenChat={() => openChat()}
                  onOpenSearch={() => navigate('/search')}
                  onOpenAdmin={() => navigate('/admin')}
                  onUnblockUser={handleUnblockUser}
                  onDeleteAccount={handleDeleteAccount}
                  onSignOut={() => signOut(auth)}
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
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  users={users}
                  posts={posts}
                  usersMap={usersMap}
                  blockedIds={blockedIds}
                  myReactions={myReactions}
                  commentsByPost={mergedCommentsByPost}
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
                  onOpenCommunity={openCommunityDetail}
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
                    isSeeded={isSeeded}
                    onBack={() => navigate('/')}
                    onSeedSampleData={handleSeedSampleData}
                    onPublishAnnouncement={handlePublishAnnouncement}
                    onDeleteAnnouncement={handleDeleteAnnouncement}
                    onToggleBlockUser={handleAdminToggleBlockUser}
                    onDeleteUser={handleAdminDeleteUser}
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
                    supportTickets={supportTickets}
                    creatorSettingsMap={creatorSettingsMap}
                    onReplySupportTicket={handleAdminReplyTicket}
                    onUpdateCreatorStatus={handleAdminUpdateCreatorStatus}
                  />
                ) : (
                  renderHomeFeed()
                )
              }
            />

            <Route path="*" element={renderHomeFeed()} />
          </Routes>
        </main>

        {/* Desktop Right Sidebar: Quick Contacts & Chat */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-16 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">সদস্যদের সাথে চ্যাট</h3>
              <Link to="/chat" className="text-xs font-semibold text-blue-600 hover:underline">
                সব দেখুন
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {users
                .filter((u) => u.uid !== currentUser.uid && !u.isBlocked && !blockedIds.has(u.uid))
                .slice(0, 6)
                .map((u) => (
                  <div
                    key={u.uid}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <Link
                      to={getProfilePath(u, users)}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:text-blue-700"
                    >
                      <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {u.displayName}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {u.city || 'সদস্য'}
                        </p>
                      </div>
                    </Link>
                    <Link
                      to={`/chat/${encodeURIComponent(u.uid)}`}
                      aria-label={`${u.displayName}-কে বার্তা পাঠান`}
                      className="min-w-[36px] min-h-[36px] rounded-xl text-blue-600 hover:bg-blue-50 flex items-center justify-center shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </Link>
                  </div>
                ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Fixed Bottom Navigation (56px height on mobile) */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pb-safe"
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
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {toBanglaDigits(item.badge)}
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

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-18 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <BondhumelaApp />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
