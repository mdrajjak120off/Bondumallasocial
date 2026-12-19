import React from 'react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import {
  CommentItem,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { PostCard } from './PostCard';

interface SavedPostsViewProps {
  savedPosts: Post[];
  savedPostIds: Set<string>;
  currentUser: UserProfile;
  isAdmin: boolean;
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  hideReactionCounts?: boolean;
  onBack: () => void;
  onToggleSave: (postId: string) => void;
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
  onShare: (post: Post) => void;
  onOpenLikesList?: (post: Post) => void;
  onViewPost?: (post: Post) => void;
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
}

export function SavedPostsView({
  savedPosts,
  savedPostIds,
  currentUser,
  isAdmin,
  usersMap,
  myReactions,
  commentsByPost,
  hideReactionCounts = false,
  onBack,
  onToggleSave,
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
}: SavedPostsViewProps) {
  const { language, formatNumber } = useLanguage();
  const isBn = language === 'bn';

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#142338] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1b2f4b] flex items-center justify-center shrink-0"
            aria-label={isBn ? 'পিছনে যান' : 'Go back'}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-purple-500 shrink-0" />
              <span>{isBn ? 'সেভ করা পোস্ট' : 'Saved Posts'}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {isBn
                ? `মোট ${formatNumber(savedPosts.length)}টি সেভ করা পোস্ট`
                : `${formatNumber(savedPosts.length)} saved item(s)`}
            </p>
          </div>
        </div>
      </div>

      {savedPosts.length === 0 ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-dashed border-slate-300 dark:border-[#243652] p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {isBn ? 'এখনো কোনো পোস্ট সেভ করা হয়নি' : 'No saved posts yet'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            {isBn
              ? 'যেকোনো পোস্টের মেনু (...) থেকে "সেভ করুন" অপশনে ক্লিক করলে সেটি এখানে জমা থাকবে।'
              : 'Tap the menu (...) on any post and select "Save post" to bookmark it here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              authorProfile={usersMap[post.authorId]}
              usersMap={usersMap}
              currentUser={currentUser}
              isAdmin={isAdmin}
              myReaction={myReactions[post.id] || null}
              comments={commentsByPost[post.id] || []}
              isSaved={savedPostIds.has(post.id)}
              onToggleSave={onToggleSave}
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
              hideReactionCounts={hideReactionCounts}
            />
          ))}
        </div>
      )}
    </div>
  );
}
