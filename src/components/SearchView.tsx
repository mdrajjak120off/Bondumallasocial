import React, { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { ArrowLeft, MessageCircle, Search, X } from 'lucide-react';
import { db, tsToMs } from '../lib/firebase';
import { useLanguage } from '../lib/i18n';
import { CommentItem, Post, ReactionType, UserProfile } from '../types/social';
import { FollowButton, isUserActive, UserAvatar, UserBadges } from './Avatar';
import { PostCard } from './PostCard';

interface SearchViewProps {
  initialQuery?: string;
  currentUser: UserProfile;
  isAdmin: boolean;
  users: UserProfile[];
  posts: Post[];
  usersMap: Record<string, UserProfile>;
  blockedIds: Set<string>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  hideReactionCounts?: boolean;
  onBack: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenChat: (uid: string) => void;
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
  onBlockUser: (uid: string, name: string) => Promise<void>;
  onShare: (post: Post) => void;
  onOpenLikesList?: (post: Post) => void;
  onViewPost?: (post: Post) => void;
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
  followingIds?: Set<string>;
  onToggleFollow?: (targetUser: UserProfile) => Promise<void>;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function SearchView({
  initialQuery = '',
  currentUser,
  isAdmin,
  users,
  posts,
  usersMap,
  blockedIds,
  myReactions,
  commentsByPost,
  hideReactionCounts = false,
  onBack,
  onOpenProfile,
  onOpenChat,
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
  followingIds,
  onToggleFollow,
}: SearchViewProps) {
  const { t, formatNumber } = useLanguage();
  const [queryText, setQueryText] = useState(initialQuery);
  const [remoteUsers, setRemoteUsers] = useState<UserProfile[]>([]);
  const [remotePosts, setRemotePosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');

  // Fetch fresh users & posts from Firestore using single-field where queries (no composite index needed)
  useEffect(() => {
    let active = true;
    async function fetchSearchPool() {
      setLoading(true);
      setSearchError('');
      try {
        const [usersSnap, postsSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'users'),
              where('isBlocked', '==', false),
              limit(80),
            ),
          ),
          getDocs(
            query(
              collection(db, 'posts'),
              where('visibility', '==', 'public'),
              limit(80),
            ),
          ),
        ]);

        if (!active) return;

        const fetchedUsers: UserProfile[] = usersSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              displayName: String(data.displayName || t('memberLabel')),
              nameLower: String(data.nameLower || data.displayName || '').toLowerCase(),
              bio: String(data.bio || ''),
              city: String(data.city || ''),
              photoUrl: String(data.photoUrl || ''),
              coverUrl: String(data.coverUrl || ''),
              isBlocked: Boolean(data.isBlocked),
              isSample: Boolean(data.isSample),
              isVerified: Boolean(data.isVerified),
              isModerator: Boolean(data.isModerator),
              isPopular: Boolean(data.isPopular),
              role: (data.role || 'user') as UserProfile['role'],
              isOnline: Boolean(data.isOnline),
              lastSeenMs: tsToMs(data.lastSeen),
              followersCount: Number(data.followersCount || 0),
              followingCount: Number(data.followingCount || 0),
              monetizationStatus: (data.monetizationStatus || 'none') as UserProfile['monetizationStatus'],
              isProfileLocked: Boolean(data.isProfileLocked),
              settings: (data.settings || undefined) as UserProfile['settings'],
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .filter((u) => !u.isSample);

        const fetchedPosts: Post[] = postsSnap.docs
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
              viewCount: Number(data.viewCount || 0),
              mentions: Array.isArray(data.mentions) ? data.mentions.map(String) : [],
              sharedPost: data.sharedPost || null,
              communityId: String(data.communityId || ''),
              communityName: String(data.communityName || ''),
              communityType: (data.communityType || '') as Post['communityType'],
              linkUrl: String(data.linkUrl || ''),
              linkType: (data.linkType || '') as Post['linkType'],
              isBranded: Boolean(data.isBranded),
              brandPartnerName: String(data.brandPartnerName || ''),
              isSample: Boolean(data.isSample),
              createdAtMs: tsToMs(data.createdAt),
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .filter((p) => !p.isSample);

        setRemoteUsers(fetchedUsers);
        setRemotePosts(fetchedPosts);
      } catch {
        if (active) {
          setSearchError(t('searchPoolError'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchSearchPool();
    return () => {
      active = false;
    };
  }, [t]);

  const mergedUsers = useMemo(() => {
    const map = new Map<string, UserProfile>();
    users.forEach((u) => map.set(u.uid, u));
    remoteUsers.forEach((u) => map.set(u.uid, u));
    return Array.from(map.values());
  }, [users, remoteUsers]);

  const mergedUsersMap = useMemo(() => {
    const record: Record<string, UserProfile> = { ...usersMap };
    remoteUsers.forEach((u) => {
      record[u.uid] = u;
    });
    return record;
  }, [usersMap, remoteUsers]);

  const mergedPosts = useMemo(() => {
    const map = new Map<string, Post>();
    posts.forEach((p) => map.set(p.id, p));
    remotePosts.forEach((p) => map.set(p.id, p));
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [posts, remotePosts]);

  const normalizedQ = normalizeText(queryText);

  const matchedUsers = useMemo(() => {
    return mergedUsers.filter((u) => {
      if (blockedIds.has(u.uid) || u.isBlocked) return false;
      if (!normalizedQ) return true;
      const haystack = normalizeText(
        `${u.displayName} ${u.nameLower || ''} ${u.bio || ''} ${u.city || ''}`,
      );
      return haystack.includes(normalizedQ);
    });
  }, [mergedUsers, blockedIds, normalizedQ]);

  const matchedPosts = useMemo(() => {
    return mergedPosts.filter((p) => {
      if (blockedIds.has(p.authorId)) return false;
      if (!normalizedQ) return true;
      const author = mergedUsersMap[p.authorId];
      const haystack = normalizeText(
        `${p.text || ''} ${p.authorName || ''} ${author?.displayName || ''} ${author?.nameLower || ''}`,
      );
      return haystack.includes(normalizedQ);
    });
  }, [mergedPosts, mergedUsersMap, blockedIds, normalizedQ]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label={t('back')}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={t('searchInputPlaceholder')}
              autoFocus
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-10 pr-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                aria-label={t('close')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums px-1">
          <span>
            {loading
              ? t('searchingLabel')
              : t('searchSummaryCount', {
                  users: formatNumber(matchedUsers.length),
                  posts: formatNumber(matchedPosts.length),
                })}
          </span>
          {!normalizedQ && !loading && (
            <span className="text-slate-400">{t('searchAllPoolHint')}</span>
          )}
        </div>

        {searchError && (
          <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
            {searchError}
          </p>
        )}
      </div>

      {/* Matched People */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('searchMembersSection')}</h3>
        {loading && matchedUsers.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-2">{t('searchMembersLoading')}</p>
        ) : matchedUsers.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
            {t('searchNoMembersMatch', { query: queryText.trim() })}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {matchedUsers.slice(0, 15).map((u) => (
              <div
                key={u.uid}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfile(u.uid)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-xl p-1.5 transition-colors"
                >
                  <UserAvatar
                    name={u.displayName}
                    photoUrl={u.photoUrl}
                    size="md"
                    online={isUserActive(u)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                      <span className="truncate">{u.displayName}</span>
                      <UserBadges user={u} size="xs" />
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {u.city ? `${u.city} · ` : ''}
                      {u.bio || t('bondhumelaMember')}
                    </p>
                  </div>
                </button>

                {u.uid !== currentUser.uid && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onToggleFollow && (
                      <FollowButton
                        isFollowing={Boolean(followingIds?.has(u.uid))}
                        compact
                        onToggle={() => onToggleFollow(u)}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenChat(u.uid)}
                      className="min-h-[34px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t('messageBtn')}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Matched Posts */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 px-1">{t('searchPostsSection')}</h3>
        {loading && matchedPosts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('searchPostsLoading')}
          </div>
        ) : matchedPosts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('searchNoPostsMatch')}
          </div>
        ) : (
          matchedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              authorProfile={mergedUsersMap[post.authorId]}
              usersMap={mergedUsersMap}
              currentUser={currentUser}
              isAdmin={isAdmin}
              canModerate={isAdmin}
              hideReactionCounts={hideReactionCounts}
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
            />
          ))
        )}
      </div>
    </div>
  );
}
