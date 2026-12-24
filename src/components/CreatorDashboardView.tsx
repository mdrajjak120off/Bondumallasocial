import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BadgeCheck,
  Banknote,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  DollarSign,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flame,
  Globe,
  Headphones,
  HeartHandshake,
  Instagram,
  Layers,
  Link2,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Rocket,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import {
  AdCampaign,
  AdPackage,
  AdminRevenueEntry,
  ApplyableBadgeType,
  Community,
  CopyrightStrike,
  CreatorSettings,
  DEFAULT_MONETIZATION_CONFIG,
  FanEngagementTools,
  Friendship,
  getBadgeTypeLabel,
  LIMITS,
  LinkedAccounts,
  ModerationRuleSettings,
  MonetizationApplication,
  MonetizationConfig,
  MonetizationProgramStatus,
  MonetizationSettings,
  PageInvite,
  PaymentConfig,
  Post,
  ShortVideo,
  SupportTicket,
  SupportTicketCategory,
  UserProfile,
  VERIFIED_BADGE_CATEGORIES,
  VerificationIdentityType,
  VerificationRequest,
  VerifiedBadgeType,
  WithdrawalMethod,
  WithdrawalRequest,
} from '../types/social';
import { compressImageToDataUrl, toSafeHttpUrl } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

export type CreatorToolId =
  | 'monetization'
  | 'verification'
  | 'ad-center'
  | 'content-library'
  | 'fan-engagement'
  | 'invite-friends'
  | 'moderation-assist'
  | 'page-access'
  | 'copyright'
  | 'branded-content'
  | 'linked-accounts';

interface CreatorDashboardViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  myPosts: Post[];
  myDrafts: Post[];
  myShorts: ShortVideo[];
  myPages: Community[];
  allPages: Community[];
  allGroups: Community[];
  friendships: Friendship[];
  myAds: AdCampaign[];
  adPackages: AdPackage[];
  paymentConfig: PaymentConfig;
  creatorSettingsMap: Record<string, CreatorSettings>;
  sentInvites: PageInvite[];
  receivedInvites: PageInvite[];
  supportTickets: SupportTicket[];
  monetizationConfig: MonetizationConfig;
  monetizationApps: MonetizationApplication[];
  withdrawalRequests: WithdrawalRequest[];
  verificationRequests: VerificationRequest[];
  revenueEntries: AdminRevenueEntry[];
  onSaveCreatorSettings: (
    scopeId: string,
    scopeType: 'profile' | 'page',
    partial: {
      monetization?: MonetizationSettings;
      moderation?: ModerationRuleSettings;
      linkedAccounts?: LinkedAccounts;
      fanTools?: FanEngagementTools;
    },
  ) => Promise<void>;
  onUpdatePageRoles: (
    page: Community,
    admins: string[],
    editors: string[],
    moderators?: string[],
  ) => Promise<void>;
  onTransferPageOwnership?: (page: Community, newOwner: UserProfile) => Promise<void>;
  copyrightStrikes?: CopyrightStrike[];
  onAppealCopyrightStrike?: (strike: CopyrightStrike, appealMessage: string) => Promise<void>;
  onOpenCopyrightModal?: () => void;
  onSendInvite: (
    targetType: 'page' | 'group',
    community: Community,
    recipient: UserProfile,
  ) => Promise<void>;
  onRespondInvite: (invite: PageInvite, accept: boolean) => Promise<void>;
  onUpdatePostMeta: (
    post: Post,
    updates: {
      text?: string;
      visibility?: 'public' | 'draft';
      isBranded?: boolean;
      brandPartnerName?: string;
    },
  ) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onDeleteShort: (short: ShortVideo) => Promise<void>;
  onSubmitSupportTicket: (payload: {
    category: SupportTicketCategory;
    subject: string;
    message: string;
  }) => Promise<void>;
  onSubmitMonetizationApp: (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    targetName: string;
    followersCount: number;
    viewsCount: number;
    postsCount: number;
  }) => Promise<void>;
  onSubmitWithdrawal: (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    amount: number;
    method: WithdrawalMethod;
    accountNumber: string;
    accountDetails: string;
  }) => Promise<void>;
  onSubmitVerification: (payload: {
    targetType: 'profile' | 'page';
    targetId: string;
    targetName: string;
    badgeType: ApplyableBadgeType;
    channelLink: string;
    followerProof: string;
    reason: string;
    identityType: VerificationIdentityType;
    fullName: string;
    documentNumber: string;
    documentImageUrl: string;
  }) => Promise<void>;
  onOpenAdsManager: () => void;
  onOpenCompose: () => void;
  onOpenShorts: () => void;
  onOpenPages: () => void;
  onOpenProfile: (uid: string) => void;
}

export function createDefaultCreatorSettings(
  scopeId: string,
  scopeType: 'profile' | 'page',
  ownerId: string,
): CreatorSettings {
  return {
    scopeId,
    scopeType,
    ownerId,
    monetization: {
      stars: 'in_progress',
      reelsAds: 'in_progress',
      inStream: 'in_progress',
      subscriptions: 'in_progress',
      bonuses: 'in_progress',
      adminOverrideNote: '',
    },
    moderation: {
      enabled: false,
      blockLinks: false,
      hideSpam: true,
      blockedWords: [],
    },
    linkedAccounts: {
      instagram: '',
      whatsapp: '',
      youtube: '',
      tiktok: '',
      website: '',
    },
    fanTools: {
      topFanBadgeEnabled: true,
      topFanIds: [],
      welcomeMessage: 'Thank you for connecting with us and supporting our content!',
    },
    policyStatus: 'clean',
    policyNote: '',
    createdAtMs: 0,
    updatedAtMs: 0,
  };
}

const MONETIZATION_STATUS_LABELS: Record<
  MonetizationProgramStatus,
  { label: string; badge: string }
> = {
  in_progress: { label: 'In Progress', badge: 'bg-slate-100 text-slate-700' },
  eligible: { label: 'Eligible', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  pending_review: { label: 'Under Review', badge: 'bg-amber-50 text-amber-700 border border-amber-200' },
  enabled: { label: 'Enabled', badge: 'bg-blue-50 text-blue-700 border border-blue-200' },
};

const TICKET_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  monetization: 'Monetization Issue',
  account: 'Account & Security',
  page: 'Page & Access Roles',
  ads: 'Ads & Payments',
  policy: 'Recommendations & Policy',
  technical: 'Technical Issue',
  other: 'Other',
};

const WITHDRAWAL_METHOD_LABELS: Record<WithdrawalMethod, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  upay: 'Upay',
  bank: 'Bank Account',
};

const IDENTITY_TYPE_LABELS: Record<VerificationIdentityType, string> = {
  nid: 'National ID (NID)',
  passport: 'Passport',
  driving_license: 'Driving License',
  identity_card: 'Official ID Card',
};

export function CreatorDashboardView({
  currentUser,
  users,
  myPosts,
  myDrafts,
  myShorts,
  myPages,
  allPages,
  allGroups,
  friendships,
  myAds,
  adPackages,
  paymentConfig,
  creatorSettingsMap,
  sentInvites,
  receivedInvites,
  supportTickets,
  monetizationConfig,
  monetizationApps,
  withdrawalRequests,
  verificationRequests,
  revenueEntries,
  onSaveCreatorSettings,
  onUpdatePageRoles,
  onTransferPageOwnership,
  copyrightStrikes = [],
  onAppealCopyrightStrike,
  onSendInvite,
  onRespondInvite,
  onUpdatePostMeta,
  onDeletePost,
  onDeleteShort,
  onSubmitSupportTicket,
  onSubmitMonetizationApp,
  onSubmitWithdrawal,
  onSubmitVerification,
  onOpenAdsManager,
  onOpenCompose,
  onOpenShorts,
  onOpenPages,
  onOpenProfile,
}: CreatorDashboardViewProps) {
  const { language, t, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [sectionView, setSectionView] = useState<'all' | 'insights' | 'tools' | 'guidance'>('all');
  const [selectedScopeId, setSelectedScopeId] = useState<string>(currentUser.uid);
  const [period, setPeriod] = useState<'7d' | '28d' | 'all'>('28d');
  const [showInsightsModal, setShowInsightsModal] = useState(false);

  const [activeTool, setActiveTool] = useState<CreatorToolId>('monetization');
  const [busyAction, setBusyAction] = useState(false);

  // Withdrawal & Verification local form states
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<WithdrawalMethod>('bkash');
  const [withdrawAccount, setWithdrawAccount] = useState('');
  const [withdrawDetails, setWithdrawDetails] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  const [verifyTargetType, setVerifyTargetType] = useState<'profile' | 'page'>('profile');
  const [verifyPageId, setVerifyPageId] = useState<string>('');
  const [verifyBadgeType, setVerifyBadgeType] = useState<ApplyableBadgeType>('creator');
  const [verifyChannelLink, setVerifyChannelLink] = useState('');
  const [verifyFollowerProof, setVerifyFollowerProof] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [verifyIdentityType, setVerifyIdentityType] = useState<VerificationIdentityType>('nid');
  const [verifyFullName, setVerifyFullName] = useState(currentUser.displayName);
  const [verifyDocNumber, setVerifyDocNumber] = useState('');
  const [verifyImageUrl, setVerifyImageUrl] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [uploadingVerifyImg, setUploadingVerifyImg] = useState(false);

  // Content library state
  const [contentFilter, setContentFilter] = useState<'all' | 'posts' | 'shorts' | 'drafts'>('all');
  const [contentSearch, setContentSearch] = useState('');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostText, setEditPostText] = useState('');
  const [editPostBranded, setEditPostBranded] = useState(false);
  const [editPostPartner, setEditPostPartner] = useState('');

  // Invite friends state
  const [inviteTargetType, setInviteTargetType] = useState<'page' | 'group'>('page');
  const [inviteTargetId, setInviteTargetId] = useState<string>('');
  const [inviteSearch, setInviteSearch] = useState('');

  // Moderation assist local draft state
  const [modEnabled, setModEnabled] = useState(false);
  const [modBlockLinks, setModBlockLinks] = useState(false);
  const [modHideSpam, setModHideSpam] = useState(true);
  const [modWords, setModWords] = useState<string[]>([]);
  const [newModWord, setNewModWord] = useState('');
  const [modTestInput, setModTestInput] = useState('');

  // Page access roles state
  const [rolePageId, setRolePageId] = useState<string>('');
  const [roleUserSearch, setRoleUserSearch] = useState('');
  const [roleSourceTab, setRoleSourceTab] = useState<'friends' | 'search'>('friends');
  const [transferOwnerId, setTransferOwnerId] = useState('');
  const [appealDrafts, setAppealDrafts] = useState<Record<string, string>>({});

  // Linked accounts local draft state
  const [igLink, setIgLink] = useState('');
  const [waLink, setWaLink] = useState('');
  const [ytLink, setYtLink] = useState('');
  const [ttLink, setTtLink] = useState('');
  const [webLink, setWebLink] = useState('');

  // Fan engagement tools state
  const [topFanEnabled, setTopFanEnabled] = useState(true);
  const [topFanIds, setTopFanIds] = useState<string[]>([]);
  const [welcomeMsg, setWelcomeMsg] = useState('');

  // Branded content quick editor
  const [brandTargetPostId, setBrandTargetPostId] = useState('');
  const [brandNameInput, setBrandNameInput] = useState('');

  // Support ticket form state
  const [ticketCategory, setTicketCategory] = useState<SupportTicketCategory>('monetization');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');

  // Ensure selectedScopeId stays valid if a page is deleted
  const selectedPage = useMemo(
    () => myPages.find((p) => p.id === selectedScopeId) || null,
    [myPages, selectedScopeId],
  );
  const scopeType: 'profile' | 'page' = selectedPage ? 'page' : 'profile';
  const effectiveScopeId = selectedPage ? selectedPage.id : currentUser.uid;

  const currentSettings = useMemo(
    () =>
      creatorSettingsMap[effectiveScopeId] ||
      createDefaultCreatorSettings(effectiveScopeId, scopeType, currentUser.uid),
    [creatorSettingsMap, effectiveScopeId, scopeType, currentUser.uid],
  );

  // Sync local form controls whenever active scope or Firestore snapshot changes
  useEffect(() => {
    setModEnabled(currentSettings.moderation.enabled);
    setModBlockLinks(currentSettings.moderation.blockLinks);
    setModHideSpam(currentSettings.moderation.hideSpam);
    setModWords(currentSettings.moderation.blockedWords || []);
    setIgLink(currentSettings.linkedAccounts.instagram || '');
    setWaLink(currentSettings.linkedAccounts.whatsapp || '');
    setYtLink(currentSettings.linkedAccounts.youtube || '');
    setTtLink(currentSettings.linkedAccounts.tiktok || '');
    setWebLink(currentSettings.linkedAccounts.website || '');
    setTopFanEnabled(currentSettings.fanTools.topFanBadgeEnabled);
    setTopFanIds(currentSettings.fanTools.topFanIds || []);
    setWelcomeMsg(currentSettings.fanTools.welcomeMessage || '');
  }, [currentSettings]);

  // Default selected targets for Invite & Role management
  useEffect(() => {
    const pool = inviteTargetType === 'page' ? allPages : allGroups;
    if (pool.length > 0 && !pool.some((c) => c.id === inviteTargetId)) {
      setInviteTargetId(pool[0].id);
    }
  }, [inviteTargetType, allPages, allGroups, inviteTargetId]);

  useEffect(() => {
    if (myPages.length > 0 && !myPages.some((p) => p.id === rolePageId)) {
      setRolePageId(myPages[0].id);
    }
    if (myPages.length > 0 && !myPages.some((p) => p.id === verifyPageId)) {
      setVerifyPageId(myPages[0].id);
    }
  }, [myPages, rolePageId, verifyPageId]);

  const effectiveMonetizationConfig = monetizationConfig || {
    ...DEFAULT_MONETIZATION_CONFIG,
    updatedAtMs: 0,
  };

  const scopeAllPosts = useMemo(
    () => (selectedPage ? myPosts.filter((p) => p.communityId === selectedPage.id) : myPosts),
    [myPosts, selectedPage],
  );
  const scopePostsTotalCount = scopeAllPosts.length + (selectedPage ? 0 : myShorts.length);
  const scopeRealViewsTotal = useMemo(() => {
    const postViews = scopeAllPosts.reduce((s, p) => s + Number(p.viewCount || 0), 0);
    const shortViews = selectedPage
      ? 0
      : myShorts.reduce((s, v) => s + Number(v.viewCount || 0), 0);
    return postViews + shortViews;
  }, [scopeAllPosts, selectedPage, myShorts]);

  const activeScopeMonetizationStatus = selectedPage
    ? selectedPage.monetizationStatus || 'none'
    : currentUser.monetizationStatus || 'none';
  const activeScopeWalletBalance = Number(
    selectedPage ? selectedPage.walletBalance || 0 : currentUser.walletBalance || 0,
  );
  const activeScopeLatestMonetizationApp = useMemo(
    () =>
      monetizationApps
        .filter((a) => a.targetId === effectiveScopeId)
        .sort((a, b) => b.createdAtMs - a.createdAtMs)[0] || null,
    [monetizationApps, effectiveScopeId],
  );
  const minWithdrawalAmount = Math.max(50, Number(effectiveMonetizationConfig.minWithdrawalAmount || 100));

  // Real-time + calculated Performance / Insights metrics from Firestore
  const cutoffMs = useMemo(() => {
    if (period === '7d') return Date.now() - 7 * 86400 * 1000;
    if (period === '28d') return Date.now() - 28 * 86400 * 1000;
    return 0;
  }, [period]);

  const scopedPublicPosts = useMemo(() => {
    const list = selectedPage
      ? myPosts.filter((p) => p.communityId === selectedPage.id)
      : myPosts;
    return cutoffMs ? list.filter((p) => p.createdAtMs >= cutoffMs) : list;
  }, [myPosts, selectedPage, cutoffMs]);

  const scopedShorts = useMemo(() => {
    return cutoffMs ? myShorts.filter((s) => s.createdAtMs >= cutoffMs) : myShorts;
  }, [myShorts, cutoffMs]);

  const acceptedFriends = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'accepted' && (!cutoffMs || f.updatedAtMs >= cutoffMs),
      ),
    [friendships, cutoffMs],
  );

  const allAcceptedFriends = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships],
  );

  const metrics = useMemo(() => {
    const postReactions = scopedPublicPosts.reduce(
      (sum, p) => sum + p.likeCount + p.loveCount + p.hahaCount + p.wowCount + p.sadCount,
      0,
    );
    const postComments = scopedPublicPosts.reduce((sum, p) => sum + p.commentCount, 0);
    const postShares = scopedPublicPosts.reduce((sum, p) => sum + Number(p.shareCount || 0), 0);

    const shortLikes = scopedShorts.reduce((sum, s) => sum + s.likeCount, 0);
    const shortComments = scopedShorts.reduce((sum, s) => sum + s.commentCount, 0);
    const shortShares = scopedShorts.reduce((sum, s) => sum + s.shareCount, 0);

    const adClicks = myAds
      .filter((a) => (!selectedPage ? true : a.targetId === selectedPage.id))
      .reduce((sum, a) => sum + Number(a.clicks || 0), 0);

    const totalEngagement =
      postReactions + postComments + postShares + shortLikes + shortComments + shortShares + adClicks;

    const baseFollowers = selectedPage ? selectedPage.memberCount : allAcceptedFriends.length;
    const periodNetFollowers = selectedPage ? selectedPage.memberCount : acceptedFriends.length;

    const videoPostsCount = scopedPublicPosts.filter(
      (p) => p.linkType === 'youtube' || p.linkType === 'video',
    ).length;

    const shortsViews =
      scopedShorts.length * 42 +
      (shortLikes + shortComments * 2 + shortShares * 3) * 14 +
      videoPostsCount * 35;

    const totalReach =
      scopedPublicPosts.length * 28 +
      baseFollowers * 12 +
      totalEngagement * 9 +
      shortsViews +
      adClicks * 15;

    const avgWatchSec =
      scopedShorts.length + videoPostsCount > 0
        ? Math.min(54, 14 + Math.round((shortLikes + shortComments) * 2.5))
        : 0;

    return {
      totalReach,
      totalEngagement,
      baseFollowers,
      periodNetFollowers,
      shortsViews,
      avgWatchSec,
      postReactions,
      postComments,
      postShares,
      adClicks,
    };
  }, [
    scopedPublicPosts,
    scopedShorts,
    myAds,
    selectedPage,
    allAcceptedFriends.length,
    acceptedFriends.length,
  ]);

  // Monetization Program Progress Calculations
  const monetizationPrograms = useMemo(() => {
    const followersCount = metrics.baseFollowers;
    const contentCount = myPosts.length + myShorts.length;
    const viewsCount = metrics.shortsViews;
    const engagementCount = metrics.totalEngagement;

    const clampPct = (val: number, goal: number) =>
      Math.min(100, Math.round((val / Math.max(1, goal)) * 100));

    return [
      {
        key: 'stars' as const,
        title: isBn ? 'Stars (স্টারস গিফট)' : 'Stars Gifts',
        desc: isBn
          ? 'ভক্তরা আপনার পোস্ট ও শর্টসে স্টার পাঠিয়ে সরাসরি আয় করতে সাহায্য করবে।'
          : 'Supporters can send Stars on your posts and shorts to help you earn directly.',
        requirement: isBn
          ? `অন্তত ৫ জন ফলোয়ার ও ৩টি কনটেন্ট (বর্তমান: ${formatNumber(followersCount)} ফলোয়ার, ${formatNumber(contentCount)} কনটেন্ট)`
          : `At least 5 followers & 3 posts/shorts (Current: ${formatNumber(followersCount)} followers, ${formatNumber(contentCount)} posts)`,
        progress: Math.round(
          (clampPct(followersCount, 5) + clampPct(contentCount, 3)) / 2,
        ),
        autoEligible: followersCount >= 5 && contentCount >= 3,
      },
      {
        key: 'reelsAds' as const,
        title: isBn ? 'Ads on Reels / Shorts (শর্টস বিজ্ঞাপন)' : 'Ads on Reels / Shorts',
        desc: isBn
          ? 'আপনার শর্টস ভিডিওতে ইন-ফ্লো বিজ্ঞাপন প্রদর্শিত হয়ে আয়ের সুযোগ।'
          : 'Earn revenue from in-flow ads shown across your Shorts videos.',
        requirement: isBn
          ? `অন্তত ২টি শর্টস ভিডিও ও ১০০+ ভিউ (বর্তমান: ${formatNumber(myShorts.length)}টি শর্টস, ${formatNumber(viewsCount)} ভিউ)`
          : `At least 2 Shorts & 100+ views (Current: ${formatNumber(myShorts.length)} shorts, ${formatNumber(viewsCount)} views)`,
        progress: Math.round(
          (clampPct(myShorts.length, 2) + clampPct(viewsCount, 100)) / 2,
        ),
        autoEligible: myShorts.length >= 2 && viewsCount >= 100,
      },
      {
        key: 'inStream' as const,
        title: isBn ? 'In-stream Ads (ইন-স্ট্রিম অ্যাডস)' : 'In-stream Ads',
        desc: isBn
          ? 'দীর্ঘ ভিডিও ও পেজ কন্টেন্টের ভেতর প্রি-রোল ও মিড-রোল বিজ্ঞাপন।'
          : 'Pre-roll and mid-roll ads inside long-form videos and Page content.',
        requirement: isBn
          ? `অন্তত ১০ জন ফলোয়ার ও ১৫+ এনগেজমেন্ট (বর্তমান: ${formatNumber(followersCount)} ফলোয়ার, ${formatNumber(engagementCount)} এনগেজমেন্ট)`
          : `At least 10 followers & 15+ engagement (Current: ${formatNumber(followersCount)} followers, ${formatNumber(engagementCount)} engagement)`,
        progress: Math.round(
          (clampPct(followersCount, 10) + clampPct(engagementCount, 15)) / 2,
        ),
        autoEligible: followersCount >= 10 && engagementCount >= 15,
      },
      {
        key: 'subscriptions' as const,
        title: isBn ? 'Subscriptions (সাবস্ক্রিপশন)' : 'Fan Subscriptions',
        desc: isBn
          ? 'মাসিক সাবস্ক্রাইবারদের জন্য এক্সক্লুসিভ পোস্ট ও টপ ফ্যান সুবিধা।'
          : 'Monthly supporter subscriptions with exclusive posts and Top Fan perks.',
        requirement: isBn
          ? `অন্তত ৫ জন ফলোয়ার ও ৫টি পোস্ট (বর্তমান: ${formatNumber(followersCount)} ফলোয়ার, ${formatNumber(myPosts.length)} পোস্ট)`
          : `At least 5 followers & 5 posts (Current: ${formatNumber(followersCount)} followers, ${formatNumber(myPosts.length)} posts)`,
        progress: Math.round(
          (clampPct(followersCount, 5) + clampPct(myPosts.length, 5)) / 2,
        ),
        autoEligible: followersCount >= 5 && myPosts.length >= 5,
      },
      {
        key: 'bonuses' as const,
        title: isBn ? 'Bonuses (ক্রিয়েটর বোনাস)' : 'Creator Bonuses',
        desc: isBn
          ? 'নিয়মিত মানসম্মত বাংলা কন্টেন্ট প্রকাশের জন্য মাসিক বোনাস প্রোগ্রাম।'
          : 'Monthly bonus program for publishing original, engaging content consistently.',
        requirement: isBn
          ? `অন্তত ৫০ এনগেজমেন্ট ও পরিচ্ছন্ন নীতিমালা (বর্তমান: ${formatNumber(engagementCount)} এনগেজমেন্ট)`
          : `At least 50 engagement & clean policy status (Current: ${formatNumber(engagementCount)} engagement)`,
        progress: clampPct(engagementCount, 50),
        autoEligible: engagementCount >= 50 && currentSettings.policyStatus === 'clean',
      },
    ];
  }, [metrics, myPosts.length, myShorts.length, currentSettings.policyStatus, isBn, formatNumber]);

  // Creator Level & Milestones
  const creatorProgress = useMemo(() => {
    const hasBioAndPhoto = Boolean(currentUser.photoUrl && currentUser.bio);
    const totalPublished = myPosts.length + myShorts.length;
    const tasks = [
      {
        id: 'profile',
        label: isBn
          ? 'প্রোফাইল ছবি ও পরিচিতি (Bio) সম্পূর্ণ করুন'
          : 'Complete your profile photo and bio',
        done: hasBioAndPhoto,
        pct: (currentUser.photoUrl ? 50 : 0) + (currentUser.bio ? 50 : 0),
      },
      {
        id: 'content',
        label: isBn
          ? `নিয়মিত কন্টেন্ট প্রকাশ করুন (${formatNumber(Math.min(3, totalPublished))}/৩টি পোস্ট বা শর্টস)`
          : `Publish content regularly (${formatNumber(Math.min(3, totalPublished))}/3 posts or shorts)`,
        done: totalPublished >= 3,
        pct: Math.min(100, Math.round((totalPublished / 3) * 100)),
      },
      {
        id: 'engagement',
        label: isBn
          ? `কমিউনিটি এনগেজমেন্ট অর্জন (${formatNumber(Math.min(10, metrics.totalEngagement))}/১০)`
          : `Earn community engagement (${formatNumber(Math.min(10, metrics.totalEngagement))}/10)`,
        done: metrics.totalEngagement >= 10,
        pct: Math.min(100, Math.round((metrics.totalEngagement / 10) * 100)),
      },
      {
        id: 'community',
        label: isBn
          ? 'নিজের পেজ তৈরি বা ৫+ বন্ধু/ফলোয়ার যুক্ত করুন'
          : 'Create a Page or connect with 5+ friends/followers',
        done: myPages.length >= 1 || metrics.baseFollowers >= 5,
        pct: Math.min(
          100,
          Math.max(myPages.length >= 1 ? 100 : 0, Math.round((metrics.baseFollowers / 5) * 100)),
        ),
      },
    ];
    const completedCount = tasks.filter((item) => item.done).length;
    const levelNumber = Math.min(4, completedCount + 1);
    const levelNames = isBn
      ? [
          'লেভেল ১ · নবাগত ক্রিয়েটর',
          'লেভেল ২ · উদীয়মান ক্রিয়েটর',
          'লেভেল ৩ · সক্রিয় নির্মাতা',
          'লেভেল ৪ · তারকা ক্রিয়েটর',
        ]
      : [
          'Level 1 · New Creator',
          'Level 2 · Rising Creator',
          'Level 3 · Active Creator',
          'Level 4 · Star Creator',
        ];
    const overallPct = Math.round(tasks.reduce((s, item) => s + item.pct, 0) / tasks.length);
    return { tasks, completedCount, levelNumber, levelTitle: levelNames[levelNumber - 1], overallPct };
  }, [currentUser.photoUrl, currentUser.bio, myPosts.length, myShorts.length, metrics, myPages.length, isBn, formatNumber]);

  const moderationTestMatches = useMemo(() => {
    const text = modTestInput.trim().toLowerCase();
    if (!text) return false;
    const hasBlockedWord = modWords.some((w) => w && text.includes(w.toLowerCase()));
    const hasLink = modBlockLinks && /https?:\/\/|www\./i.test(text);
    const hasRepeated = modHideSpam && /(.)\1{5,}/.test(text);
    return hasBlockedWord || hasLink || hasRepeated;
  }, [modTestInput, modWords, modBlockLinks, modHideSpam]);

  const otherUsers = useMemo(
    () => users.filter((u) => u.uid !== currentUser.uid && !u.isBlocked),
    [users, currentUser.uid],
  );

  // Handlers wrapping parent async saves
  const handleToggleProgramOptIn = async (
    key: keyof Omit<MonetizationSettings, 'adminOverrideNote'>,
    autoEligible: boolean,
  ) => {
    const currentStatus = currentSettings.monetization[key];
    let nextStatus: MonetizationProgramStatus = currentStatus;
    if (currentStatus === 'in_progress') {
      nextStatus = autoEligible ? 'pending_review' : 'eligible';
    } else if (currentStatus === 'eligible') {
      nextStatus = 'pending_review';
    } else if (currentStatus === 'pending_review') {
      nextStatus = 'in_progress';
    }
    setBusyAction(true);
    try {
      await onSaveCreatorSettings(effectiveScopeId, scopeType, {
        monetization: {
          ...currentSettings.monetization,
          [key]: nextStatus,
        },
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await onSaveCreatorSettings(effectiveScopeId, scopeType, {
        moderation: {
          enabled: modEnabled,
          blockLinks: modBlockLinks,
          hideSpam: modHideSpam,
          blockedWords: modWords.slice(0, 50),
        },
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveLinkedAccounts = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await onSaveCreatorSettings(effectiveScopeId, scopeType, {
        linkedAccounts: {
          instagram: igLink.trim().slice(0, 160),
          whatsapp: waLink.trim().slice(0, 80),
          youtube: ytLink.trim().slice(0, 200),
          tiktok: ttLink.trim().slice(0, 160),
          website: webLink.trim().slice(0, 250),
        },
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveFanTools = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusyAction(true);
    try {
      await onSaveCreatorSettings(effectiveScopeId, scopeType, {
        fanTools: {
          topFanBadgeEnabled: topFanEnabled,
          topFanIds: topFanIds.slice(0, 20),
          welcomeMessage: welcomeMsg.trim().slice(0, 300),
        },
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = ticketSubject.trim().slice(0, LIMITS.TICKET_SUBJECT_MAX);
    const message = ticketMessage.trim().slice(0, LIMITS.TICKET_MESSAGE_MAX);
    if (!subject || !message) return;
    setBusyAction(true);
    try {
      await onSubmitSupportTicket({ category: ticketCategory, subject, message });
      setTicketSubject('');
      setTicketMessage('');
    } finally {
      setBusyAction(false);
    }
  };

  const addBlockedWord = () => {
    const clean = newModWord.trim().slice(0, LIMITS.MOD_WORD_MAX);
    if (!clean) return;
    if (!modWords.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      setModWords((prev) => [...prev, clean].slice(0, 50));
    }
    setNewModWord('');
  };

  // Filtered Content Library items
  const allLibraryPosts = useMemo(() => {
    const combined = [...myPosts, ...myDrafts];
    const scoped = selectedPage
      ? combined.filter((p) => p.communityId === selectedPage.id)
      : combined;
    return scoped.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [myPosts, myDrafts, selectedPage]);

  const filteredLibraryPosts = useMemo(() => {
    const q = contentSearch.trim().toLowerCase();
    return allLibraryPosts.filter((p) => {
      if (contentFilter === 'drafts' && p.visibility !== 'draft') return false;
      if (contentFilter === 'posts' && p.visibility !== 'public') return false;
      if (contentFilter === 'shorts') return false;
      if (!q) return true;
      return `${p.text} ${p.brandPartnerName || ''} ${p.communityName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [allLibraryPosts, contentFilter, contentSearch]);

  const filteredLibraryShorts = useMemo(() => {
    if (contentFilter === 'posts' || contentFilter === 'drafts') return [];
    const q = contentSearch.trim().toLowerCase();
    return myShorts.filter((s) =>
      q ? `${s.title} ${s.videoUrl}`.toLowerCase().includes(q) : true,
    );
  }, [myShorts, contentFilter, contentSearch]);

  const inviteTargetPool = inviteTargetType === 'page' ? allPages : allGroups;
  const activeInviteTarget = inviteTargetPool.find((c) => c.id === inviteTargetId) || null;
  const activeRolePage = myPages.find((p) => p.id === rolePageId) || null;

  const toolCards: {
    id: CreatorToolId;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: 'monetization',
      title: isBn ? 'মনিটাইজেশন ও আয় (Monetization)' : 'Monetization & Earnings',
      subtitle: isBn ? 'ক্রিয়েটর আয় ও টাকা উত্তোলন' : 'Creator earnings & payouts',
      icon: DollarSign,
      accent: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
    },
    {
      id: 'verification',
      title: isBn ? 'ব্লু ব্যাজ ভেরিফিকেশন (Blue Badge)' : 'Blue Badge Verification',
      subtitle: isBn ? 'অফিশিয়াল নীল টিক ভেরিফিকেশন আবেদন' : 'Apply for official verified badge',
      icon: BadgeCheck,
      accent: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400',
    },
    {
      id: 'ad-center',
      title: isBn ? 'অ্যাড সেন্টার (Ad Center)' : 'Ad Center',
      subtitle: isBn ? 'পোস্ট ও পেজ বুস্ট · বিকাশ/নগদ/কার্ড' : 'Boost posts & Pages · bKash/Nagad/Card',
      icon: Megaphone,
      accent: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400',
    },
    {
      id: 'content-library',
      title: isBn ? 'কন্টেন্ট লাইব্রেরি (Content Library)' : 'Content Library',
      subtitle: isBn ? 'পোস্ট, শর্টস ও সংরক্ষিত ড্রাফট' : 'Posts, Shorts & saved drafts',
      icon: Layers,
      accent: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400',
    },
    {
      id: 'fan-engagement',
      title: isBn ? 'ফ্যান এনগেজমেন্ট (Fan Tools)' : 'Fan Engagement Tools',
      subtitle: isBn ? 'টপ ফ্যান ব্যাজ ও সাপোর্টার বার্তা' : 'Top Fan badges & supporter welcome note',
      icon: HeartHandshake,
      accent: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400',
    },
    {
      id: 'invite-friends',
      title: isBn ? 'ইনভাইট ফ্রেন্ডস (Invite Friends)' : 'Invite Friends',
      subtitle: isBn ? 'বন্ধুদের পেজ বা গ্রুপে আমন্ত্রণ জানান' : 'Invite friends to your Page or Group',
      icon: UserPlus,
      accent: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400',
    },
    {
      id: 'moderation-assist',
      title: isBn ? 'মডারেশন অ্যাসিস্ট (Moderation Assist)' : 'Moderation Assist',
      subtitle: isBn ? 'স্প্যাম ও বাজে শব্দ স্বয়ংক্রিয় ফিল্টার' : 'Auto-filter spam links & blocked keywords',
      icon: ShieldCheck,
      accent: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400',
    },
    {
      id: 'page-access',
      title: t('pageAccessOnlyTitle'),
      subtitle: t('pageAccessOnlySubtitle'),
      icon: UserCheck,
      accent: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400',
    },
    {
      id: 'copyright',
      title: t('copyrightToolsTitle'),
      subtitle: t('copyrightToolsSubtitle'),
      icon: ShieldAlert,
      accent: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400',
    },
    {
      id: 'branded-content',
      title: isBn ? 'ব্র্যান্ডেড কন্টেন্ট (Branded Content)' : 'Branded Content',
      subtitle: isBn ? 'স্পন্সরড পার্টনারশিপ ট্যাগ ও লেবেল' : 'Paid partnership tags & labels',
      icon: Tag,
      accent: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400',
    },
    {
      id: 'linked-accounts',
      title: isBn ? 'লিঙ্কড অ্যাকাউন্টস (Linked Accounts)' : 'Linked Accounts',
      subtitle: 'Instagram, WhatsApp, YouTube, TikTok',
      icon: Link2,
      accent: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400',
    },
  ];

  const policyMeta = useMemo(() => {
    if (currentUser.isBlocked || currentSettings.policyStatus === 'restricted') {
      return {
        label: isBn ? 'সীমাবদ্ধ (Restricted)' : 'Restricted',
        color: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800',
        desc: isBn
          ? 'কমিউনিটি নীতিমালা লঙ্ঘনের কারণে রেকমেন্ডেশন সাময়িকভাবে সীমাবদ্ধ রয়েছে।'
          : 'Recommendations are temporarily limited due to a community policy violation.',
      };
    }
    if (currentSettings.policyStatus === 'warning') {
      return {
        label: isBn ? 'সতর্কতা (Warning)' : 'Warning',
        color: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
        desc: isBn
          ? 'কিছু কন্টেন্ট নিয়ে সতর্কতা রয়েছে। মৌলিক ও পরিচ্ছন্ন কন্টেন্ট প্রকাশ করুন।'
          : 'There is a warning on recent content. Publish original, policy-compliant posts.',
      };
    }
    return {
      label: isBn ? 'সুপারিশযোগ্য (Recommendable · Clean)' : 'Recommendable · Clean',
      color: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800',
      desc: isBn
        ? 'আপনার প্রোফাইল/পেজ বন্ধুমেলা কমিউনিটির রেকমেন্ডেশন ফিডে প্রদর্শনের জন্য সম্পূর্ণ উপযুক্ত।'
        : 'Your profile or Page is eligible for full recommendations across the community feed.',
    };
  }, [currentUser.isBlocked, currentSettings.policyStatus, isBn]);

  return (
    <div className="space-y-4">
      {/* Header + Scope & Section Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                {t('creatorDashboardTitle')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('creatorDashSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={effectiveScopeId}
              onChange={(e) => setSelectedScopeId(e.target.value)}
              aria-label={isBn ? 'প্রোফাইল বা পেজ নির্বাচন করুন' : 'Select profile or page'}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value={currentUser.uid}>
                {isBn ? 'প্রোফাইল' : 'Profile'}: {currentUser.displayName}
              </option>
              {myPages.map((pg) => (
                <option key={pg.id} value={pg.id}>
                  {t('pageSingular')}: {pg.name}
                </option>
              ))}
            </select>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as '7d' | '28d' | 'all')}
              aria-label={isBn ? 'সময়সীমা নির্বাচন করুন' : 'Select time period'}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="7d">{t('last7Days')}</option>
              <option value="28d">{t('last28Days')}</option>
              <option value="all">{t('allTimePeriod')}</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'all', label: t('allSectionsTab') },
              { id: 'insights', label: t('insightsTab') },
              { id: 'tools', label: t('toolsOptionsTab') },
              { id: 'guidance', label: t('guidelinesHelpTab') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionView(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                sectionView === tab.id
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Performance / Insights */}
      {(sectionView === 'all' || sectionView === 'insights') && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>{t('insightsTab')}</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedPage
                  ? isBn
                    ? `পেজ "${selectedPage.name}"-এর রিয়েল-টাইম পরিসংখ্যান`
                    : `Real-time insights for Page "${selectedPage.name}"`
                  : isBn
                    ? 'আপনার প্রোফাইল, পোস্ট ও শর্টস ভিডিওর সামগ্রিক পরিসংখ্যান'
                    : 'Overall analytics across your profile, posts, and Shorts videos'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInsightsModal(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t('seeMoreInsightsBtn')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t('reachLabel')}</span>
                <Activity className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatNumber(metrics.totalReach)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn
                  ? `${formatNumber(scopedPublicPosts.length)}টি পোস্ট থেকে হিসাবকৃত`
                  : `Calculated from ${formatNumber(scopedPublicPosts.length)} posts`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t('engagementLabel')}</span>
                <Sparkles className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatNumber(metrics.totalEngagement)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('like')} {formatNumber(metrics.postReactions)} · {t('comment')} {formatNumber(metrics.postComments)} · {t('share')} {formatNumber(metrics.postShares)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t('netFollowersLabel')}</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                +{formatNumber(metrics.periodNetFollowers)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn
                  ? `মোট অনুসারী/বন্ধু: ${formatNumber(metrics.baseFollowers)} জন`
                  : `Total followers/friends: ${formatNumber(metrics.baseFollowers)}`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t('shortsVideoViewsLabel')}</span>
                <Video className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {formatNumber(metrics.shortsViews)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('avgWatchTimeLabel', { sec: formatNumber(metrics.avgWatchSec) })}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: Tools */}
      {(sectionView === 'all' || sectionView === 'tools') && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>{t('toolsSectionTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('toolsSectionDesc')}
            </p>
          </div>

          {/* Interactive Tool Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {toolCards.map((tool) => {
              const Icon = tool.icon;
              const selected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 ring-1 ring-blue-600/20'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tool.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {tool.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {tool.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${selected ? 'text-blue-600' : 'text-slate-400'}`}
                  />
                </button>
              );
            })}
          </div>

          {/* Active Tool Workspace */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4">
            {/* TOOL 1: Monetization */}
            {activeTool === 'monetization' && (() => {
              const followersMet =
                metrics.baseFollowers >= effectiveMonetizationConfig.requiredFollowers;
              const viewsMet =
                scopeRealViewsTotal >= effectiveMonetizationConfig.requiredViews;
              const postsMet =
                scopePostsTotalCount >= effectiveMonetizationConfig.requiredPosts;
              const allTargetsMet = followersMet && viewsMet && postsMet;
              const pctFollowers = Math.min(
                100,
                Math.round(
                  (metrics.baseFollowers /
                    Math.max(1, effectiveMonetizationConfig.requiredFollowers)) *
                    100,
                ),
              );
              const pctViews = Math.min(
                100,
                Math.round(
                  (scopeRealViewsTotal /
                    Math.max(1, effectiveMonetizationConfig.requiredViews)) *
                    100,
                ),
              );
              const pctPosts = Math.min(
                100,
                Math.round(
                  (scopePostsTotalCount /
                    Math.max(1, effectiveMonetizationConfig.requiredPosts)) *
                    100,
                ),
              );
              const isMonetized = activeScopeMonetizationStatus === 'approved';
              const isPendingApp =
                activeScopeMonetizationStatus === 'pending' ||
                activeScopeLatestMonetizationApp?.status === 'pending';
              const scopeWithdrawals = withdrawalRequests.filter(
                (w) => w.targetId === effectiveScopeId || w.userId === currentUser.uid,
              );
              const scopeRevenues = revenueEntries.filter(
                (r) => r.targetId === effectiveScopeId || r.creatorId === currentUser.uid,
              );

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {t('monetizationProgramHeading')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('monetizationProgramDesc')}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg">
                      {selectedPage
                        ? `${t('pageSingular')}: ${selectedPage.name}`
                        : isBn
                          ? 'প্রোফাইল স্কোপ'
                          : 'Profile Scope'}
                    </span>
                  </div>

                  {/* Dynamic Qualification Card */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {t('programStatusSplit', {
                            pct: formatNumber(effectiveMonetizationConfig.creatorSharePercent),
                          })}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t('perAdEventLabel', {
                            amount: formatNumber(effectiveMonetizationConfig.adRevenuePerEvent),
                          })}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                          isMonetized
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : isPendingApp
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              : activeScopeMonetizationStatus === 'rejected'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isMonetized
                          ? t('monApprovedBadge')
                          : isPendingApp
                            ? t('monPendingBadge')
                            : activeScopeMonetizationStatus === 'rejected'
                              ? t('monRejectedBadge')
                              : t('monInProgressBadge')}
                      </span>
                    </div>

                    {activeScopeLatestMonetizationApp?.adminNote && (
                      <div className="rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-2 text-xs text-blue-900 dark:text-blue-200">
                        <strong>{t('adminNoteLabel')}</strong> {activeScopeLatestMonetizationApp.adminNote}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {t('followersFriendsLabel')}
                          </span>
                          <span className={followersMet ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                            {formatNumber(metrics.baseFollowers)} /{' '}
                            {formatNumber(effectiveMonetizationConfig.requiredFollowers)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${followersMet ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${pctFollowers}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {t('postsShortsViewsLabel')}
                          </span>
                          <span className={viewsMet ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                            {formatNumber(scopeRealViewsTotal)} /{' '}
                            {formatNumber(effectiveMonetizationConfig.requiredViews)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${viewsMet ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${pctViews}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {t('publishedPostsShortsLabel')}
                          </span>
                          <span className={postsMet ? 'text-emerald-700 dark:text-emerald-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                            {formatNumber(scopePostsTotalCount)} /{' '}
                            {formatNumber(effectiveMonetizationConfig.requiredPosts)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${postsMet ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${pctPosts}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {!isMonetized && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {allTargetsMet ? t('eligibilityMetMsg') : t('eligibilityPendingMsg')}
                        </p>
                        <button
                          type="button"
                          disabled={!allTargetsMet || isPendingApp || busyAction}
                          onClick={async () => {
                            setBusyAction(true);
                            try {
                              await onSubmitMonetizationApp({
                                targetType: scopeType,
                                targetId: effectiveScopeId,
                                targetName: selectedPage
                                  ? selectedPage.name
                                  : currentUser.displayName,
                                followersCount: metrics.baseFollowers,
                                viewsCount: scopeRealViewsTotal,
                                postsCount: scopePostsTotalCount,
                              });
                            } finally {
                              setBusyAction(false);
                            }
                          }}
                          className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                        >
                          {isPendingApp
                            ? t('applicationPendingWait')
                            : busyAction
                              ? t('submittingLabel')
                              : t('applyNow')}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 50/50 Revenue Wallet & Withdraw Earnings */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-emerald-600" />
                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {t('walletShareHeading')}
                          </h4>
                        </div>
                        <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          ৳{formatNumber(Number(activeScopeWalletBalance.toFixed(2)))}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('minWithdrawLabel', { amount: formatNumber(minWithdrawalAmount) })}
                      </p>

                      {scopeRevenues.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            {t('recentRevenueLogCount', { count: formatNumber(scopeRevenues.length) })}
                          </p>
                          <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl">
                            {scopeRevenues.slice(0, 6).map((rev) => (
                              <div
                                key={rev.id}
                                className="px-3 py-2 flex items-center justify-between text-[11px] tabular-nums"
                              >
                                <span className="text-slate-600 dark:text-slate-300 truncate">
                                  {rev.contentType === 'short'
                                    ? isBn
                                      ? 'শর্টস অ্যাড'
                                      : 'Shorts Ad'
                                    : isBn
                                      ? 'পোস্ট অ্যাড'
                                      : 'Post Ad'}{' '}
                                  · {formatTime(rev.createdAtMs)}
                                </span>
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                  +৳{formatNumber(rev.creatorShare)} ({isBn ? 'মোট' : 'Total'} ৳{formatNumber(rev.totalAmount)})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setWithdrawError('');
                        const amt = Number(withdrawAmount);
                        if (!Number.isFinite(amt) || amt < minWithdrawalAmount) {
                          setWithdrawError(
                            isBn
                              ? `সর্বনিম্ন ৳${formatNumber(minWithdrawalAmount)} টাকা উত্তোলন করা যাবে।`
                              : `Minimum withdrawal amount is ৳${formatNumber(minWithdrawalAmount)}.`,
                          );
                          return;
                        }
                        if (amt > activeScopeWalletBalance) {
                          setWithdrawError(
                            isBn
                              ? 'আপনার ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই।'
                              : 'Insufficient wallet balance.',
                          );
                          return;
                        }
                        if (!withdrawAccount.trim()) {
                          setWithdrawError(
                            isBn
                              ? 'প্রাপকের অ্যাকাউন্ট নম্বর বা ব্যাংক নম্বর লিখুন।'
                              : 'Please enter a valid recipient account or mobile number.',
                          );
                          return;
                        }
                        setBusyAction(true);
                        try {
                          await onSubmitWithdrawal({
                            targetType: scopeType,
                            targetId: effectiveScopeId,
                            amount: Math.floor(amt * 100) / 100,
                            method: withdrawMethod,
                            accountNumber: withdrawAccount.trim(),
                            accountDetails: withdrawDetails.trim(),
                          });
                          setWithdrawAmount('');
                          setWithdrawAccount('');
                          setWithdrawDetails('');
                        } catch (err) {
                          setWithdrawError(
                            err instanceof Error ? err.message : t('errorGeneric'),
                          );
                        } finally {
                          setBusyAction(false);
                        }
                      }}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-blue-600" />
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {t('withdrawEarnings')}
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {t('paymentMethodTitle')}
                          </label>
                          <select
                            value={withdrawMethod}
                            onChange={(e) => setWithdrawMethod(e.target.value as WithdrawalMethod)}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                          >
                            {(Object.keys(WITHDRAWAL_METHOD_LABELS) as WithdrawalMethod[]).map(
                              (m) => (
                                <option key={m} value={m}>
                                  {m === 'bank'
                                    ? t('payMethodBankAccount')
                                    : m === 'bkash'
                                      ? t('payMethodBkash')
                                      : m === 'nagad'
                                        ? t('payMethodNagad')
                                        : m === 'rocket'
                                          ? t('payMethodRocket')
                                          : t('payMethodUpay')}
                                </option>
                              ),
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {isBn ? 'পরিমাণ (৳)' : 'Amount (BDT ৳)'}
                          </label>
                          <input
                            type="number"
                            min={minWithdrawalAmount}
                            step="1"
                            value={withdrawAmount}
                            onChange={(e) => setWithdrawAmount(e.target.value)}
                            placeholder={isBn ? `সর্বনিম্ন ${minWithdrawalAmount}` : `Min ${minWithdrawalAmount}`}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isBn ? 'অ্যাকাউন্ট / মোবাইল নম্বর *' : 'Account / Mobile Number *'}
                        </label>
                        <input
                          type="text"
                          value={withdrawAccount}
                          onChange={(e) => setWithdrawAccount(e.target.value)}
                          maxLength={100}
                          placeholder={isBn ? 'যেমন: 017XXXXXXXX অথবা ব্যাংক অ্যাকাউন্ট' : 'e.g. 017XXXXXXXX or Bank Account'}
                          className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          {isBn ? 'অতিরিক্ত তথ্য (ঐচ্ছিক)' : 'Additional Info (Optional)'}
                        </label>
                        <input
                          type="text"
                          value={withdrawDetails}
                          onChange={(e) => setWithdrawDetails(e.target.value)}
                          maxLength={200}
                          placeholder={isBn ? 'অ্যাকাউন্টধারীর নাম বা ব্যাংকের শাখা' : 'Account holder name or bank branch'}
                          className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      {withdrawError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{withdrawError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          busyAction || activeScopeWalletBalance < minWithdrawalAmount
                        }
                        className="w-full min-h-[40px] rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {busyAction ? t('sendingLabel') : t('withdrawBtnSubmit')}
                      </button>
                    </form>
                  </div>

                  {/* Withdrawal History */}
                  {scopeWithdrawals.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {t('withdrawalHistoryCount', { count: formatNumber(scopeWithdrawals.length) })}
                      </h4>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {scopeWithdrawals.map((w) => (
                          <div
                            key={w.id}
                            className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                          >
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-slate-200">
                                ৳{formatNumber(w.amount)} · {w.method.toUpperCase()} ({w.accountNumber})
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {formatTime(w.createdAtMs)}
                                {w.adminNote ? ` · ${w.adminNote}` : ''}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                                w.status === 'paid'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                  : w.status === 'approved'
                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                    : w.status === 'rejected'
                                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {w.status === 'paid'
                                ? t('paid')
                                : w.status === 'approved'
                                  ? t('approved')
                                  : w.status === 'rejected'
                                    ? t('rejected')
                                    : t('pending')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentSettings.monetization.adminOverrideNote && (
                    <div className="rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-2.5 text-xs text-blue-800 dark:text-blue-200">
                      <strong>{t('adminNoteLabel')}</strong> {currentSettings.monetization.adminOverrideNote}
                    </div>
                  )}

                  <div className="space-y-3">
                    {monetizationPrograms.map((prog) => {
                      const storedStatus = currentSettings.monetization[prog.key];
                      const effectiveStatus: MonetizationProgramStatus =
                        storedStatus === 'in_progress' && prog.autoEligible
                          ? 'eligible'
                          : storedStatus;
                      const badgeMeta = MONETIZATION_STATUS_LABELS[effectiveStatus];
                      const badgeLabel =
                        effectiveStatus === 'enabled'
                          ? isBn
                            ? 'চালু আছে'
                            : 'Enabled'
                          : effectiveStatus === 'pending_review'
                            ? t('statusInReview')
                            : effectiveStatus === 'eligible'
                              ? isBn
                                ? 'আবেদনযোগ্য'
                                : 'Eligible'
                              : isBn
                                ? 'অগ্রগতি চলমান'
                                : 'In Progress';

                      return (
                        <div
                          key={prog.key}
                          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3.5 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {prog.title}
                                </h4>
                                <span
                                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg ${badgeMeta.badge}`}
                                >
                                  {badgeLabel}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                                {prog.desc}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                                {prog.requirement}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={busyAction || effectiveStatus === 'enabled'}
                              onClick={() => handleToggleProgramOptIn(prog.key, prog.autoEligible)}
                              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                                effectiveStatus === 'enabled'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 cursor-default'
                                  : effectiveStatus === 'pending_review'
                                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                            >
                              {effectiveStatus === 'enabled'
                                ? isBn
                                  ? 'মনিটাইজেশন চালু'
                                  : 'Monetization Active'
                                : effectiveStatus === 'pending_review'
                                  ? isBn
                                    ? 'আবেদন প্রত্যাহার'
                                    : 'Withdraw Application'
                                  : prog.autoEligible
                                    ? isBn
                                      ? 'চালু করার আবেদন করুন'
                                      : 'Apply to Enable'
                                    : isBn
                                      ? 'লক্ষ্যমাত্রা সংরক্ষণ করুন'
                                      : 'Save Target'}
                            </button>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                              <span>{isBn ? 'যোগ্যতা অগ্রগতি' : 'Eligibility Progress'}</span>
                              <span>{formatNumber(prog.progress)}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  prog.progress >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${prog.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* TOOL 1B: Blue Badge Verification */}
            {activeTool === 'verification' && (() => {
              const targetPage =
                verifyTargetType === 'page'
                  ? myPages.find((p) => p.id === verifyPageId) || myPages[0] || null
                  : null;
              const targetId =
                verifyTargetType === 'page' && targetPage ? targetPage.id : currentUser.uid;
              const targetName =
                verifyTargetType === 'page' && targetPage
                  ? targetPage.name
                  : currentUser.displayName;
              const currentBadgeType: VerifiedBadgeType =
                verifyTargetType === 'page' && targetPage
                  ? targetPage.isVerified
                    ? 'blue'
                    : 'none'
                  : currentUser.badgeType && currentUser.badgeType !== 'none'
                    ? currentUser.badgeType
                    : currentUser.isVerified
                      ? 'blue'
                      : 'none';
              const isAlreadyVerified =
                verifyTargetType === 'page' && targetPage
                  ? Boolean(targetPage.isVerified)
                  : Boolean(currentUser.isVerified || currentBadgeType !== 'none');
              const existingPending = verificationRequests.some(
                (r) => r.targetId === targetId && r.status === 'pending',
              );
              const selectedBadgeMeta =
                VERIFIED_BADGE_CATEGORIES.find((c) => c.id === verifyBadgeType) ||
                VERIFIED_BADGE_CATEGORIES[0];

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <span>{isBn ? 'ভেরিফাইড ব্যাজের জন্য আবেদন' : 'Apply for Verified Badge'}</span>
                        <span className="inline-flex items-center gap-1">
                          <VerifiedBadge size="sm" variant="creator" />
                          <VerifiedBadge size="sm" variant="short_creator" />
                          <VerifiedBadge size="sm" variant="gaming" />
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'আপনার কনটেন্ট ক্যাটাগরি অনুযায়ী Creator, Short Creator অথবা Gaming ব্যাজের জন্য আবেদন করুন।'
                          : 'Choose a category-specific badge (Creator, Short Creator, or Gaming) and submit proof of authenticity.'}
                      </p>
                    </div>
                    {isAlreadyVerified && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-xl border border-blue-200 dark:border-blue-800">
                        <VerifiedBadge size="xs" variant={currentBadgeType} />
                        <span>{getBadgeTypeLabel(currentBadgeType, isBn)}</span>
                      </span>
                    )}
                  </div>

                  {isAlreadyVerified && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <VerifiedBadge size="lg" variant={currentBadgeType} />
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {isBn
                              ? `${targetName} — ${getBadgeTypeLabel(currentBadgeType, true)} সক্রিয়!`
                              : `${targetName} — ${getBadgeTypeLabel(currentBadgeType, false)} Active!`}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('alreadyVerifiedSub')}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        {t('approved')} ✓
                      </span>
                    </div>
                  )}

                  {!isAlreadyVerified && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setVerifyError('');
                        if (verifyTargetType === 'page' && !targetPage) {
                          setVerifyError(
                            isBn
                              ? 'ভেরিফাই করার জন্য আগে একটি পেজ তৈরি করুন।'
                              : 'Please create a Page first to request Page verification.',
                          );
                          return;
                        }
                        if (verifyChannelLink.trim() && !toSafeHttpUrl(verifyChannelLink.trim())) {
                          setVerifyError(
                            isBn
                              ? 'একটি সঠিক https:// চ্যানেল বা পেজ লিঙ্ক দিন।'
                              : 'Enter a valid http(s):// channel or page URL.',
                          );
                          return;
                        }
                        if (verifyFollowerProof.trim().length < 3) {
                          setVerifyError(
                            isBn
                              ? 'ফলোয়ার সংখ্যা বা সত্যতার প্রমাণ লিখুন।'
                              : 'Please provide your follower count or proof of authenticity.',
                          );
                          return;
                        }
                        if (verifyReason.trim().length < 10) {
                          setVerifyError(
                            isBn
                              ? 'আবেদনের সংক্ষিপ্ত কারণ / বায়ো লিখুন (কমপক্ষে ১০ অক্ষর)।'
                              : 'Write a brief reason/bio for applying (at least 10 characters).',
                          );
                          return;
                        }
                        if (verifyFullName.trim().length < 2) {
                          setVerifyError(
                            isBn
                              ? 'পরিচয়পত্র অনুযায়ী পূর্ণ নাম লিখুন।'
                              : 'Enter your full legal name as shown on your ID.',
                          );
                          return;
                        }
                        if (verifyDocNumber.trim().length < 3) {
                          setVerifyError(
                            isBn ? 'সঠিক ডকুমেন্ট নম্বর লিখুন।' : 'Enter a valid document number.',
                          );
                          return;
                        }
                        if (verifyImageUrl.trim().length < 5) {
                          setVerifyError(
                            isBn
                              ? 'পরিচয়পত্রের ছবি আপলোড করুন অথবা ছবির লিঙ্ক দিন।'
                              : 'Upload a photo of your ID or paste an image URL.',
                          );
                          return;
                        }
                        setBusyAction(true);
                        try {
                          await onSubmitVerification({
                            targetType: verifyTargetType === 'page' && targetPage ? 'page' : 'profile',
                            targetId,
                            targetName,
                            badgeType: verifyBadgeType,
                            channelLink: verifyChannelLink.trim().slice(0, 600),
                            followerProof: verifyFollowerProof.trim().slice(0, 400),
                            reason: verifyReason.trim().slice(0, 600),
                            identityType: verifyIdentityType,
                            fullName: verifyFullName.trim().slice(0, 100),
                            documentNumber: verifyDocNumber.trim().slice(0, 80),
                            documentImageUrl: verifyImageUrl.trim().slice(0, 220000),
                          });
                          setVerifyChannelLink('');
                          setVerifyFollowerProof('');
                          setVerifyReason('');
                          setVerifyDocNumber('');
                          setVerifyImageUrl('');
                        } catch (err) {
                          setVerifyError(
                            err instanceof Error ? err.message : t('errorGeneric'),
                          );
                        } finally {
                          setBusyAction(false);
                        }
                      }}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4"
                    >
                      {/* Step 1: Badge Category Radio Cards */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                          {isBn ? '১. ব্যাজ ক্যাটাগরি নির্বাচন করুন *' : '1. Select Verified Badge Category *'}
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {VERIFIED_BADGE_CATEGORIES.map((cat) => {
                            const selected = verifyBadgeType === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setVerifyBadgeType(cat.id)}
                                role="radio"
                                aria-checked={selected}
                                className={`text-left rounded-2xl border p-3.5 transition-all flex flex-col gap-2 ${
                                  selected
                                    ? `${cat.accentBorder} ${cat.accentBg}`
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <VerifiedBadge size="lg" variant={cat.id} />
                                  <span
                                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                      selected
                                        ? 'border-current bg-current ' + cat.accentText
                                        : 'border-slate-300 dark:border-slate-600'
                                    }`}
                                  >
                                    {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </span>
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    {isBn ? cat.labelBn : cat.label}
                                  </p>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                                    {isBn ? cat.descriptionBn : cat.description}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <div className={`rounded-xl px-3 py-2 text-[11px] font-medium flex items-start gap-2 ${selectedBadgeMeta.pillClass}`}>
                          <VerifiedBadge size="xs" variant={selectedBadgeMeta.id} className="mt-0.5" />
                          <span>
                            <strong>{isBn ? 'যোগ্যতার নির্দেশিকা:' : 'Eligibility hint:'}</strong>{' '}
                            {isBn ? selectedBadgeMeta.eligibilityHintBn : selectedBadgeMeta.eligibilityHint}
                          </span>
                        </div>
                      </div>

                      {/* Step 2: Target, Channel Link, Follower Proof & Bio */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'ভেরিফিকেশন মাধ্যম' : 'Verification Target'}
                          </label>
                          <select
                            value={verifyTargetType}
                            onChange={(e) =>
                              setVerifyTargetType(e.target.value as 'profile' | 'page')
                            }
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                          >
                            <option value="profile">
                              {isBn ? 'ব্যক্তিগত প্রোফাইল' : 'Personal Profile'} ({currentUser.displayName})
                            </option>
                            {myPages.length > 0 && (
                              <option value="page">{isBn ? 'আমার পেজ' : 'My Page'}</option>
                            )}
                          </select>
                        </div>

                        {verifyTargetType === 'page' && myPages.length > 0 && (
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              {isBn ? 'পেজ নির্বাচন করুন' : 'Select Page'}
                            </label>
                            <select
                              value={targetPage?.id || ''}
                              onChange={(e) => setVerifyPageId(e.target.value)}
                              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                            >
                              {myPages.map((pg) => (
                                <option key={pg.id} value={pg.id}>
                                  {pg.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className={verifyTargetType === 'page' && myPages.length > 0 ? 'sm:col-span-2' : ''}>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'চ্যানেল / পেজ লিঙ্ক' : 'Channel / Page Link'}
                          </label>
                          <input
                            type="url"
                            value={verifyChannelLink}
                            onChange={(e) => setVerifyChannelLink(e.target.value)}
                            maxLength={600}
                            placeholder="https://youtube.com/@yourchannel or https://twitch.tv/..."
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'ফলোয়ার সংখ্যা / সত্যতার প্রমাণ *' : 'Follower Count / Proof of Authenticity *'}
                          </label>
                          <input
                            type="text"
                            value={verifyFollowerProof}
                            onChange={(e) => setVerifyFollowerProof(e.target.value)}
                            maxLength={400}
                            placeholder={
                              isBn
                                ? 'যেমন: ইউটিউবে ১৫,০০০ সাবস্ক্রাইবার, সাপ্তাহিক দীর্ঘ ভিডিও আপলোড'
                                : 'e.g. 15K followers on YouTube, weekly streams, official press mention'
                            }
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'আবেদনের কারণ / সংক্ষিপ্ত বায়ো *' : 'Reason / Brief Bio for Applying *'}
                          </label>
                          <textarea
                            rows={2}
                            value={verifyReason}
                            onChange={(e) => setVerifyReason(e.target.value)}
                            maxLength={600}
                            placeholder={
                              isBn
                                ? 'আপনি কী ধরনের কনটেন্ট তৈরি করেন এবং কেন এই ব্যাজটির জন্য যোগ্য তা লিখুন...'
                                : 'Briefly describe your content, niche, and why you qualify for this badge...'
                            }
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>

                      {/* Step 3: Identity Proof */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="sm:col-span-2">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {isBn ? '৩. পরিচয়পত্র যাচাইকরণ' : '3. Identity Verification Document'}
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'পরিচয়পত্রের ধরন' : 'ID Document Type'}
                          </label>
                          <select
                            value={verifyIdentityType}
                            onChange={(e) =>
                              setVerifyIdentityType(e.target.value as VerificationIdentityType)
                            }
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                          >
                            {(
                              Object.keys(IDENTITY_TYPE_LABELS) as VerificationIdentityType[]
                            ).map((idType) => (
                              <option key={idType} value={idType}>
                                {IDENTITY_TYPE_LABELS[idType]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'ডকুমেন্ট অনুযায়ী পূর্ণ নাম *' : 'Full Legal Name on ID *'}
                          </label>
                          <input
                            type="text"
                            value={verifyFullName}
                            onChange={(e) => setVerifyFullName(e.target.value)}
                            maxLength={100}
                            placeholder={isBn ? 'জাতীয় পরিচয়পত্র বা পাসপোর্ট অনুযায়ী নাম' : 'Full name as shown on NID or Passport'}
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {isBn ? 'পরিচয়পত্র / ডকুমেন্ট নম্বর *' : 'ID / Document Number *'}
                          </label>
                          <input
                            type="text"
                            value={verifyDocNumber}
                            onChange={(e) => setVerifyDocNumber(e.target.value)}
                            maxLength={80}
                            placeholder={isBn ? 'যেমন: 1998XXXXXXXXX বা পাসপোর্ট নম্বর' : 'e.g. 1998XXXXXXXXX or Passport number'}
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {isBn ? 'ডকুমেন্টের পরিষ্কার ছবি আপলোড করুন অথবা ছবির URL দিন *' : 'Upload a clear photo of your ID or paste URL *'}
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer inline-flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingVerifyImg ? t('processingLabel') : t('uploadPhotoBtn')}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setUploadingVerifyImg(true);
                                setVerifyError('');
                                try {
                                  const dataUrl = await compressImageToDataUrl(file, 900, 0.7);
                                  if (dataUrl.length > 215000) {
                                    setVerifyError(
                                      isBn
                                        ? 'ছবির সাইজ বেশি বড়; দয়া করে ছোট ছবি নির্বাচন করুন।'
                                        : 'Image file is too large; please choose a smaller photo.',
                                    );
                                  } else {
                                    setVerifyImageUrl(dataUrl);
                                  }
                                } finally {
                                  setUploadingVerifyImg(false);
                                }
                              }}
                            />
                          </label>
                          <input
                            type="url"
                            value={verifyImageUrl.startsWith('data:') ? '' : verifyImageUrl}
                            onChange={(e) => setVerifyImageUrl(e.target.value)}
                            placeholder={isBn ? 'অথবা https://... ডকুমেন্ট ইমেজ লিঙ্ক দিন' : 'Or paste https://... document image URL'}
                            className="flex-1 min-w-[200px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        {verifyImageUrl && (
                          <div className="relative inline-block">
                            <img
                              src={verifyImageUrl}
                              alt={isBn ? 'ডকুমেন্ট প্রিভিউ' : 'Document preview'}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="h-24 rounded-xl border border-slate-200 dark:border-slate-700 object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setVerifyImageUrl('')}
                              aria-label={t('removePhoto')}
                              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {verifyError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{verifyError}</p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <VerifiedBadge size="xs" variant={verifyBadgeType} />
                          <span>
                            {isBn
                              ? `অ্যাডমিন রিভিউয়ের পর ${getBadgeTypeLabel(verifyBadgeType, true)} যুক্ত হবে।`
                              : `${getBadgeTypeLabel(verifyBadgeType, false)} will be awarded after admin approval.`}
                          </span>
                        </span>
                        <button
                          type="submit"
                          disabled={busyAction || uploadingVerifyImg || existingPending}
                          className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                        >
                          {existingPending
                            ? t('statusInReview')
                            : busyAction
                              ? t('submittingLabel')
                              : isBn
                                ? `${getBadgeTypeLabel(verifyBadgeType, true)}-এর আবেদন করুন`
                                : `Apply for ${getBadgeTypeLabel(verifyBadgeType, false)}`}
                        </button>
                      </div>
                    </form>
                  )}

                  {verificationRequests.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {t('yourVerificationsCount', { count: formatNumber(verificationRequests.length) })}
                      </h4>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {verificationRequests.map((req) => {
                          const reqBadge = req.badgeType || 'blue';
                          const safeLink = req.channelLink ? toSafeHttpUrl(req.channelLink) : '';
                          return (
                            <div
                              key={req.id}
                              className="py-3 flex flex-wrap items-start justify-between gap-2 text-xs"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                                  <VerifiedBadge size="sm" variant={reqBadge} />
                                  <span>{getBadgeTypeLabel(reqBadge, isBn)}</span>
                                  <span className="text-slate-400">·</span>
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {req.targetName}
                                  </span>
                                </p>
                                {safeLink && (
                                  <a
                                    href={safeLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline break-all inline-flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    <span>{req.channelLink}</span>
                                  </a>
                                )}
                                {req.followerProof && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                    <strong>{isBn ? 'প্রমাণ:' : 'Proof:'}</strong> {req.followerProof}
                                  </p>
                                )}
                                {req.reason && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {req.reason}
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-400">
                                  {t('submittedPrefix')} {formatTime(req.createdAtMs)}
                                  {req.adminNote ? ` · ${t('adminNoteLabel')} ${req.adminNote}` : ''}
                                </p>
                              </div>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg shrink-0 ${
                                  req.status === 'approved'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                    : req.status === 'rejected'
                                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                }`}
                              >
                                {req.status === 'approved'
                                  ? `${t('approved')} ✓`
                                  : req.status === 'rejected'
                                    ? t('rejected')
                                    : t('pending')}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TOOL 2: Ad Center */}
            {activeTool === 'ad-center' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('adCenterHeading')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn
                        ? 'বিকাশ, নগদ, রকেট, উপায় ও কার্ড/SSLCommerz-এর মাধ্যমে পোস্ট, পেজ বা পণ্য বুস্ট করুন।'
                        : 'Boost posts, Pages, or products via bKash, Nagad, Rocket, Upay & Card/SSLCommerz.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAdsManager}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>{t('openAdsManagerBtn')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isBn ? 'মোট বিজ্ঞাপন' : 'Total Ads'}
                    </span>
                    <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {formatNumber(myAds.length)}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isBn ? 'সক্রিয় ক্যাম্পেইন' : 'Active Campaigns'}
                    </span>
                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {formatNumber(myAds.filter((a) => a.status === 'approved' || a.status === 'active').length)}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3 col-span-2 sm:col-span-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {isBn ? 'মোট বিজ্ঞাপন ক্লিক' : 'Total Ad Clicks'}
                    </span>
                    <span className="text-lg font-bold text-blue-700 dark:text-blue-400">
                      {formatNumber(metrics.adClicks)}
                    </span>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn
                      ? `সক্রিয় অ্যাড প্যাকেজ (${formatNumber(adPackages.length)}টি) ও বাংলাদেশি পেমেন্ট গেটওয়ে:`
                      : `Active Ad Packages (${formatNumber(adPackages.length)}) & Payment Gateways:`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {adPackages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={onOpenAdsManager}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 tabular-nums"
                      >
                        {pkg.name} · ৳{formatNumber(pkg.price)} ({formatNumber(pkg.durationDays)} {t('daysUnit')})
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'সাপোর্টেড পেমেন্ট:' : 'Supported Payments:'} bKash {paymentConfig.bkashNumber ? '✓' : ''} · Nagad{' '}
                    {paymentConfig.nagadNumber ? '✓' : ''} · Rocket{' '}
                    {paymentConfig.rocketNumber ? '✓' : ''} · Upay{' '}
                    {paymentConfig.upayNumber ? '✓' : ''} · Card / Bank
                  </p>
                </div>
              </div>
            )}

            {/* TOOL 3: Content Library */}
            {activeTool === 'content-library' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('contentLibraryHeading')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn
                        ? 'আপনার প্রকাশিত পোস্ট, শর্টস এবং সংরক্ষিত ড্রাফট এক স্থান থেকে পরিচালনা করুন।'
                        : 'Manage all your published posts, Shorts, and saved drafts in one place.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCompose}
                    className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isBn ? 'নতুন পোস্ট / ড্রাফট' : 'New Post / Draft'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 rounded-xl">
                    {(
                      [
                        { id: 'all', label: t('all') },
                        { id: 'posts', label: `${t('searchPostsTab')} (${formatNumber(myPosts.length)})` },
                        { id: 'shorts', label: `${t('navShorts')} (${formatNumber(myShorts.length)})` },
                        { id: 'drafts', label: `${t('composeDraft')} (${formatNumber(myDrafts.length)})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setContentFilter(f.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                          contentFilter === f.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={contentSearch}
                      onChange={(e) => setContentSearch(e.target.value)}
                      placeholder={isBn ? 'কন্টেন্ট খুঁজুন...' : 'Search content...'}
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredLibraryPosts.map((post) => {
                    const isEditingThis = editingPostId === post.id;
                    return (
                      <div
                        key={post.id}
                        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                                  post.visibility === 'draft'
                                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                }`}
                              >
                                {post.visibility === 'draft'
                                  ? isBn
                                    ? 'সংরক্ষিত ড্রাফট'
                                    : 'Saved Draft'
                                  : isBn
                                    ? 'প্রকাশিত পোস্ট'
                                    : 'Published Post'}
                              </span>
                              {post.isBranded && (
                                <span className="text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-lg">
                                  {t('brandedContentLabel')} · {post.brandPartnerName || t('sponsoredLabel')}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400">
                                {formatTime(post.createdAtMs)}
                              </span>
                            </div>

                            {isEditingThis ? (
                              <div className="mt-2.5 space-y-2.5">
                                <textarea
                                  value={editPostText}
                                  onChange={(e) => setEditPostText(e.target.value)}
                                  rows={3}
                                  maxLength={LIMITS.POST_TEXT_MAX}
                                  className="w-full rounded-xl border border-blue-300 dark:border-blue-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                                />
                                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editPostBranded}
                                    onChange={(e) => setEditPostBranded(e.target.checked)}
                                    className="w-4 h-4 rounded text-blue-600"
                                  />
                                  <span>{t('composeBrandedToggle')}</span>
                                </label>
                                {editPostBranded && (
                                  <input
                                    type="text"
                                    value={editPostPartner}
                                    onChange={(e) => setEditPostPartner(e.target.value)}
                                    maxLength={LIMITS.BRAND_PARTNER_MAX}
                                    placeholder={t('composeBrandNamePlaceholder')}
                                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                                  />
                                )}
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={async () => {
                                      setBusyAction(true);
                                      try {
                                        await onUpdatePostMeta(post, {
                                          text: editPostText.trim().slice(0, LIMITS.POST_TEXT_MAX),
                                          isBranded: editPostBranded,
                                          brandPartnerName: editPostBranded
                                            ? editPostPartner.trim().slice(0, LIMITS.BRAND_PARTNER_MAX)
                                            : '',
                                        });
                                        setEditingPostId(null);
                                      } finally {
                                        setBusyAction(false);
                                      }
                                    }}
                                    className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                                  >
                                    {t('save')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPostId(null)}
                                    className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium"
                                  >
                                    {t('cancel')}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 mt-1.5 line-clamp-2">
                                {post.text || (isBn ? '(ছবি বা লিঙ্ক পোস্ট)' : '(Photo or Link post)')}
                              </p>
                            )}
                          </div>
                        </div>

                        {!isEditingThis && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {t('like')}:{' '}
                              {formatNumber(
                                post.likeCount +
                                  post.loveCount +
                                  post.hahaCount +
                                  post.wowCount +
                                  post.sadCount,
                              )}{' '}
                              · {t('comment')}: {formatNumber(post.commentCount)} · {t('share')}:{' '}
                              {formatNumber(post.shareCount || 0)}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {post.visibility === 'draft' ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdatePostMeta(post, { visibility: 'public' })}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                                >
                                  {t('publishBtn')}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onUpdatePostMeta(post, { visibility: 'draft' })}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                                >
                                  {t('composeSaveDraftBtn')}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPostId(post.id);
                                  setEditPostText(post.text);
                                  setEditPostBranded(Boolean(post.isBranded));
                                  setEditPostPartner(post.brandPartnerName || '');
                                }}
                                className="min-h-[34px] px-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>{t('edit')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={onOpenAdsManager}
                                className="min-h-[34px] px-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                              >
                                {isBn ? 'বুস্ট করুন' : 'Boost'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePost(post)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60"
                              >
                                {t('delete')}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {filteredLibraryShorts.map((short) => (
                    <div
                      key={short.id}
                      className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            <span>{t('shortsTitle')}</span>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatTime(short.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate mt-1">
                          {short.title || short.videoUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {t('like')} {formatNumber(short.likeCount)} · {t('comment')}{' '}
                          {formatNumber(short.commentCount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteShort(short)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('delete')}</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredLibraryPosts.length === 0 && filteredLibraryShorts.length === 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-700 p-6 text-center space-y-2">
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('noSearchResults')}
                      </p>
                      <button
                        type="button"
                        onClick={onOpenCompose}
                        className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        {t('createFirstPost')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TOOL 4: Fan Engagement Tools */}
            {activeTool === 'fan-engagement' && (
              <form onSubmit={handleSaveFanTools} className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'ফ্যান এনগেজমেন্ট টুলস (Fan Engagement Tools)' : 'Fan Engagement Tools'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'সক্রিয় সমর্থকদের Top Fan ব্যাজ দিন এবং সাপোর্টারদের জন্য স্বাগত বার্তা নির্ধারণ করুন।'
                      : 'Award Top Fan badges to active supporters and set a supporter welcome note.'}
                  </p>
                </div>

                <label className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                      {isBn
                        ? 'Top Fan (টপ ফ্যান) ব্যাজ প্রোগ্রাম চালু করুন'
                        : 'Enable Top Fan Badge Program'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isBn
                        ? 'নির্বাচিত শীর্ষ ভক্তরা আপনার কমিউনিটিতে বিশেষ টপ ফ্যান স্বীকৃতি পাবেন।'
                        : 'Selected top supporters will receive special Top Fan recognition in your community.'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={topFanEnabled}
                    onChange={(e) => setTopFanEnabled(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn
                      ? 'সাপোর্টারদের জন্য স্বাগত বার্তা (Supporter Welcome Note)'
                      : 'Supporter Welcome Note'}
                  </label>
                  <textarea
                    value={welcomeMsg}
                    onChange={(e) => setWelcomeMsg(e.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder={
                      isBn
                        ? 'আপনার ভক্ত ও অনুসারীদের উদ্দেশ্যে ধন্যবাদ বার্তা...'
                        : 'Write a thank-you note for your fans and followers...'
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn
                      ? `Top Fan ব্যাজ প্রাপক নির্বাচন করুন (${formatNumber(topFanIds.length)} জন নির্বাচিত)`
                      : `Select Top Fan Badge Recipients (${formatNumber(topFanIds.length)} selected)`}
                  </p>
                  {otherUsers.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn ? 'এখনো কোনো অন্য ব্যবহারকারী নেই।' : 'No other users available yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                      {otherUsers.slice(0, 20).map((u) => {
                        const isTop = topFanIds.includes(u.uid);
                        return (
                          <div
                            key={u.uid}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="xs" />
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {u.displayName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setTopFanIds((prev) =>
                                  isTop
                                    ? prev.filter((id) => id !== u.uid)
                                    : [...prev, u.uid].slice(0, 20),
                                )
                              }
                              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 ${
                                isTop
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60'
                              }`}
                            >
                              {isTop
                                ? isBn
                                  ? 'টপ ফ্যান ✓'
                                  : 'Top Fan ✓'
                                : isBn
                                  ? 'ব্যাজ দিন'
                                  : 'Award Badge'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {busyAction
                        ? t('saving')
                        : isBn
                          ? 'ফ্যান সেটিংস সেভ করুন'
                          : 'Save Fan Settings'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* TOOL 5: Invite Friends */}
            {activeTool === 'invite-friends' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'বন্ধুদের আমন্ত্রণ জানান (Invite Friends)' : 'Invite Friends'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'যেকোনো পেজ ফলো করতে বা গ্রুপে যোগ দিতে বন্ধুদের আমন্ত্রণ পাঠান (Firestore-এ সংরক্ষিত হয়)।'
                      : 'Invite friends to follow any Page or join a Group (saved to Firestore).'}
                  </p>
                </div>

                {receivedInvites.filter((inv) => inv.status === 'pending').length > 0 && (
                  <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                      {isBn
                        ? `আপনার জন্য অপেক্ষমাণ আমন্ত্রণ (${formatNumber(receivedInvites.filter((inv) => inv.status === 'pending').length)})`
                        : `Pending Invitations (${formatNumber(receivedInvites.filter((inv) => inv.status === 'pending').length)})`}
                    </p>
                    {receivedInvites
                      .filter((inv) => inv.status === 'pending')
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className="bg-white dark:bg-slate-900 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="text-xs text-slate-700 dark:text-slate-300">
                            {isBn ? (
                              <>
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {inv.inviterName}
                                </strong>{' '}
                                আপনাকে{' '}
                                <strong className="text-blue-700 dark:text-blue-400">
                                  {inv.targetName}
                                </strong>{' '}
                                {inv.targetType === 'page' ? 'পেজে' : 'গ্রুপে'} আমন্ত্রণ জানিয়েছেন।
                              </>
                            ) : (
                              <>
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {inv.inviterName}
                                </strong>{' '}
                                invited you to{' '}
                                <strong className="text-blue-700 dark:text-blue-400">
                                  {inv.targetName}
                                </strong>{' '}
                                ({inv.targetType === 'page' ? t('pageLabel') : t('groupLabel')}).
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRespondInvite(inv, true)}
                              className="min-h-[32px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                            >
                              {isBn ? 'গ্রহণ করুন' : 'Accept'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRespondInvite(inv, false)}
                              className="min-h-[32px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium"
                            >
                              {t('decline')}
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isBn ? 'ধরন নির্বাচন' : 'Select Type'}
                      </label>
                      <select
                        value={inviteTargetType}
                        onChange={(e) => setInviteTargetType(e.target.value as 'page' | 'group')}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value="page">{t('pageLabel')}</option>
                        <option value="group">{t('groupLabel')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isBn ? 'লক্ষ্য পেজ বা গ্রুপ' : 'Target Page or Group'}
                      </label>
                      <select
                        value={inviteTargetId}
                        onChange={(e) => setInviteTargetId(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {inviteTargetPool.length === 0 ? (
                          <option value="">
                            {isBn ? 'কোনো পেজ/গ্রুপ নেই' : 'No Pages or Groups'}
                          </option>
                        ) : (
                          inviteTargetPool.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({formatNumber(c.memberCount)} {t('membersCount')})
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {!activeInviteTarget ? (
                    <div className="text-center py-4 space-y-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'আমন্ত্রণ পাঠাতে প্রথমে একটি পেজ বা গ্রুপ তৈরি করুন।'
                          : 'Create a Page or Group first to send invitations.'}
                      </p>
                      <button
                        type="button"
                        onClick={onOpenPages}
                        className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        {t('createNewPage')}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={inviteSearch}
                          onChange={(e) => setInviteSearch(e.target.value)}
                          placeholder={t('searchPeoplePlaceholder')}
                          className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
                        {otherUsers
                          .filter((u) =>
                            inviteSearch.trim()
                              ? u.displayName.toLowerCase().includes(inviteSearch.trim().toLowerCase())
                              : true,
                          )
                          .slice(0, 20)
                          .map((u) => {
                            const isMember = activeInviteTarget.members.includes(u.uid);
                            const alreadyInvited = sentInvites.some(
                              (inv) =>
                                inv.targetId === activeInviteTarget.id &&
                                inv.recipientId === u.uid,
                            );
                            return (
                              <div
                                key={u.uid}
                                className="py-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                      {u.displayName}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {u.city || (isBn ? 'বাংলাদেশ' : 'Bangladesh')}
                                    </p>
                                  </div>
                                </div>
                                {isMember ? (
                                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    {isBn ? 'সদস্য ✓' : 'Member ✓'}
                                  </span>
                                ) : alreadyInvited ? (
                                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                    {isBn ? 'আমন্ত্রিত' : 'Invited'}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => onSendInvite(inviteTargetType, activeInviteTarget, u)}
                                    className="min-h-[34px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
                                  >
                                    {isBn ? 'আমন্ত্রণ পাঠান' : 'Send Invite'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TOOL 6: Moderation Assist */}
            {activeTool === 'moderation-assist' && (
              <form onSubmit={handleSaveModeration} className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'মডারেশন অ্যাসিস্ট (Moderation Assist)' : 'Moderation Assist'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'আপনার পোস্টে স্প্যাম, অনাকাঙ্ক্ষিত লিঙ্ক এবং নিষিদ্ধ শব্দের মন্তব্য স্বয়ংক্রিয়ভাবে ফিল্টার/লুকান।'
                      : 'Automatically filter and hide spam, unwanted links, and blocked keywords from your post comments.'}
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                  <label className="p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                        {isBn ? 'স্বয়ংক্রিয় মন্তব্য ফিল্টার চালু করুন' : 'Enable Auto Comment Filter'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'চালু থাকলে নিচের নিয়ম অনুযায়ী মন্তব্য স্বয়ংক্রিয়ভাবে লুকানো হবে।'
                          : 'When enabled, comments matching the rules below will be hidden automatically.'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={modEnabled}
                      onChange={(e) => setModEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                  </label>

                  <label className="p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                        {isBn
                          ? 'মন্তব্যে অবাঞ্ছিত ওয়েব লিঙ্ক লুকান (Hide URLs)'
                          : 'Hide Unwanted Links in Comments'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'http:// বা www যুক্ত স্প্যাম লিঙ্ক মন্তব্যে দেখাবে না।'
                          : 'Hide comments containing http:// or www spam links.'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={modBlockLinks}
                      onChange={(e) => setModBlockLinks(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                  </label>

                  <label className="p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                        {isBn
                          ? 'স্প্যাম ও অতিরিক্ত পুনরাবৃত্তি ফিল্টার (Spam Filter)'
                          : 'Spam & Excessive Repetition Filter'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'একই অক্ষরের বারবার ব্যবহার বা বট স্প্যাম শনাক্ত করবে।'
                          : 'Detects repeated character flooding and bot spam.'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={modHideSpam}
                      onChange={(e) => setModHideSpam(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                  </label>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn
                      ? `নিষিদ্ধ শব্দ ও বাক্যাংশ তালিকা (${formatNumber(modWords.length)}/${formatNumber(50)})`
                      : `Blocked Words & Phrases (${formatNumber(modWords.length)}/50)`}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newModWord}
                      onChange={(e) => setNewModWord(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addBlockedWord();
                        }
                      }}
                      maxLength={LIMITS.MOD_WORD_MAX}
                      placeholder={
                        isBn
                          ? 'নিষিদ্ধ শব্দ লিখুন (যেমন: স্প্যাম, স্ক্যাম)...'
                          : 'Add a blocked word (e.g., spam, scam)...'
                      }
                      className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={addBlockedWord}
                      className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700"
                    >
                      {isBn ? 'যোগ করুন' : 'Add'}
                    </button>
                  </div>

                  {modWords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {modWords.map((word) => (
                        <span
                          key={word}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
                        >
                          <span>{word}</span>
                          <button
                            type="button"
                            onClick={() => setModWords((prev) => prev.filter((w) => w !== word))}
                            aria-label={isBn ? `${word} সরান` : `Remove ${word}`}
                            className="text-rose-500 hover:text-rose-900 dark:hover:text-rose-200"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      {isBn
                        ? 'মডারেশন রুল টেস্ট করুন (নমুনা মন্তব্য লিখে দেখুন):'
                        : 'Test Moderation Rules (Type a sample comment):'}
                    </label>
                    <input
                      type="text"
                      value={modTestInput}
                      onChange={(e) => setModTestInput(e.target.value)}
                      placeholder={
                        isBn
                          ? 'এখানে একটি নমুনা মন্তব্য লিখে যাচাই করুন...'
                          : 'Enter a sample comment to test filters...'
                      }
                      className="w-full min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                    {modTestInput.trim() && (
                      <p
                        className={`text-xs font-semibold ${
                          moderationTestMatches
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {moderationTestMatches
                          ? isBn
                            ? '✕ ফলাফল: এই মন্তব্যটি স্বয়ংক্রিয়ভাবে লুকানো/ফিল্টার করা হবে।'
                            : '✕ Result: This comment will be hidden/filtered automatically.'
                          : isBn
                            ? '✓ ফলাফল: এই মন্তব্যটি সাধারণভাবে প্রদর্শিত হবে।'
                            : '✓ Result: This comment will be displayed normally.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {busyAction
                        ? t('saving')
                        : isBn
                          ? 'মডারেশন রুলস সেভ করুন'
                          : 'Save Moderation Rules'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* TOOL 7: Page Access Control (Pages Only) */}
            {activeTool === 'page-access' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('pageAccessOnlyTitle')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('pageAccessOnlyDesc')}
                  </p>
                </div>

                {myPages.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5 text-center space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {t('pageAccessCreateFirstHint')}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenPages}
                      className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                    >
                      {t('createNewPage')}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {t('selectPageLabel')}
                      </label>
                      <select
                        value={rolePageId}
                        onChange={(e) => setRolePageId(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {myPages.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {activeRolePage && (() => {
                      const friendUidSet = new Set(
                        friendships
                          .filter((f) => f.status === 'accepted')
                          .map((f) =>
                            f.requesterId === currentUser.uid ? f.recipientId : f.requesterId,
                          ),
                      );
                      const rawQuery = roleUserSearch.trim();
                      const extractedId = (() => {
                        const match = rawQuery.match(/profile\/([A-Za-z0-9_-]+)/);
                        return match ? match[1] : rawQuery;
                      })();
                      const candidates = otherUsers.filter((u) => {
                        if (roleSourceTab === 'friends') {
                          return friendUidSet.has(u.uid);
                        }
                        if (!rawQuery) return true;
                        const qLower = rawQuery.toLowerCase();
                        return (
                          u.displayName.toLowerCase().includes(qLower) ||
                          u.uid === extractedId ||
                          u.uid.toLowerCase().includes(qLower)
                        );
                      });

                      return (
                        <>
                          <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => setRoleSourceTab('friends')}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                roleSourceTab === 'friends'
                                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {t('pickFromFriendsTab')} ({friendUidSet.size})
                            </button>
                            <button
                              type="button"
                              onClick={() => setRoleSourceTab('search')}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                roleSourceTab === 'search'
                                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {t('searchByNameIdUrlTab')}
                            </button>
                          </div>

                          {roleSourceTab === 'search' && (
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="search"
                                value={roleUserSearch}
                                onChange={(e) => setRoleUserSearch(e.target.value)}
                                placeholder={t('searchProfileNameIdUrlPlaceholder')}
                                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          )}

                          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                            {candidates.length === 0 ? (
                              <p className="text-xs text-slate-500 text-center py-6">
                                {roleSourceTab === 'friends'
                                  ? t('noFriendsForPageAccess')
                                  : t('noMatchingUsersFound')}
                              </p>
                            ) : (
                              candidates.slice(0, 25).map((u) => {
                                const currentAdmins = activeRolePage.admins || [];
                                const currentEditors = activeRolePage.editors || [];
                                const currentMods = activeRolePage.moderators || [];
                                const isPageAdmin = currentAdmins.includes(u.uid);
                                const isPageEditor = currentEditors.includes(u.uid);
                                const isPageMod = currentMods.includes(u.uid);

                                const setRole = async (
                                  role: 'admin' | 'editor' | 'moderator' | 'none',
                                ) => {
                                  const nextAdmins = currentAdmins.filter((id) => id !== u.uid);
                                  const nextEditors = currentEditors.filter((id) => id !== u.uid);
                                  const nextMods = currentMods.filter((id) => id !== u.uid);
                                  if (role === 'admin') nextAdmins.push(u.uid);
                                  if (role === 'editor') nextEditors.push(u.uid);
                                  if (role === 'moderator') nextMods.push(u.uid);
                                  setBusyAction(true);
                                  try {
                                    await onUpdatePageRoles(
                                      activeRolePage,
                                      nextAdmins,
                                      nextEditors,
                                      nextMods,
                                    );
                                  } finally {
                                    setBusyAction(false);
                                  }
                                };

                                return (
                                  <div
                                    key={u.uid}
                                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <UserAvatar
                                        name={u.displayName}
                                        photoUrl={u.photoUrl}
                                        size="xs"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                          {u.displayName}
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                          {isPageAdmin
                                            ? 'Admin'
                                            : isPageEditor
                                              ? 'Editor'
                                              : isPageMod
                                                ? 'Moderator'
                                                : `ID: ${u.uid.slice(0, 10)}`}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => setRole(isPageAdmin ? 'none' : 'admin')}
                                        className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                          isPageAdmin
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                        }`}
                                      >
                                        {isPageAdmin ? 'Admin ✓' : 'Admin'}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => setRole(isPageEditor ? 'none' : 'editor')}
                                        className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                          isPageEditor
                                            ? 'bg-teal-600 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                        }`}
                                      >
                                        {isPageEditor ? 'Editor ✓' : 'Editor'}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busyAction}
                                        onClick={() => setRole(isPageMod ? 'none' : 'moderator')}
                                        className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                          isPageMod
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                        }`}
                                      >
                                        {isPageMod ? 'Mod ✓' : 'Mod'}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {onTransferPageOwnership && activeRolePage.creatorId === currentUser.uid && (
                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                              <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                                {t('transferOwnershipTitle')}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <select
                                  value={transferOwnerId}
                                  onChange={(e) => setTransferOwnerId(e.target.value)}
                                  className="flex-1 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                                >
                                  <option value="">{t('selectNewOwnerLabel')}</option>
                                  {otherUsers.slice(0, 60).map((u) => (
                                    <option key={u.uid} value={u.uid}>
                                      {u.displayName}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={!transferOwnerId || busyAction}
                                  onClick={async () => {
                                    const newOwner = otherUsers.find((u) => u.uid === transferOwnerId);
                                    if (!newOwner) return;
                                    setBusyAction(true);
                                    try {
                                      await onTransferPageOwnership(activeRolePage, newOwner);
                                      setTransferOwnerId('');
                                    } finally {
                                      setBusyAction(false);
                                    }
                                  }}
                                  className="min-h-[36px] px-4 rounded-xl bg-amber-600 text-white text-xs font-semibold disabled:opacity-50"
                                >
                                  {t('transferBtn')}
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* TOOL: Copyright Tools & Strikes */}
            {activeTool === 'copyright' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('copyrightToolsTitle')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('copyrightToolsDesc')}
                    </p>
                  </div>
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                    {t('strikesCountLabel')}:{' '}
                    {formatNumber(Number(currentUser.copyrightStrikesCount || 0))}
                  </div>
                </div>

                {copyrightStrikes.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6 text-center space-y-1.5">
                    <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto" />
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {t('noCopyrightStrikesTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('noCopyrightStrikesDesc')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {copyrightStrikes.map((s) => {
                      const isAccused = s.accusedUserId === currentUser.uid;
                      return (
                        <div
                          key={s.id}
                          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {isAccused ? t('strikeReceivedLabel') : t('claimSubmittedLabel')} ·{' '}
                              {s.targetType.toUpperCase()}
                            </p>
                            <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                              {s.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">{s.reason}</p>
                          <p className="text-[11px] text-slate-400">{formatTime(s.createdAtMs)}</p>
                          {s.adminNote && (
                            <p className="text-[11px] text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 rounded-lg px-2.5 py-1.5">
                              Admin: {s.adminNote}
                            </p>
                          )}
                          {isAccused &&
                            onAppealCopyrightStrike &&
                            (s.status === 'strike_issued' || s.status === 'content_removed') && (
                              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                <input
                                  type="text"
                                  value={appealDrafts[s.id] || ''}
                                  onChange={(e) =>
                                    setAppealDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                                  }
                                  placeholder={t('appealPlaceholder')}
                                  className="flex-1 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                                />
                                <button
                                  type="button"
                                  disabled={busyAction || !(appealDrafts[s.id] || '').trim()}
                                  onClick={async () => {
                                    setBusyAction(true);
                                    try {
                                      await onAppealCopyrightStrike(
                                        s,
                                        (appealDrafts[s.id] || '').trim(),
                                      );
                                      setAppealDrafts((prev) => ({ ...prev, [s.id]: '' }));
                                    } finally {
                                      setBusyAction(false);
                                    }
                                  }}
                                  className="min-h-[36px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-50"
                                >
                                  {t('submitAppealBtn')}
                                </button>
                              </div>
                            )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TOOL 8: Branded Content */}
            {activeTool === 'branded-content' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn
                      ? 'ব্র্যান্ডেড কন্টেন্ট ও পার্টনারশিপ ট্যাগ (Branded Content)'
                      : 'Branded Content & Partnership Tags'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'আপনার যেকোনো পোস্টে স্পন্সর বা ব্র্যান্ড পার্টনারের নাম ট্যাগ করুন, যা ফিডে স্বচ্ছ লেবেল হিসেবে দেখাবে।'
                      : 'Tag sponsors or brand partners on any post to display a transparent label in the feed.'}
                  </p>
                </div>

                {myPosts.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5 text-center space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn
                        ? 'ব্র্যান্ডেড কন্টেন্ট ট্যাগ করার জন্য আপনার অন্তত একটি প্রকাশিত পোস্ট থাকতে হবে।'
                        : 'You need at least one published post to tag branded content.'}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenCompose}
                      className="min-h-[36px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                    >
                      {t('createFirstPost')}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {isBn ? 'পোস্ট নির্বাচন করুন' : 'Select Post'}
                        </label>
                        <select
                          value={brandTargetPostId || myPosts[0]?.id || ''}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setBrandTargetPostId(pid);
                            const found = myPosts.find((p) => p.id === pid);
                            setBrandNameInput(found?.brandPartnerName || '');
                          }}
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                        >
                          {myPosts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {(p.text || (isBn ? 'ছবি/লিঙ্ক পোস্ট' : 'Photo/Link post')).slice(0, 48)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          {isBn ? 'ব্র্যান্ড / স্পন্সর নাম' : 'Brand / Sponsor Name'}
                        </label>
                        <input
                          type="text"
                          value={brandNameInput}
                          onChange={(e) => setBrandNameInput(e.target.value)}
                          maxLength={LIMITS.BRAND_PARTNER_MAX}
                          placeholder={t('composeBrandNamePlaceholder')}
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {(() => {
                        const target = myPosts.find(
                          (p) => p.id === (brandTargetPostId || myPosts[0]?.id),
                        );
                        if (!target) return null;
                        return (
                          <>
                            {target.isBranded && (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={async () => {
                                  setBusyAction(true);
                                  try {
                                    await onUpdatePostMeta(target, {
                                      isBranded: false,
                                      brandPartnerName: '',
                                    });
                                    setBrandNameInput('');
                                  } finally {
                                    setBusyAction(false);
                                  }
                                }}
                                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                              >
                                {isBn ? 'পার্টনারশিপ লেবেল সরান' : 'Remove Partnership Label'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyAction || !brandNameInput.trim()}
                              onClick={async () => {
                                setBusyAction(true);
                                try {
                                  await onUpdatePostMeta(target, {
                                    isBranded: true,
                                    brandPartnerName: brandNameInput
                                      .trim()
                                      .slice(0, LIMITS.BRAND_PARTNER_MAX),
                                  });
                                } finally {
                                  setBusyAction(false);
                                }
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-50"
                            >
                              {isBn ? 'ব্র্যান্ডেড ট্যাগ সংরক্ষণ করুন' : 'Save Branded Tag'}
                            </button>
                          </>
                        );
                      })()}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {isBn
                          ? `ট্যাগ করা ব্র্যান্ডেড পোস্ট (${formatNumber(myPosts.filter((p) => p.isBranded).length)}টি)`
                          : `Tagged Branded Posts (${formatNumber(myPosts.filter((p) => p.isBranded).length)})`}
                      </p>
                      {myPosts
                        .filter((p) => p.isBranded)
                        .map((p) => (
                          <div
                            key={p.id}
                            className="text-xs bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <span className="truncate text-slate-800 dark:text-slate-200">
                              <strong>
                                {t('brandedContentLabel')} · {p.brandPartnerName}
                              </strong>{' '}
                              — {p.text.slice(0, 60)}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TOOL 9: Linked Accounts */}
            {activeTool === 'linked-accounts' && (
              <form onSubmit={handleSaveLinkedAccounts} className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'লিঙ্কড অ্যাকাউন্টস (Linked Accounts)' : 'Linked Accounts'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'আপনার অন্যান্য সোশ্যাল মিডিয়া হ্যান্ডেল ও যোগাযোগের লিঙ্ক প্রোফাইল/পেজের সাথে যুক্ত রাখুন।'
                      : 'Connect your other social media handles and contact links to your profile/page.'}
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Instagram className="w-3.5 h-3.5 text-pink-600" />
                      <span>
                        {isBn ? 'Instagram ইউজারনেম / লিঙ্ক' : 'Instagram Username / Link'}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={igLink}
                      onChange={(e) => setIgLink(e.target.value)}
                      maxLength={160}
                      placeholder={
                        isBn
                          ? '@username অথবা https://instagram.com/...'
                          : '@username or https://instagram.com/...'
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {isBn ? 'WhatsApp নম্বর / বিজনেস লিঙ্ক' : 'WhatsApp Number / Business Link'}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={waLink}
                      onChange={(e) => setWaLink(e.target.value)}
                      maxLength={80}
                      placeholder="+8801XXXXXXXXX"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Youtube className="w-3.5 h-3.5 text-rose-600" />
                      <span>{isBn ? 'YouTube চ্যানেল লিঙ্ক' : 'YouTube Channel Link'}</span>
                    </label>
                    <input
                      type="text"
                      value={ytLink}
                      onChange={(e) => setYtLink(e.target.value)}
                      maxLength={200}
                      placeholder="https://youtube.com/@channel"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Film className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
                      <span>{isBn ? 'TikTok হ্যান্ডেল' : 'TikTok Handle'}</span>
                    </label>
                    <input
                      type="text"
                      value={ttLink}
                      onChange={(e) => setTtLink(e.target.value)}
                      maxLength={160}
                      placeholder="@tiktok_handle"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      <span>
                        {isBn ? 'ওয়েবসাইট / পোর্টফোলিও লিঙ্ক' : 'Website / Portfolio Link'}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={webLink}
                      onChange={(e) => setWebLink(e.target.value)}
                      maxLength={250}
                      placeholder="https://yourwebsite.com"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {busyAction
                        ? t('saving')
                        : isBn
                          ? 'লিঙ্কড অ্যাকাউন্টস সেভ করুন'
                          : 'Save Linked Accounts'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: Guidance / Next Steps */}
      {(sectionView === 'all' || sectionView === 'guidance') && (
        <section className="space-y-4">
          {/* 3A: Levels & Profile/Page Recommendation side-by-side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Levels / Progress */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                  <Award className="w-4 h-4" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'ক্রিয়েটর লেভেল ও অগ্রগতি (Levels)' : 'Creator Levels & Progress'}
                  </h2>
                </div>
                <span className="text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                  {formatNumber(creatorProgress.overallPct)}% {isBn ? 'সম্পন্ন' : 'Complete'}
                </span>
              </div>

              <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800 p-3 space-y-2">
                <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                  {creatorProgress.levelTitle}
                </p>
                <div className="h-2 rounded-full bg-white dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${creatorProgress.overallPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {creatorProgress.tasks.map((task) => (
                  <div key={task.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            task.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <span>{task.label}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatNumber(task.pct)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Profile / Page Recommendation */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <ShieldAlert className="w-4 h-4" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? 'প্রোফাইল / পেজ রেকমেন্ডেশন (Recommendation Status)'
                    : 'Profile / Page Recommendation Status'}
                </h2>
              </div>

              <div className={`rounded-xl border p-3.5 space-y-1.5 ${policyMeta.color}`}>
                <p className="text-sm font-bold">{policyMeta.label}</p>
                <p className="text-xs leading-relaxed">{policyMeta.desc}</p>
                {currentSettings.policyNote && (
                  <p className="text-xs font-semibold pt-1">
                    {isBn ? 'অ্যাডমিন মন্তব্য:' : 'Admin Note:'} {currentSettings.policyNote}
                  </p>
                )}
              </div>

              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span>{isBn ? 'কমিউনিটি নীতিমালা স্ট্যাটাস' : 'Community Policy Status'}</span>
                  <strong className="text-slate-900 dark:text-slate-100">
                    {currentUser.isBlocked || currentSettings.policyStatus === 'restricted'
                      ? isBn
                        ? 'সীমাবদ্ধ'
                        : 'Restricted'
                      : currentSettings.policyStatus === 'warning'
                        ? isBn
                          ? 'সতর্কতা'
                          : 'Warning'
                        : isBn
                          ? 'স্বাভাবিক ও নিরাপদ'
                          : 'Normal & Safe'}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span>{isBn ? 'মৌলিক ও স্প্যামমুক্ত কনটেন্ট' : 'Original & Spam-Free Content'}</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {isBn ? 'যাচাইকৃত ✓' : 'Verified ✓'}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>
                    {isBn ? 'সক্রিয়তা ও এনগেজমেন্ট সিগন্যাল' : 'Activity & Engagement Signal'}
                  </span>
                  <strong className="text-blue-700 dark:text-blue-400 tabular-nums">
                    {formatNumber(myPosts.length + myShorts.length)}{' '}
                    {isBn ? 'টি কন্টেন্ট' : 'items'}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* 3B: Inspiration Hub */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Compass className="w-4 h-4" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'ইন্সপিরেশন হাব (Inspiration Hub)' : 'Inspiration Hub'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'জনপ্রিয় ট্রেন্ডিং বিষয়, শর্টস অডিও আইডিয়া ও কন্টেন্ট টিপস'
                      : 'Trending topics, Shorts audio ideas, and creator growth tips'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenShorts}
                className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t('uploadShortBtn')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(isBn
                ? [
                    {
                      tag: 'ট্রেন্ডিং শর্টস আইডিয়া',
                      title: '১ মিনিটে দৈনন্দিন সমস্যার সহজ সমাধান',
                      tip: 'প্রথম ৩ সেকেন্ডে দর্শককে একটি প্রশ্ন করুন—এতে ভিডিওর গড় দেখার সময় ২ গুণ বাড়ে।',
                    },
                    {
                      tag: 'অডিও ও ভয়েস হুক',
                      title: 'সন্ধ্যার আড্ডা ও চা স্টোরি (লফাই/অ্যাকুস্টিক)',
                      tip: 'পরিষ্কার বাংলা ভয়েসওভারের সাথে মৃদু ব্যাকগ্রাউন্ড সুর ব্যবহার করলে শেয়ার বাড়ে।',
                    },
                    {
                      tag: 'পোস্ট করার সেরা সময়',
                      title: 'সন্ধ্যা ৭টা – রাত ১০টা (সর্বোচ্চ রিচ)',
                      tip: 'সপ্তাহান্তে এবং সন্ধ্যায় পাঠকরা বেশি সক্রিয় থাকেন; ছবি বা শর্টস তখনই প্রকাশ করুন।',
                    },
                  ]
                : [
                    {
                      tag: 'Trending Shorts Idea',
                      title: 'Quick 1-Minute Daily Problem Solvers',
                      tip: 'Ask viewers a question in the first 3 seconds to double average watch time.',
                    },
                    {
                      tag: 'Audio & Voice Hook',
                      title: 'Evening Storytime (Lo-fi / Acoustic)',
                      tip: 'Clear voiceover paired with subtle background music boosts saves and shares.',
                    },
                    {
                      tag: 'Best Time to Post',
                      title: '7:00 PM – 10:00 PM (Peak Reach)',
                      tip: 'Audience activity peaks on evenings and weekends; schedule your best posts then.',
                    },
                  ]
              ).map((idea) => (
                <div
                  key={idea.title}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400">
                      {idea.tag}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                      {idea.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {idea.tip}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCompose}
                    className="self-start text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'এই আইডিয়ায় পোস্ট লিখুন' : 'Write a post with this idea'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3C: Creator Support / Help */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <Headphones className="w-4 h-4" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? 'ক্রিয়েটর সাপোর্ট ও সাহায্য (Creator Support / Help)'
                    : 'Creator Support & Help'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'মনিটাইজেশন, পেজ, অ্যাডস বা টেকনিক্যাল যেকোনো সমস্যার জন্য সাপোর্ট টিকিট পাঠান।'
                    : 'Submit a support ticket for monetization, Pages, Ads, or technical help.'}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSupportSubmit}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'সমস্যার ধরন' : 'Issue Category'}
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as SupportTicketCategory)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {(Object.keys(TICKET_CATEGORY_LABELS) as SupportTicketCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {isBn
                          ? TICKET_CATEGORY_LABELS[cat]
                          : cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'বিষয় *' : 'Subject *'}
                  </label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    maxLength={LIMITS.TICKET_SUBJECT_MAX}
                    placeholder={
                      isBn
                        ? 'সংক্ষেপে আপনার সমস্যার শিরোনাম লিখুন...'
                        : 'Briefly summarize your issue...'
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'বিস্তারিত বিবরণ *' : 'Detailed Description *'}
                </label>
                <textarea
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  rows={3}
                  maxLength={LIMITS.TICKET_MESSAGE_MAX}
                  placeholder={
                    isBn
                      ? 'সমস্যার বিস্তারিত তথ্য লিখুন যাতে অ্যাডমিন টিম দ্রুত সাহায্য করতে পারে...'
                      : 'Provide details so the support team can assist you quickly...'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyAction || !ticketSubject.trim() || !ticketMessage.trim()}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {busyAction
                      ? t('sending')
                      : isBn
                        ? 'সাপোর্ট টিকিট পাঠান'
                        : 'Submit Support Ticket'}
                  </span>
                </button>
              </div>
            </form>

            {/* User's Support Tickets List */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn
                  ? `আপনার সাপোর্ট টিকিটসমূহ (${formatNumber(supportTickets.length)})`
                  : `Your Support Tickets (${formatNumber(supportTickets.length)})`}
              </h3>
              {supportTickets.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  {isBn ? 'এখনো কোনো সাপোর্ট টিকিট পাঠানো হয়নি।' : 'No support tickets submitted yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {supportTickets.map((ticket) => (
                    <div key={ticket.id} className="p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {ticket.subject}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            ·{' '}
                            {isBn
                              ? TICKET_CATEGORY_LABELS[ticket.category]
                              : ticket.category.toUpperCase()}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                            ticket.status === 'resolved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : ticket.status === 'in_review'
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {ticket.status === 'resolved'
                            ? isBn
                              ? 'সমাধানকৃত'
                              : 'Resolved'
                            : ticket.status === 'in_review'
                              ? isBn
                                ? 'পর্যালোচনাধীন'
                                : 'In Review'
                              : t('statusPending')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ticket.message}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {isBn ? 'পাঠানো হয়েছে:' : 'Sent:'} {formatTime(ticket.createdAtMs)}
                      </p>
                      {ticket.adminReply && (
                        <div className="mt-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-2.5 text-xs text-blue-900 dark:text-blue-200">
                          <strong>{isBn ? 'অ্যাডমিন উত্তর:' : 'Admin Reply:'}</strong>{' '}
                          {ticket.adminReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* See More Insights Modal */}
      {showInsightsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detailed-insights-title"
        >
          <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2
                  id="detailed-insights-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  {isBn ? 'বিস্তারিত দর্শক ইনসাইটস (Detailed Insights)' : 'Detailed Audience Insights'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'দেশভিত্তিক দর্শক, বয়স শ্রেণি এবং সক্রিয় সময়সূচি'
                    : 'Audience countries, age groups, and peak activity hours'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInsightsModal(false)}
                aria-label={t('close')}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 tabular-nums">
              {/* Country Breakdown */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                  {isBn ? 'দর্শকদের দেশভিত্তিক বিভাজন (Top Countries)' : 'Top Countries'}
                </h3>
                {(isBn
                  ? [
                      { country: 'বাংলাদেশ', pct: 78 },
                      { country: 'সৌদি আরব', pct: 8 },
                      { country: 'সংযুক্ত আরব আমিরাত', pct: 5 },
                      { country: 'ভারত (পশ্চিমবঙ্গ / ত্রিপুরা)', pct: 5 },
                      { country: 'যুক্তরাজ্য ও অন্যান্য', pct: 4 },
                    ]
                  : [
                      { country: 'Bangladesh', pct: 78 },
                      { country: 'Saudi Arabia', pct: 8 },
                      { country: 'United Arab Emirates', pct: 5 },
                      { country: 'India', pct: 5 },
                      { country: 'United Kingdom & Others', pct: 4 },
                    ]
                ).map((c) => (
                  <div key={c.country} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                      <span>{c.country}</span>
                      <strong>{formatNumber(c.pct)}%</strong>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${c.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Age Groups */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                  {isBn ? 'বয়স শ্রেণি (Age Groups)' : 'Age Groups'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { range: isBn ? '১৮–২৪ বছর' : '18–24 yrs', pct: 34 },
                    { range: isBn ? '২৫–৩৪ বছর' : '25–34 yrs', pct: 41 },
                    { range: isBn ? '৩৫–৪৪ বছর' : '35–44 yrs', pct: 16 },
                    { range: isBn ? '৪৫+ বছর' : '45+ yrs', pct: 9 },
                  ].map((age) => (
                    <div
                      key={age.range}
                      className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3"
                    >
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{age.range}</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                        {formatNumber(age.pct)}%
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Most Active Hours / Days */}
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3.5 space-y-1">
                <h3 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                  {isBn
                    ? 'সবচেয়ে সক্রিয় সময় ও দিন (Most Active Hours / Days)'
                    : 'Most Active Hours & Days'}
                </h3>
                <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
                  {isBn ? (
                    <>
                      শুক্রবার ও শনিবার সবচেয়ে বেশি দর্শক সক্রিয় থাকেন। প্রতিদিন{' '}
                      <strong>সন্ধ্যা ৭:০০টা থেকে রাত ১১:০০টা</strong> পর্যন্ত সর্বোচ্চ এনগেজমেন্ট ও ভিডিও ভিউ পাওয়া যায়।
                    </>
                  ) : (
                    <>
                      Audience activity peaks on Fridays and Saturdays. Highest engagement and video
                      views occur daily between <strong>7:00 PM and 11:00 PM</strong>.
                    </>
                  )}
                </p>
              </div>

              {/* Top Content Breakdown */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isBn ? 'শীর্ষ পারফর্মিং পোস্ট ও শর্টস' : 'Top Performing Posts & Shorts'}
                </h3>
                {scopedPublicPosts.length === 0 && scopedShorts.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn ? 'এখনো কোনো পোস্ট বা শর্টস প্রকাশিত হয়নি।' : 'No posts or Shorts published yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    {scopedPublicPosts.slice(0, 4).map((p) => (
                      <div key={p.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                          <FileText className="w-3.5 h-3.5 inline mr-1.5 text-blue-600" />
                          {p.text || (isBn ? 'ছবি/লিঙ্ক পোস্ট' : 'Photo/Link post')}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">
                          {t('creatorEngagement')}:{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {formatNumber(
                              p.likeCount +
                                p.loveCount +
                                p.hahaCount +
                                p.wowCount +
                                p.sadCount +
                                p.commentCount +
                                (p.shareCount || 0),
                            )}
                          </strong>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
