import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  FileText,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  CommentItem,
  Community,
  LIMITS,
  Post,
  ReactionType,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl, toSafeHttpUrl } from '../lib/bangla';
import { TranslationKey, useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';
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

const CATEGORY_KEY_MAP: Record<string, TranslationKey> = {
  'প্রযুক্তি ও শিক্ষা': 'catTechEdu',
  'বিনোদন ও সংস্কৃতি': 'catEntCulture',
  'ভ্রমণ ও প্রকৃতি': 'catTravelNature',
  'ব্যবসা ও উদ্যোগ': 'catBusiness',
  'খেলাধুলা': 'catSports',
  'রান্না ও জীবনধারা': 'catFoodLife',
  'সামাজিক ও স্বেচ্ছাসেবা': 'catSocialVolunteer',
  'অন্যান্য': 'catOther',
};

export interface CommunityFormPayload {
  name: string;
  category: string;
  description: string;
  profileUrl: string;
  coverUrl: string;
}

interface CommunitySpaceViewProps {
  mode: 'page' | 'group';
  items: Community[];
  loading: boolean;
  selectedId: string | null;
  currentUser: UserProfile;
  isAdmin: boolean;
  posts: Post[];
  usersMap: Record<string, UserProfile>;
  allUsers?: UserProfile[];
  myReactions: Record<string, ReactionType>;
  commentsByPost: Record<string, CommentItem[]>;
  hideReactionCounts?: boolean;
  sponsoredAds?: AdCampaign[];
  onAdEvent?: (ad: AdCampaign, post: Post) => void;
  onSelect: (id: string | null) => void;
  onCreate: (payload: CommunityFormPayload) => Promise<void>;
  onUpdate: (community: Community, payload: CommunityFormPayload) => Promise<void>;
  onUpdateRoles?: (
    community: Community,
    roles: { admins?: string[]; editors?: string[]; moderators?: string[] },
  ) => Promise<void>;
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
  onBlockUser: (uid: string, name: string) => Promise<void>;
  onShare: (post: Post) => void;
  onOpenLikesList?: (post: Post) => void;
  onViewPost?: (post: Post) => void;
  onOpenCommunity: (communityId: string, communityType?: 'page' | 'group') => void;
}

export function CommunitySpaceView({
  mode,
  items,
  loading,
  selectedId,
  currentUser,
  isAdmin,
  posts,
  usersMap,
  allUsers = [],
  myReactions,
  commentsByPost,
  hideReactionCounts = false,
  sponsoredAds = [],
  onAdEvent,
  onSelect,
  onCreate,
  onUpdate,
  onUpdateRoles,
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
  onOpenLikesList,
  onViewPost,
  onOpenCommunity,
}: CommunitySpaceViewProps) {
  const { t, formatNumber } = useLanguage();
  const isPage = mode === 'page';
  const singularLabel = isPage ? t('pageSingular') : t('groupSingular');
  const pluralLabel = isPage ? t('pagesPlural') : t('groupsPlural');
  const memberUnit = isPage ? t('followersLabel') : t('membersLabel');
  const getCategoryLabel = (cat: string) =>
    CATEGORY_KEY_MAP[cat] ? t(CATEGORY_KEY_MAP[cat]) : cat;

  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [searchText, setSearchText] = useState('');

  // Shared Create / Edit Modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingTarget, setEditingTarget] = useState<Community | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [profileUrlInput, setProfileUrlInput] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverUrlInput, setCoverUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  // Multi-admin & moderator modal state
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [roleSearch, setRoleSearch] = useState('');
  const [roleBusy, setRoleBusy] = useState(false);

  const profileFileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const selectedItem = useMemo(
    () => (selectedId ? items.find((c) => c.id === selectedId) || null : null),
    [items, selectedId],
  );

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((c) => {
      if (filter === 'mine' && !c.members.includes(currentUser.uid) && c.creatorId !== currentUser.uid) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.category} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, searchText, currentUser.uid]);

  const openCreateModal = () => {
    setEditingTarget(null);
    setName('');
    setCategory(CATEGORIES[0]);
    setDescription('');
    setProfileUrl('');
    setProfileUrlInput('');
    setCoverUrl('');
    setCoverUrlInput('');
    setFormError('');
    setModalMode('create');
  };

  const openEditModal = (item: Community) => {
    setEditingTarget(item);
    setName(item.name);
    setCategory(CATEGORIES.includes(item.category) ? item.category : CATEGORIES[0]);
    setDescription(item.description);
    if (item.profileUrl?.startsWith('data:')) {
      setProfileUrl(item.profileUrl);
      setProfileUrlInput('');
    } else {
      setProfileUrl('');
      setProfileUrlInput(item.profileUrl || '');
    }
    if (item.coverUrl?.startsWith('data:')) {
      setCoverUrl(item.coverUrl);
      setCoverUrlInput('');
    } else {
      setCoverUrl('');
      setCoverUrlInput(item.coverUrl || '');
    }
    setFormError('');
    setModalMode('edit');
  };

  const handleImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'profile' | 'cover',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(
        file,
        kind === 'cover' ? 900 : 420,
        0.65,
      );
      if (kind === 'cover') {
        setCoverUrl(compressed);
        setCoverUrlInput('');
      } else {
        setProfileUrl(compressed);
        setProfileUrlInput('');
      }
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      if (kind === 'cover' && coverFileRef.current) coverFileRef.current.value = '';
      if (kind === 'profile' && profileFileRef.current) profileFileRef.current.value = '';
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, LIMITS.COMMUNITY_NAME_MAX);
    const cleanDesc = description.trim().slice(0, LIMITS.COMMUNITY_DESC_MAX);
    if (!cleanName) {
      setFormError(t('errorGeneric'));
      return;
    }

    let resolvedProfile = profileUrl;
    if (!resolvedProfile && profileUrlInput.trim()) {
      const safe = toSafeHttpUrl(profileUrlInput);
      if (!safe) {
        setFormError(t('errorGeneric'));
        return;
      }
      resolvedProfile = safe.slice(0, LIMITS.PHOTO_MAX);
    }

    let resolvedCover = coverUrl;
    if (!resolvedCover && coverUrlInput.trim()) {
      const safe = toSafeHttpUrl(coverUrlInput);
      if (!safe) {
        setFormError(t('errorGeneric'));
        return;
      }
      resolvedCover = safe.slice(0, LIMITS.PHOTO_MAX);
    }

    setFormError('');
    setSubmitting(true);
    try {
      const payload: CommunityFormPayload = {
        name: cleanName,
        category,
        description: cleanDesc,
        profileUrl: resolvedProfile,
        coverUrl: resolvedCover,
      };
      if (modalMode === 'edit' && editingTarget) {
        await onUpdate(editingTarget, payload);
      } else {
        await onCreate(payload);
      }
      setModalMode(null);
      setEditingTarget(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (community: Community) => {
    setBusyId(community.id);
    try {
      await onToggleJoin(community);
    } finally {
      setBusyId(null);
    }
  };

  const renderSpaceAvatar = (item: Community, sizeClass = 'w-14 h-14') => {
    const safeProfile = item.profileUrl
      ? item.profileUrl.startsWith('data:')
        ? item.profileUrl
        : toSafeHttpUrl(item.profileUrl)
      : '';
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0`}
      >
        {safeProfile ? (
          <img
            src={safeProfile}
            alt={item.name}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-lg">
            {item.name.slice(0, 1) || singularLabel.slice(0, 1)}
          </div>
        )}
      </div>
    );
  };

  const modalNode = modalMode && (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleModalSubmit}
        className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {modalMode === 'edit'
              ? t('editCommunityTitle', { type: singularLabel })
              : t('createCommunityTitle', { type: singularLabel })}
          </h2>
          <button
            type="button"
            onClick={() => setModalMode(null)}
            aria-label={t('close')}
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('communityNameLabel', { type: singularLabel })}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.COMMUNITY_NAME_MAX}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('communityCategoryLabel')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t('communityDescLabel')}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={LIMITS.COMMUNITY_DESC_MAX}
              rows={3}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {/* Profile Image */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('communityProfilePhotoOpt')}
            </label>
            <input
              ref={profileFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleImagePick(e, 'profile')}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => profileFileRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                <span>{t('communityUploadProfilePhoto')}</span>
              </button>
              {(profileUrl || profileUrlInput) && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileUrl('');
                    setProfileUrlInput('');
                  }}
                  className="text-xs text-rose-600 font-medium hover:underline"
                >
                  {t('removePhoto')}
                </button>
              )}
            </div>
            {profileUrl ? (
              <img
                src={profileUrl}
                alt={name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-20 h-20 object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <input
                type="url"
                value={profileUrlInput}
                onChange={(e) => setProfileUrlInput(e.target.value)}
                placeholder={t('communityProfileUrlPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-slate-100"
              />
            )}
          </div>

          {/* Cover Image */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('communityCoverPhotoOpt')}
            </label>
            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleImagePick(e, 'cover')}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => coverFileRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                <span>{t('communityUploadCoverPhoto')}</span>
              </button>
              {(coverUrl || coverUrlInput) && (
                <button
                  type="button"
                  onClick={() => {
                    setCoverUrl('');
                    setCoverUrlInput('');
                  }}
                  className="text-xs text-rose-600 font-medium hover:underline"
                >
                  {t('removeCover')}
                </button>
              )}
            </div>
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <input
                type="url"
                value={coverUrlInput}
                onChange={(e) => setCoverUrlInput(e.target.value)}
                placeholder={t('communityCoverUrlPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-slate-100"
              />
            )}
          </div>
        </div>

        {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setModalMode(null)}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting
              ? t('savingLabel')
              : modalMode === 'edit'
                ? t('saveChanges')
                : t('create')}
          </button>
        </div>
      </form>
    </div>
  );

  // Detail View
  if (selectedItem) {
    const isCreator = selectedItem.creatorId === currentUser.uid;
    const isCommunityAdmin =
      isCreator || (selectedItem.admins || []).includes(currentUser.uid);
    const isCommunityMod =
      isCommunityAdmin || (selectedItem.moderators || []).includes(currentUser.uid);
    const isMember = selectedItem.members.includes(currentUser.uid);
    const canDelete = isCreator || isAdmin;
    const itemPosts = posts.filter((p) => p.communityId === selectedItem.id);
    const candidateUsers = (
      allUsers.length > 0 ? allUsers : Object.values(usersMap)
    ).filter((u) => u.uid !== selectedItem.creatorId && !u.isBlocked && !u.isSample);

    const toggleRole = async (
      targetUid: string,
      roleKey: 'admins' | 'moderators' | 'editors',
    ) => {
      if (!onUpdateRoles || roleBusy) return;
      const currentList = selectedItem[roleKey] || [];
      const exists = currentList.includes(targetUid);
      const nextList = exists
        ? currentList.filter((id) => id !== targetUid)
        : Array.from(new Set([...currentList, targetUid]));
      setRoleBusy(true);
      try {
        await onUpdateRoles(selectedItem, { [roleKey]: nextList });
      } finally {
        setRoleBusy(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="relative h-40 sm:h-48 bg-linear-to-r from-blue-600 to-sky-500">
            {selectedItem.coverUrl && (
              <img
                src={selectedItem.coverUrl}
                alt={selectedItem.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
            )}
            <button
              type="button"
              onClick={() => onSelect(null)}
              aria-label={t('back')}
              className="absolute top-3 left-3 min-w-[44px] min-h-[44px] rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs text-slate-800 dark:text-slate-100 flex items-center justify-center hover:bg-white shadow-xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="px-4 sm:px-5 pb-5 space-y-3">
            <div className="relative -mt-8 flex flex-wrap items-end justify-between gap-3">
              {renderSpaceAvatar(selectedItem, 'w-16 h-16 sm:w-20 sm:h-20')}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {!isCreator && (
                  <button
                    type="button"
                    disabled={busyId === selectedItem.id || currentUser.isBlocked}
                    onClick={() => handleToggle(selectedItem)}
                    className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 ${
                      isMember
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isMember ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    <span>
                      {isPage
                        ? isMember
                          ? t('followingPageBtn')
                          : t('followPageBtn')
                        : isMember
                          ? t('joinedGroupBtn')
                          : t('joinGroupBtn')}
                    </span>
                  </button>
                )}

                {isCommunityAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedItem)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>{t('edit')}</span>
                  </button>
                )}

                {isCommunityAdmin && onUpdateRoles && (
                  <button
                    type="button"
                    onClick={() => setShowRolesModal(true)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>{t('adminsAndModsBtn')}</span>
                  </button>
                )}

                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(selectedItem);
                      onSelect(null);
                    }}
                    aria-label={t('deleteCommunityBtn')}
                    className="min-w-[42px] min-h-[42px] rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
                <span>{singularLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{getCategoryLabel(selectedItem.category)}</span>
                {isCommunityMod && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {isCreator
                        ? t('creatorBadgeLabel')
                        : isCommunityAdmin
                          ? t('adminBadge')
                          : t('moderatorBadge')}
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <span>{selectedItem.name}</span>
                {selectedItem.isVerified && <VerifiedBadge size="md" />}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatNumber(selectedItem.memberCount)} {memberUnit} · {t('creatorByLabel')}{' '}
                {selectedItem.creatorName}
                {(selectedItem.admins?.length || 0) > 0
                  ? ` · ${formatNumber(selectedItem.admins!.length)} ${t('adminBadge')}`
                  : ''}
                {(selectedItem.moderators?.length || 0) > 0
                  ? ` · ${formatNumber(selectedItem.moderators!.length)} ${t('moderatorBadge')}`
                  : ''}
              </p>
            </div>

            {selectedItem.description && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {selectedItem.description}
              </p>
            )}
          </div>
        </div>

        {/* Compose inside Page or Group */}
        {(isMember || isCreator || isCommunityAdmin || isPage) && (
          <ComposeView
            currentUser={currentUser}
            community={{ id: selectedItem.id, name: selectedItem.name }}
            mentionCandidates={candidateUsers}
            onCreatePost={(payload) => onCreatePost(selectedItem, payload)}
            compact
          />
        )}

        {/* Posts inside Page or Group */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 px-1">
            {t('recentPostsCount', { count: formatNumber(itemPosts.length) })}
          </h2>
          {itemPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('emptyCommunityPosts', { type: singularLabel })}
            </div>
          ) : (
            itemPosts.map((post, idx) => (
              <PostCard
                key={post.id}
                post={post}
                authorProfile={usersMap[post.authorId]}
                usersMap={usersMap}
                currentUser={currentUser}
                isAdmin={isAdmin}
                canModerate={isCommunityMod}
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
                hideReactionCounts={hideReactionCounts}
                sponsoredAd={
                  usersMap[post.authorId]?.monetizationStatus === 'approved' &&
                  sponsoredAds.length > 0
                    ? sponsoredAds[idx % sponsoredAds.length]
                    : null
                }
                onAdEvent={onAdEvent}
              />
            ))
          )}
        </div>

        {/* Multi-Admin & Moderator Roles Modal */}
        {showRolesModal && isCommunityAdmin && onUpdateRoles && (
          <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[88vh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-600" />
                    <span>{t('communityRolesModalTitle', { type: singularLabel })}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('communityRolesModalSubtitle')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRolesModal(false)}
                  aria-label={t('close')}
                  className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    placeholder={t('searchMemberPlaceholder')}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                {!isCreator && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('communityRoleCreatorHint', { type: singularLabel })}
                  </p>
                )}
              </div>

              <div className="p-4 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 space-y-1">
                {candidateUsers
                  .filter((u) =>
                    roleSearch.trim()
                      ? u.displayName.toLowerCase().includes(roleSearch.trim().toLowerCase())
                      : true,
                  )
                  .slice(0, 30)
                  .map((u) => {
                    const isUserAdmin = (selectedItem.admins || []).includes(u.uid);
                    const isUserMod = (selectedItem.moderators || []).includes(u.uid);
                    const isUserEditor = (selectedItem.editors || []).includes(u.uid);
                    return (
                      <div
                        key={u.uid}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                              <span>{u.displayName}</span>
                              {u.isVerified && <VerifiedBadge size="xs" />}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {isUserAdmin
                                ? t('adminBadge')
                                : isUserMod
                                  ? t('moderatorBadge')
                                  : isUserEditor
                                    ? t('editorBadgeLabel')
                                    : t('memberLabel')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isCreator && (
                            <button
                              type="button"
                              disabled={roleBusy}
                              onClick={() => toggleRole(u.uid, 'admins')}
                              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                isUserAdmin
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50'
                              }`}
                            >
                              {isUserAdmin ? `${t('adminBadge')} ✓` : `+ ${t('adminBadge')}`}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={roleBusy}
                            onClick={() => toggleRole(u.uid, 'moderators')}
                            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                              isUserMod
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50'
                            }`}
                          >
                            {isUserMod ? `${t('moderatorBadge')} ✓` : `+ ${t('moderatorBadge')}`}
                          </button>
                          {isPage && (
                            <button
                              type="button"
                              disabled={roleBusy}
                              onClick={() => toggleRole(u.uid, 'editors')}
                              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                isUserEditor
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50'
                              }`}
                            >
                              {isUserEditor ? `${t('editorBadgeLabel')} ✓` : `+ ${t('editorBadgeLabel')}`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                {candidateUsers.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">
                    {t('noDataYet')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {modalNode}
      </div>
    );
  }

  const newBtnLabel = t('newCommunityBtn', { type: singularLabel });

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">{pluralLabel}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isPage ? t('pagesSubtitle') : t('groupsSubtitle')}
            </p>
          </div>
          {!currentUser.isBlocked && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{newBtnLabel}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t('searchCommunityPlaceholder', { type: singularLabel })}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-9 pr-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('allCommunitiesFilter', { type: pluralLabel })}
            </button>
            <button
              type="button"
              onClick={() => setFilter('mine')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                filter === 'mine'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('myCommunitiesFilter', { type: pluralLabel })}
            </button>
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('loadingCommunities', { type: pluralLabel })}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2">
          {isPage ? (
            <FileText className="w-8 h-8 text-blue-400 mx-auto" />
          ) : (
            <Users className="w-8 h-8 text-blue-400 mx-auto" />
          )}
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {t('emptyCommunitiesTitle', { type: singularLabel })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('emptyCommunitiesHint', { btn: newBtnLabel })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const isCreator =
              item.creatorId === currentUser.uid || (item.admins || []).includes(currentUser.uid);
            const isMember = item.members.includes(currentUser.uid);
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className="text-left group block flex-1"
                >
                  <div className="h-24 bg-linear-to-r from-blue-600 to-sky-500 relative overflow-hidden">
                    {item.coverUrl && (
                      <img
                        src={item.coverUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>
                  <div className="px-4 pb-3 space-y-1.5">
                    <div className="-mt-6 mb-1 relative z-10 flex items-end justify-between">
                      {renderSpaceAvatar(item, 'w-12 h-12')}
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 truncate max-w-[65%]">
                        {getCategoryLabel(item.category)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 truncate flex items-center gap-1">
                      <span className="truncate">{item.name}</span>
                      {item.isVerified && <VerifiedBadge size="xs" />}
                    </h3>
                    {item.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                      {formatNumber(item.memberCount)} {memberUnit}
                    </p>
                  </div>
                </button>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className="flex-1 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    {t('viewAction')}
                  </button>
                  {isCreator ? (
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="flex-1 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 transition-colors flex items-center justify-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{t('edit')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === item.id || currentUser.isBlocked}
                      onClick={() => handleToggle(item)}
                      className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isMember
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isPage
                        ? isMember
                          ? t('followingPageBtn')
                          : t('followPageBtn')
                        : isMember
                          ? t('joinedGroupBtn')
                          : t('joinGroupBtn')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalNode}
    </div>
  );
}
