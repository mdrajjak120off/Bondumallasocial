import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  FileText,
  Layers,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CommentItem,
  Community,
  LIMITS,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl, toBanglaDigits, toSafeHttpUrl } from '../lib/bangla';
import { ComposePostPayload, ComposeView } from './ComposeView';
import { PostCard } from './PostCard';

const CATEGORIES = [
  'প্রযুক্তি ও শিক্ষা',
  'বিনোদন ও সংস্কৃতি',
  'ভ্রমণ ও প্রকৃতি',
  'ব্যবসা ও উদ্যোগ',
  'খেলাধুলা',
  'রান্না ও জীবনধারা',
  'সামাজিক ও স্বেচ্ছাসেবা',
  'অন্যান্য',
];

interface CommunitiesViewProps {
  communities: Community[];
  loading: boolean;
  selectedCommunityId: string | null;
  currentUser: UserProfile;
  isAdmin: boolean;
  posts: Post[];
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  onSelectCommunity: (communityId: string | null) => void;
  onCreateCommunity: (payload: {
    name: string;
    type: 'page' | 'group';
    category: string;
    description: string;
    coverUrl: string;
  }) => Promise<void>;
  onToggleJoinCommunity: (community: Community) => Promise<void>;
  onDeleteCommunity: (community: Community) => Promise<void>;
  onCreateCommunityPost: (community: Community, payload: ComposePostPayload) => Promise<void>;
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
}

export function CommunitiesView({
  communities,
  loading,
  selectedCommunityId,
  currentUser,
  isAdmin,
  posts,
  usersMap,
  myReactions,
  commentsByPost,
  onSelectCommunity,
  onCreateCommunity,
  onToggleJoinCommunity,
  onDeleteCommunity,
  onCreateCommunityPost,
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
}: CommunitiesViewProps) {
  const [filter, setFilter] = useState<'all' | 'page' | 'group' | 'mine'>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<'page' | 'group'>('page');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverUrlInput, setCoverUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const coverFileRef = useRef<HTMLInputElement>(null);

  const selectedCommunity = useMemo(
    () => (selectedCommunityId ? communities.find((c) => c.id === selectedCommunityId) || null : null),
    [communities, selectedCommunityId],
  );

  const filteredCommunities = useMemo(() => {
    return communities.filter((c) => {
      if (filter === 'page') return c.type === 'page';
      if (filter === 'group') return c.type === 'group';
      if (filter === 'mine') return c.members.includes(currentUser.uid);
      return true;
    });
  }, [communities, filter, currentUser.uid]);

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.65);
      setCoverUrl(compressed);
      setCoverUrlInput('');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'কভার ছবি প্রসেস করা যায়নি।');
    } finally {
      if (coverFileRef.current) coverFileRef.current.value = '';
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, LIMITS.COMMUNITY_NAME_MAX);
    const cleanDesc = description.trim().slice(0, LIMITS.COMMUNITY_DESC_MAX);
    if (!cleanName) {
      setFormError('পেজ বা গ্রুপের নাম লিখুন।');
      return;
    }
    let resolvedCover = coverUrl;
    if (!resolvedCover && coverUrlInput.trim()) {
      const safe = toSafeHttpUrl(coverUrlInput);
      if (!safe) {
        setFormError('সঠিক কভার ছবির ওয়েব লিঙ্ক দিন অথবা ডিভাইস থেকে ছবি নির্বাচন করুন।');
        return;
      }
      resolvedCover = safe.slice(0, LIMITS.PHOTO_MAX);
    }

    setFormError('');
    setSubmitting(true);
    try {
      await onCreateCommunity({
        name: cleanName,
        type,
        category,
        description: cleanDesc,
        coverUrl: resolvedCover,
      });
      setName('');
      setType('page');
      setCategory(CATEGORIES[0]);
      setDescription('');
      setCoverUrl('');
      setCoverUrlInput('');
      setCreateOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'তৈরি করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (community: Community) => {
    setBusyId(community.id);
    try {
      await onToggleJoinCommunity(community);
    } finally {
      setBusyId(null);
    }
  };

  // Detail View
  if (selectedCommunity) {
    const isCreator = selectedCommunity.creatorId === currentUser.uid;
    const isMember = selectedCommunity.members.includes(currentUser.uid);
    const canDelete = isCreator || isAdmin;
    const communityPosts = posts.filter((p) => p.communityId === selectedCommunity.id);

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="relative h-40 sm:h-48 bg-linear-to-r from-blue-600 to-sky-500">
            {selectedCommunity.coverUrl && (
              <img
                src={selectedCommunity.coverUrl}
                alt={selectedCommunity.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            <button
              type="button"
              onClick={() => onSelectCommunity(null)}
              aria-label="পেজ ও গ্রুপ তালিকায় ফিরে যান"
              className="absolute top-3 left-3 min-w-[44px] min-h-[44px] rounded-xl bg-white/90 backdrop-blur-xs text-slate-800 flex items-center justify-center hover:bg-white shadow-xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                  <span>{selectedCommunity.type === 'page' ? 'পেজ' : 'গ্রুপ'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCommunity.category}</span>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                  {selectedCommunity.name}
                </h1>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {toBanglaDigits(selectedCommunity.memberCount)}{' '}
                  {selectedCommunity.type === 'page' ? 'জন ফলোয়ার' : 'জন সদস্য'} · নির্মাতা:{' '}
                  {selectedCommunity.creatorName}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isCreator && (
                  <button
                    type="button"
                    disabled={busyId === selectedCommunity.id || currentUser.isBlocked}
                    onClick={() => handleToggle(selectedCommunity)}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 ${
                      isMember
                        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isMember ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    <span>
                      {selectedCommunity.type === 'page'
                        ? isMember
                          ? 'ফলো করছেন'
                          : 'ফলো করুন'
                        : isMember
                          ? 'সদস্য'
                          : 'যোগ দিন'}
                    </span>
                  </button>
                )}

                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteCommunity(selectedCommunity);
                      onSelectCommunity(null);
                    }}
                    aria-label="পেজ বা গ্রুপ মুছুন"
                    className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {selectedCommunity.description && (
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedCommunity.description}
              </p>
            )}
          </div>
        </div>

        {/* Compose directly inside this Page or Group */}
        {(isMember || isCreator || selectedCommunity.type === 'page') && (
          <ComposeView
            currentUser={currentUser}
            community={{ id: selectedCommunity.id, name: selectedCommunity.name }}
            onCreatePost={(payload) => onCreateCommunityPost(selectedCommunity, payload)}
            compact
          />
        )}

        {/* Community Posts */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-700 px-1">
            সাম্প্রতিক পোস্টসমূহ ({toBanglaDigits(communityPosts.length)})
          </h2>
          {communityPosts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
              এই {selectedCommunity.type === 'page' ? 'পেজে' : 'গ্রুপে'} এখনো কোনো পোস্ট নেই। প্রথম পোস্টটি করুন!
            </div>
          ) : (
            communityPosts.map((post) => (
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
                onShare={onShare}
                onOpenCommunity={onSelectCommunity}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">পেজ ও গ্রুপ</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              পছন্দের কমিউনিটি অনুসরণ করুন অথবা নিজের পেজ ও গ্রুপ তৈরি করুন
            </p>
          </div>
          {!currentUser.isBlocked && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setCreateOpen(true);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন তৈরি করুন</span>
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="grid grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'all', label: 'সব' },
              { id: 'page', label: 'পেজ' },
              { id: 'group', label: 'গ্রুপ' },
              { id: 'mine', label: 'আমার' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Communities List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
          পেজ ও গ্রুপ লোড হচ্ছে...
        </div>
      ) : filteredCommunities.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
          <Layers className="w-8 h-8 text-blue-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">
            এখনো কোনো {filter === 'page' ? 'পেজ' : filter === 'group' ? 'গ্রুপ' : 'পেজ বা গ্রুপ'} পাওয়া যায়নি।
          </p>
          <p className="text-xs text-slate-500">
            &ldquo;নতুন তৈরি করুন&rdquo; বাটনে ক্লিক করে প্রথমটি চালু করুন!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredCommunities.map((c) => {
            const isCreator = c.creatorId === currentUser.uid;
            const isMember = c.members.includes(currentUser.uid);
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectCommunity(c.id)}
                  className="text-left group block flex-1"
                >
                  <div className="h-28 bg-linear-to-r from-blue-600 to-sky-500 relative overflow-hidden">
                    {c.coverUrl && (
                      <img
                        src={c.coverUrl}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
                      {c.type === 'page' ? (
                        <FileText className="w-3.5 h-3.5" />
                      ) : (
                        <Users className="w-3.5 h-3.5" />
                      )}
                      <span>{c.type === 'page' ? 'পেজ' : 'গ্রুপ'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{c.category}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 truncate">
                      {c.name}
                    </h3>
                    {c.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {c.description}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 pt-1 tabular-nums">
                      {toBanglaDigits(c.memberCount)}{' '}
                      {c.type === 'page' ? 'জন ফলোয়ার' : 'জন সদস্য'}
                    </p>
                  </div>
                </button>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCommunity(c.id)}
                    className="flex-1 min-h-[42px] rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 transition-colors"
                  >
                    দেখুন
                  </button>
                  {!isCreator && (
                    <button
                      type="button"
                      disabled={busyId === c.id || currentUser.isBlocked}
                      onClick={() => handleToggle(c)}
                      className={`flex-1 min-h-[42px] rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isMember
                          ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {c.type === 'page'
                        ? isMember
                          ? 'ফলো করছেন'
                          : 'ফলো করুন'
                        : isMember
                          ? 'সদস্য'
                          : 'যোগ দিন'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Community Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">নতুন পেজ বা গ্রুপ তৈরি করুন</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'page', label: 'পেজ (Page)' },
                  { id: 'group', label: 'গ্রুপ (Group)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setType(opt.id)}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    type === opt.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">নাম *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={LIMITS.COMMUNITY_NAME_MAX}
                  placeholder={type === 'page' ? 'যেমন: বাংলার ভ্রমণ গাইড' : 'যেমন: বইপোকা আড্ডা'}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">বিভাগ (ক্যাটাগরি)</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">বিবরণ</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={LIMITS.COMMUNITY_DESC_MAX}
                  rows={3}
                  placeholder="পেজ বা গ্রুপের উদ্দেশ্য সম্পর্কে সংক্ষেপে লিখুন..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  কভার ছবি (ঐচ্ছিক)
                </label>
                <input
                  ref={coverFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverPick}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverFileRef.current?.click()}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>ছবি আপলোড করুন</span>
                  </button>
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverUrl('')}
                      className="text-xs text-rose-600 font-medium hover:underline"
                    >
                      ছবি সরান
                    </button>
                  )}
                </div>

                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt="কভার প্রিভিউ"
                    className="w-full h-28 object-cover rounded-xl border border-slate-200"
                  />
                ) : (
                  <input
                    type="url"
                    value={coverUrlInput}
                    onChange={(e) => setCoverUrlInput(e.target.value)}
                    placeholder="অথবা কভার ছবির লিঙ্ক পেস্ট করুন (https://...)"
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900"
                  />
                )}
              </div>
            </div>

            {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setCreateOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'তৈরি হচ্ছে...' : 'তৈরি করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
