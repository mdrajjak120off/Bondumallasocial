import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  Bell,
  Film,
  Home,
  Layers,
  Megaphone,
  Menu,
  MessageCircle,
  PlusSquare,
  Search,
  Shield,
  Users,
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
import { getPairId, makeSafeId, toBanglaDigits } from './lib/bangla';
import {
  SAMPLE_ANNOUNCEMENT,
  SAMPLE_COMMENTS,
  SAMPLE_POSTS,
  SAMPLE_USERS,
} from './data/sampleData';
import {
  Announcement,
  CommentItem,
  Community,
  Friendship,
  LIMITS,
  NavTab,
  NotificationItem,
  Post,
  ReactionType,
  ReportItem,
  ShortComment,
  ShortVideo,
  SubView,
  UserBlock,
  UserProfile,
} from './types/social';
import { BrandMark, UserAvatar } from './components/Avatar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthView } from './components/AuthView';
import { ComposePostPayload, ComposeView } from './components/ComposeView';
import { PostCard } from './components/PostCard';
import { FriendsView } from './components/FriendsView';
import { ChatView } from './components/ChatView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { SearchView } from './components/SearchView';
import { AdminPanel } from './components/AdminPanel';
import { MenuView } from './components/MenuView';
import { ReportModal } from './components/ReportModal';
import { ShareModal } from './components/ShareModal';
import { CommunitiesView } from './components/CommunitiesView';
import { ShortsView } from './components/ShortsView';

function BondhumelaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSeeded, setIsSeeded] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [subView, setSubView] = useState<SubView>({ type: 'tab' });

  const [dbUsers, setDbUsers] = useState<UserProfile[]>([]);
  const [dbPosts, setDbPosts] = useState<Post[]>([]);
  const [dbAnnouncements, setDbAnnouncements] = useState<Announcement[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserBlock[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);

  const [communities, setCommunities] = useState<Community[]>([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [shorts, setShorts] = useState<ShortVideo[]>([]);
  const [shortsLoading, setShortsLoading] = useState(true);
  const [likedShortIds, setLikedShortIds] = useState<Record<string, boolean>>({});
  const [commentsByShort, setCommentsByShort] = useState<Record<string, ShortComment[]>>({});

  const [myReactions, setMyReactions] = useState<Record<string, ReactionType>>({});
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>({});
  const [localSamplePosts, setLocalSamplePosts] = useState<Post[]>(SAMPLE_POSTS);
  const [localSampleComments, setLocalSampleComments] =
    useState<Record<string, CommentItem[]>>(SAMPLE_COMMENTS);

  const [shareTarget, setShareTarget] = useState<Post | null>(null);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('post');
  });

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
        const list: UserProfile[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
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
        });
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
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              authorName: String(data.authorName || ''),
              authorPhoto: String(data.authorPhoto || ''),
              text: String(data.text || ''),
              photoUrl: String(data.photoUrl || ''),
              visibility: 'public' as const,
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
              linkUrl: String(data.linkUrl || ''),
              linkType: (data.linkType || '') as Post['linkType'],
              isSample: Boolean(data.isSample),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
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

  // Communities & Shorts listeners
  useEffect(() => {
    if (!verifiedUid) return;

    setCommunitiesLoading(true);
    const commQ = query(
      collection(db, 'communities'),
      where('type', 'in', ['page', 'group']),
      limit(60),
    );
    const unsubComm = onSnapshot(
      commQ,
      (snap) => {
        const list: Community[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              type: (data.type === 'group' ? 'group' : 'page') as 'page' | 'group',
              category: String(data.category || 'অন্যান্য'),
              description: String(data.description || ''),
              coverUrl: String(data.coverUrl || ''),
              creatorId: String(data.creatorId || ''),
              creatorName: String(data.creatorName || ''),
              members: Array.isArray(data.members) ? (data.members as string[]) : [],
              memberCount: Number(data.memberCount || 0),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCommunities(list);
        setCommunitiesLoading(false);
      },
      (err) => {
        setCommunitiesLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'communities');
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

    return () => {
      unsubComm();
      unsubShorts();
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

  // Deep-link ?post={postId} highlight scroll
  useEffect(() => {
    if (!highlightedPostId || !currentUser) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(`post-${highlightedPostId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [highlightedPostId, currentUser, dbPosts.length]);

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
    community?: { id: string; name: string },
  ) => {
    if (!currentUser || currentUser.isBlocked) return;
    const postId = makeSafeId('post');
    try {
      const docBody: Record<string, unknown> = {
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoUrl,
        text: payload.text.slice(0, LIMITS.POST_TEXT_MAX),
        photoUrl: payload.photoUrl.slice(0, LIMITS.PHOTO_MAX),
        visibility: 'public',
        likeCount: 0,
        loveCount: 0,
        hahaCount: 0,
        wowCount: 0,
        sadCount: 0,
        commentCount: 0,
        shareCount: 0,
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
      }

      await setDoc(doc(db, 'posts', postId), docBody);
      showToast('আপনার পোস্টটি প্রকাশিত হয়েছে।');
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

  const handleCopyPostLink = async (post: Post) => {
    const shareUrl = `${window.location.origin}/?post=${post.id}`;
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

    const inFirestore = dbPosts.some((p) => p.id === post.id);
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

  // Pages & Groups Handlers
  const handleCreateCommunity = async (payload: {
    name: string;
    type: 'page' | 'group';
    category: string;
    description: string;
    coverUrl: string;
  }) => {
    if (!currentUser || currentUser.isBlocked) return;
    const communityId = makeSafeId('comm');
    try {
      await setDoc(doc(db, 'communities', communityId), {
        name: payload.name.slice(0, LIMITS.COMMUNITY_NAME_MAX),
        type: payload.type,
        category: payload.category.slice(0, LIMITS.COMMUNITY_CATEGORY_MAX),
        description: payload.description.slice(0, LIMITS.COMMUNITY_DESC_MAX),
        coverUrl: payload.coverUrl.slice(0, LIMITS.PHOTO_MAX),
        creatorId: currentUser.uid,
        creatorName: currentUser.displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        members: [currentUser.uid],
        memberCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        payload.type === 'page'
          ? 'নতুন পেজ সফলভাবে তৈরি হয়েছে!'
          : 'নতুন গ্রুপ সফলভাবে তৈরি হয়েছে!',
      );
      setSubView({ type: 'community-detail', communityId });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `communities/${communityId}`);
    }
  };

  const handleToggleJoinCommunity = async (community: Community) => {
    if (!currentUser || currentUser.isBlocked) return;
    if (community.creatorId === currentUser.uid) return;
    const isMember = community.members.includes(currentUser.uid);
    const nextMembers = isMember
      ? community.members.filter((id) => id !== currentUser.uid)
      : Array.from(new Set([...community.members, currentUser.uid]));
    if (nextMembers.length === 0) return;

    try {
      await updateDoc(doc(db, 'communities', community.id), {
        members: nextMembers,
        memberCount: increment(isMember ? -1 : 1),
        updatedAt: serverTimestamp(),
      });
      showToast(
        community.type === 'page'
          ? isMember
            ? 'পেজ আনফলো করা হয়েছে।'
            : 'পেজ ফলো করা হয়েছে!'
          : isMember
            ? 'গ্রুপ থেকে প্রস্থান করেছেন।'
            : 'গ্রুপে যোগ দিয়েছেন!',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `communities/${community.id}`);
    }
  };

  const handleDeleteCommunity = async (community: Community) => {
    if (!currentUser) return;
    if (community.creatorId !== currentUser.uid && !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'communities', community.id));
      showToast('পেজ বা গ্রুপ মুছে ফেলা হয়েছে।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `communities/${community.id}`);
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

  const handleDeletePost = async (post: Post) => {
    if (!currentUser) return;
    if (post.authorId !== currentUser.uid && !isAdmin) return;

    const inFirestore = dbPosts.some((p) => p.id === post.id);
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

    const inFirestore = dbPosts.some((p) => p.id === post.id);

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
    const inFirestore = dbPosts.some((p) => p.id === postId);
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
    const inFirestore = dbPosts.some((p) => p.id === post.id);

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
    const inFirestore = dbPosts.some((p) => p.id === postId);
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

    const inFirestore = dbPosts.some((p) => p.id === post.id);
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
      if (subView.type === 'profile' && subView.userId === targetUid) {
        setSubView({ type: 'tab' });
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

  const handleClickNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await updateDoc(doc(db, 'notifications', item.id), { read: true });
      } catch {
        // non-blocking
      }
    }
    if (item.type === 'friend_request' || item.type === 'friend_accept') {
      setSubView({ type: 'tab' });
      setActiveTab('friends');
    } else if (item.postId) {
      setSubView({ type: 'tab' });
      setActiveTab('home');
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
    setActiveTab(tab);
    setSubView({ type: 'tab' });
  };

  const renderMainContent = () => {
    if (subView.type === 'profile') {
      const targetProfile = usersMap[subView.userId] || currentUser;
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
          commentsByPost={mergedCommentsByPost}
          onBack={() => setSubView({ type: 'tab' })}
          onUpdateProfile={handleUpdateProfile}
          onSendRequest={handleSendFriendRequest}
          onAcceptRequest={handleAcceptFriendRequest}
          onRemoveFriendship={handleRemoveFriendship}
          onOpenChat={(uid) => setSubView({ type: 'chat-room', otherUserId: uid })}
          onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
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
          onOpenCommunity={(communityId) =>
            setSubView({ type: 'community-detail', communityId })
          }
        />
      );
    }

    if (subView.type === 'communities' || subView.type === 'community-detail') {
      return (
        <CommunitiesView
          communities={communities}
          loading={communitiesLoading}
          selectedCommunityId={
            subView.type === 'community-detail' ? subView.communityId : null
          }
          currentUser={currentUser}
          isAdmin={isAdmin}
          posts={posts}
          usersMap={usersMap}
          myReactions={myReactions}
          commentsByPost={mergedCommentsByPost}
          onSelectCommunity={(communityId) =>
            setSubView(
              communityId
                ? { type: 'community-detail', communityId }
                : { type: 'communities' },
            )
          }
          onCreateCommunity={handleCreateCommunity}
          onToggleJoinCommunity={handleToggleJoinCommunity}
          onDeleteCommunity={handleDeleteCommunity}
          onCreateCommunityPost={(community, payload) =>
            handleCreatePost(payload, { id: community.id, name: community.name })
          }
          onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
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
        />
      );
    }

    if (subView.type === 'chat-list' || subView.type === 'chat-room') {
      return (
        <ChatView
          currentUser={currentUser}
          users={users}
          blockedIds={blockedIds}
          selectedOtherUserId={subView.type === 'chat-room' ? subView.otherUserId : null}
          onSelectThread={(uid) =>
            uid
              ? setSubView({ type: 'chat-room', otherUserId: uid })
              : setSubView({ type: 'chat-list' })
          }
          onBack={() => setSubView({ type: 'tab' })}
        />
      );
    }

    if (subView.type === 'search') {
      return (
        <SearchView
          initialQuery={subView.initialQuery}
          currentUser={currentUser}
          isAdmin={isAdmin}
          users={users}
          posts={posts}
          usersMap={usersMap}
          blockedIds={blockedIds}
          myReactions={myReactions}
          commentsByPost={mergedCommentsByPost}
          onBack={() => setSubView({ type: 'tab' })}
          onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
          onOpenChat={(uid) => setSubView({ type: 'chat-room', otherUserId: uid })}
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
          onOpenCommunity={(communityId) =>
            setSubView({ type: 'community-detail', communityId })
          }
        />
      );
    }

    if (subView.type === 'admin' && isAdmin) {
      return (
        <AdminPanel
          currentUser={currentUser}
          users={users}
          posts={posts}
          reports={reports}
          announcements={announcements}
          isSeeded={isSeeded}
          onBack={() => setSubView({ type: 'tab' })}
          onSeedSampleData={handleSeedSampleData}
          onPublishAnnouncement={handlePublishAnnouncement}
          onDeleteAnnouncement={handleDeleteAnnouncement}
          onToggleBlockUser={handleAdminToggleBlockUser}
          onDeletePost={handleDeletePost}
          onResolveReport={handleResolveReport}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-4">
            {/* Pinned Admin Announcements at top of feed */}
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

            {/* Quick Composer */}
            <ComposeView
              currentUser={currentUser}
              onCreatePost={(payload) => handleCreatePost(payload)}
              compact
            />

            {/* News Feed */}
            {posts
              .filter((p) => !p.communityId)
              .map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  authorProfile={usersMap[post.authorId]}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  myReaction={myReactions[post.id] || null}
                  comments={mergedCommentsByPost[post.id] || []}
                  onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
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
                  onOpenCommunity={(communityId) =>
                    setSubView({ type: 'community-detail', communityId })
                  }
                  highlighted={highlightedPostId === post.id}
                />
              ))}
          </div>
        );

      case 'friends':
        return (
          <FriendsView
            currentUser={currentUser}
            users={users}
            friendships={friendships}
            blockedIds={blockedIds}
            onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
            onOpenChat={(uid) => setSubView({ type: 'chat-room', otherUserId: uid })}
            onSendRequest={handleSendFriendRequest}
            onAcceptRequest={handleAcceptFriendRequest}
            onRemoveFriendship={handleRemoveFriendship}
          />
        );

      case 'shorts':
        return (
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
            onOpenProfile={(uid) => setSubView({ type: 'profile', userId: uid })}
          />
        );

      case 'compose':
        return (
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
        );

      case 'notifications':
        return (
          <NotificationsView
            notifications={notifications}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClickNotification={handleClickNotification}
          />
        );

      case 'menu':
        return (
          <MenuView
            currentUser={currentUser}
            isAdmin={isAdmin}
            blockedUsers={blockedUsers}
            onOpenProfile={() => setSubView({ type: 'profile', userId: currentUser.uid })}
            onOpenCommunities={() => setSubView({ type: 'communities' })}
            onOpenChat={() => setSubView({ type: 'chat-list' })}
            onOpenSearch={() => setSubView({ type: 'search' })}
            onOpenAdmin={() => setSubView({ type: 'admin' })}
            onUnblockUser={handleUnblockUser}
            onDeleteAccount={handleDeleteAccount}
            onSignOut={() => signOut(auth)}
          />
        );
    }
  };

  const bottomItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'friends', label: 'বন্ধুরা', icon: Users, badge: pendingRequestCount },
    { id: 'shorts', label: 'শর্টস', icon: Film },
    { id: 'compose', label: 'পোস্ট', icon: PlusSquare },
    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell, badge: unreadNotifCount },
    { id: 'menu', label: 'মেনু', icon: Menu },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 lg:pb-8">
      {/* Compact Sticky Top Bar (48px height on mobile) */}
      <header className="sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2 shrink-0"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-display text-xl font-bold text-blue-700 tracking-tight whitespace-nowrap">
              বন্ধুমেলা
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSubView({ type: 'search' })}
              aria-label="অনুসন্ধান"
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSubView({ type: 'communities' })}
              aria-label="পেজ ও গ্রুপ"
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors ${
                subView.type === 'communities' || subView.type === 'community-detail'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <Layers className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSubView({ type: 'chat-list' })}
              aria-label="ব্যক্তিগত বার্তা"
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setSubView({ type: 'admin' })}
                aria-label="অ্যাডমিন প্যানেল"
                className="hidden sm:flex min-h-[38px] px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 items-center gap-1.5 whitespace-nowrap"
              >
                <Shield className="w-4 h-4" />
                <span>অ্যাডমিন</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Desktop 3-Column / Mobile Single-Column Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-16 space-y-3">
          <button
            type="button"
            onClick={() => setSubView({ type: 'profile', userId: currentUser.uid })}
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
          </button>

          <nav className="bg-white rounded-2xl border border-slate-200/80 p-2 space-y-1">
            {bottomItems.map((item) => {
              const Icon = item.icon;
              const isActive = subView.type === 'tab' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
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
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSubView({ type: 'communities' })}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                subView.type === 'communities' || subView.type === 'community-detail'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>পেজ ও গ্রুপ</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView({ type: 'chat-list' })}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                subView.type === 'chat-list' || subView.type === 'chat-room'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>ব্যক্তিগত বার্তা</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setSubView({ type: 'admin' })}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  subView.type === 'admin'
                    ? 'bg-blue-600 text-white'
                    : 'text-blue-700 hover:bg-blue-50'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>অ্যাডমিন প্যানেল</span>
              </button>
            )}
          </nav>
        </aside>

        {/* Main Center Feed Column */}
        <main className="lg:col-span-6 min-w-0">{renderMainContent()}</main>

        {/* Desktop Right Sidebar: Quick Contacts & Chat */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-16 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">সদস্যদের সাথে চ্যাট</h3>
              <button
                type="button"
                onClick={() => setSubView({ type: 'chat-list' })}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                সব দেখুন
              </button>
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
                    <button
                      type="button"
                      onClick={() => setSubView({ type: 'profile', userId: u.uid })}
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
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubView({ type: 'chat-room', otherUserId: u.uid })}
                      aria-label={`${u.displayName}-কে বার্তা পাঠান`}
                      className="min-w-[36px] min-h-[36px] rounded-xl text-blue-600 hover:bg-blue-50 flex items-center justify-center shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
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
        <div className="grid grid-cols-6 items-center h-14 max-w-xl mx-auto">
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const active = subView.type === 'tab' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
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
              </button>
            );
          })}
        </div>
      </nav>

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
      <BondhumelaApp />
    </ErrorBoundary>
  );
}
