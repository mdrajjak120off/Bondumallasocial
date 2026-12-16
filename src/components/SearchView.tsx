import React, { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { CommentItem, Post, ReactionType, UserProfile } from '../types/social';
import { toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';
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
  onBack: () => void;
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
  onBlockUser: (uid: string, name: string) => Promise<void>;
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
  onBack,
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
}: SearchViewProps) {
  const [queryText, setQueryText] = useState(initialQuery);
  const q = queryText.trim().toLowerCase();

  const matchedUsers = users.filter((u) => {
    if (blockedIds.has(u.uid) || u.isBlocked) return false;
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.bio.toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q)
    );
  });

  const matchedPosts = posts.filter((p) => {
    if (blockedIds.has(p.authorId)) return false;
    if (!q) return true;
    return (
      p.text.toLowerCase().includes(q) ||
      p.authorName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="ফিরে যান"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="সদস্য বা পোস্ট খুঁজুন..."
              autoFocus
              className="w-full min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
        </div>
        <p className="text-xs text-slate-500 tabular-nums px-1">
          {toBanglaDigits(matchedUsers.length)} জন সদস্য · {toBanglaDigits(matchedPosts.length)}টি পোস্ট পাওয়া গেছে
        </p>
      </div>

      {/* Matched People */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">সদস্যবৃন্দ</h3>
        {matchedUsers.length === 0 ? (
          <p className="text-sm text-slate-500">কোনো সদস্য খুঁজে পাওয়া যায়নি।</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {matchedUsers.slice(0, 10).map((u) => (
              <button
                key={u.uid}
                type="button"
                onClick={() => onOpenProfile(u.uid)}
                className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors"
              >
                <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.displayName}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {u.city ? `${u.city} · ` : ''}
                    {u.bio || 'বন্ধুমেলা সদস্য'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Matched Posts */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700 px-1">পোস্টের ফলাফল</h3>
        {matchedPosts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
            আপনার অনুসন্ধানের সাথে মিলে এমন কোনো পোস্ট পাওয়া যায়নি।
          </div>
        ) : (
          matchedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              authorProfile={usersMap[post.authorId]}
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
            />
          ))
        )}
      </div>
    </div>
  );
}
