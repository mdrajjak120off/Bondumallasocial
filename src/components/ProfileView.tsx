import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BarChart3,
  Camera,
  Check,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  Pencil,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CommentItem,
  Friendship,
  LIMITS,
  LinkedAccounts,
  ModerationRuleSettings,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl, toBanglaDigits, toSafeHttpUrl } from '../lib/bangla';
import { CoverBanner, UserAvatar } from './Avatar';
import { PostCard } from './PostCard';

interface ProfileViewProps {
  profile: UserProfile;
  currentUser: UserProfile;
  isAdmin: boolean;
  friendship?: Friendship;
  posts: Post[];
  usersMap: Record<string, UserProfile>;
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  onBack: () => void;
  onUpdateProfile: (updates: {
    displayName: string;
    bio: string;
    city: string;
    photoUrl: string;
    coverUrl: string;
  }) => Promise<void>;
  onSendRequest: (target: UserProfile) => Promise<void>;
  onAcceptRequest: (friendship: Friendship) => Promise<void>;
  onRemoveFriendship: (friendship: Friendship) => Promise<void>;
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
  onOpenCommunity?: (communityId: string, communityType?: 'page' | 'group') => void;
  onOpenCreatorDashboard?: () => void;
  linkedAccounts?: LinkedAccounts;
  moderationRules?: ModerationRuleSettings;
  topFanIds?: string[];
}

export function ProfileView({
  profile,
  currentUser,
  isAdmin,
  friendship,
  posts,
  usersMap,
  myReactions,
  commentsByPost,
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
  linkedAccounts,
  moderationRules,
  topFanIds,
}: ProfileViewProps) {
  const isMe = profile.uid === currentUser.uid;
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl);
  const [coverUrl, setCoverUrl] = useState(profile.coverUrl);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setCity(profile.city);
    setPhotoUrl(profile.photoUrl);
    setCoverUrl(profile.coverUrl);
    setErr('');
    setEditing(true);
  };

  const handleImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'photo' | 'cover',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    try {
      const compressed = await compressImageToDataUrl(
        file,
        target === 'cover' ? 900 : 480,
        0.65,
      );
      if (target === 'cover') setCoverUrl(compressed);
      else setPhotoUrl(compressed);
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'ছবি যুক্ত করা যায়নি।');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
    if (!cleanName) {
      setErr('নাম খালি রাখা যাবে না।');
      return;
    }
    setSaving(true);
    setErr('');
    try {
      await onUpdateProfile({
        displayName: cleanName,
        bio: bio.trim().slice(0, LIMITS.BIO_MAX),
        city: city.trim().slice(0, LIMITS.CITY_MAX),
        photoUrl,
        coverUrl,
      });
      setEditing(false);
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'প্রোফাইল সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const userPosts = posts.filter((p) => p.authorId === profile.uid);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="relative">
          <CoverBanner coverUrl={profile.coverUrl} alt={`${profile.displayName}-এর কভার ছবি`} />
          <button
            type="button"
            onClick={onBack}
            aria-label="ফিরে যান"
            className="absolute top-3 left-3 min-w-[40px] min-h-[40px] rounded-xl bg-white/90 backdrop-blur-xs text-slate-800 flex items-center justify-center hover:bg-white shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 pb-5">
          <div className="relative -mt-12 flex items-end justify-between gap-4">
            <div className="rounded-full p-1 bg-white inline-block">
              <UserAvatar name={profile.displayName} photoUrl={profile.photoUrl} size="xl" />
            </div>

            {isMe ? (
              <div className="flex flex-wrap items-center gap-2">
                {onOpenCreatorDashboard && (
                  <button
                    type="button"
                    onClick={onOpenCreatorDashboard}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs sm:text-sm font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>ক্রিয়েটর ড্যাশবোর্ড</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={startEdit}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                >
                  <Pencil className="w-4 h-4" />
                  <span>প্রোফাইল সম্পাদনা</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {!friendship && (
                  <button
                    type="button"
                    disabled={currentUser.isBlocked}
                    onClick={() => onSendRequest(profile)}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>বন্ধু যোগ</span>
                  </button>
                )}

                {friendship?.status === 'pending' && friendship.requesterId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={() => onRemoveFriendship(friendship)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                  >
                    অনুরোধ পাঠানো হয়েছে (বাতিল)
                  </button>
                )}

                {friendship?.status === 'pending' && friendship.recipientId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={() => onAcceptRequest(friendship)}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>অনুরোধ গ্রহণ</span>
                  </button>
                )}

                {friendship?.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => onRemoveFriendship(friendship)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>বন্ধু</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenChat(profile.uid)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-200 flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>মেসেজ</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {profile.displayName}
              </h1>
              {profile.isBlocked && (
                <span className="text-xs font-semibold text-rose-600">· সীমাবদ্ধ অ্যাকাউন্ট</span>
              )}
            </div>

            {profile.bio && (
              <p className="text-sm text-slate-700 leading-relaxed">{profile.bio}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1 tabular-nums">
              {profile.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {profile.city}
                </span>
              )}
              <span>{toBanglaDigits(userPosts.length)}টি পোস্ট</span>
            </div>

            {isMe && linkedAccounts && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {linkedAccounts.instagram && (
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    Instagram: {linkedAccounts.instagram}
                  </span>
                )}
                {linkedAccounts.youtube && (
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    YouTube: {linkedAccounts.youtube}
                  </span>
                )}
                {linkedAccounts.whatsapp && (
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    WhatsApp: {linkedAccounts.whatsapp}
                  </span>
                )}
                {linkedAccounts.tiktok && (
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                    TikTok: {linkedAccounts.tiktok}
                  </span>
                )}
                {linkedAccounts.website && toSafeHttpUrl(linkedAccounts.website) && (
                  <a
                    href={toSafeHttpUrl(linkedAccounts.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg hover:underline"
                  >
                    <span>ওয়েবসাইট</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            {!isMe && (
              <div className="flex items-center gap-4 pt-2 border-t border-slate-100 text-xs font-medium">
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      targetType: 'user',
                      targetId: profile.uid,
                      postId: '',
                      targetAuthorId: profile.uid,
                      targetPreview: profile.displayName,
                    })
                  }
                  className="text-slate-500 hover:text-amber-600 flex items-center gap-1 min-h-[36px]"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>প্রোফাইল রিপোর্ট</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBlockUser(profile.uid, profile.displayName)}
                  className="text-slate-500 hover:text-rose-600 flex items-center gap-1 min-h-[36px]"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>ব্লক করুন</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Owner Edit Modal */}
      {editing && isMe && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSave}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">প্রোফাইল সম্পাদনা করুন</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                <CoverBanner coverUrl={coverUrl} alt="কভার প্রিভিউ" className="h-32" />
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, 'cover')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="absolute bottom-2 right-2 min-h-[38px] px-3 rounded-xl bg-white/90 text-slate-800 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>কভার পরিবর্তন</span>
                </button>
              </div>

              <div className="flex items-center gap-4">
                <UserAvatar name={displayName} photoUrl={photoUrl} size="lg" />
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e, 'photo')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>প্রোফাইল ছবি বদলান</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">নাম</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">শহর / ঠিকানা</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={LIMITS.CITY_MAX}
                  placeholder="যেমন: ঢাকা"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">পরিচিতি (বায়ো)</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={LIMITS.BIO_MAX}
                  rows={3}
                  placeholder="নিজের সম্পর্কে কিছু লিখুন..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            {err && <p className="text-xs text-rose-600 font-medium">{err}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* User's posts */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-700 px-1">পোস্টসমূহ</h3>
        {userPosts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
            এখনো কোনো পোস্ট প্রকাশিত হয়নি।
          </div>
        ) : (
          userPosts.map((post) => (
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
              onOpenCommunity={onOpenCommunity}
              moderationRules={isMe ? moderationRules : undefined}
              topFanIds={isMe ? topFanIds : undefined}
            />
          ))
        )}
      </div>
    </div>
  );
}
