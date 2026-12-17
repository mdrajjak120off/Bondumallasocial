import React from 'react';
import { ArrowLeft, FileWarning } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CommentItem,
  ModerationRuleSettings,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { PostCard } from './PostCard';

interface PostDetailsViewProps {
  post: Post | null;
  loading: boolean;
  authorProfile?: UserProfile;
  currentUser: UserProfile;
  isAdmin: boolean;
  myReaction: ReactionType | null;
  comments: CommentItem[];
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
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
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
}

export function PostDetailsView({
  post,
  loading,
  authorProfile,
  currentUser,
  isAdmin,
  myReaction,
  comments,
  moderationRules,
  topFanIds,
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
}: PostDetailsViewProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-700 transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ফিডে ফিরে যান</span>
        </Link>
        <span className="text-xs font-medium text-slate-400">পোস্টের বিস্তারিত</span>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
          পোস্ট লোড হচ্ছে...
        </div>
      ) : !post ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
          <FileWarning className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">পোস্টটি পাওয়া যায়নি</h2>
            <p className="text-xs text-slate-500">
              পোস্টটি মুছে ফেলা হয়েছে অথবা লিঙ্কটি সঠিক নয়।
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            হোম ফিডে ফিরে যান
          </Link>
        </div>
      ) : (
        <PostCard
          post={post}
          authorProfile={authorProfile}
          currentUser={currentUser}
          isAdmin={isAdmin}
          myReaction={myReaction}
          comments={comments}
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
          highlighted
          moderationRules={moderationRules}
          topFanIds={topFanIds}
        />
      )}
    </div>
  );
}
