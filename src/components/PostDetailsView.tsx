import React from 'react';
import { ArrowLeft, FileWarning } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AdCampaign,
  CommentItem,
  ModerationRuleSettings,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { PostCard } from './PostCard';
import { useLanguage } from '../lib/i18n';

interface PostDetailsViewProps {
  post: Post | null;
  loading: boolean;
  authorProfile?: UserProfile;
  usersMap?: Record<string, UserProfile>;
  currentUser: UserProfile;
  isAdmin: boolean;
  canModerate?: boolean;
  myReaction: ReactionType | null;
  comments: CommentItem[];
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
  hideReactionCounts?: boolean;
  sponsoredAd?: AdCampaign | null;
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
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
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
}

export function PostDetailsView({
  post,
  loading,
  authorProfile,
  usersMap,
  currentUser,
  isAdmin,
  canModerate = false,
  myReaction,
  comments,
  moderationRules,
  topFanIds,
  hideReactionCounts = false,
  sponsoredAd,
  onAdEvent,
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
}: PostDetailsViewProps) {
  const { t } = useLanguage();
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back')}</span>
        </Link>
        <span className="text-xs font-medium text-slate-400">{t('viewDetailsBtn')}</span>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('loading')}
        </div>
      ) : !post ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3">
          <FileWarning className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t('noSearchResults')}</h2>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            {t('navHome')}
          </Link>
        </div>
      ) : (
        <PostCard
          post={post}
          authorProfile={authorProfile}
          usersMap={usersMap}
          currentUser={currentUser}
          isAdmin={isAdmin}
          canModerate={canModerate}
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
          onOpenLikesList={onOpenLikesList}
          onViewPost={onViewPost}
          onOpenCommunity={onOpenCommunity}
          highlighted
          moderationRules={moderationRules}
          topFanIds={topFanIds}
          hideReactionCounts={hideReactionCounts}
          sponsoredAd={sponsoredAd}
          onAdEvent={onAdEvent}
        />
      )}
    </div>
  );
}
