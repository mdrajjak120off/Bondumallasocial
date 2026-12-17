import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Compass,
  DollarSign,
  Edit3,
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
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import {
  AdCampaign,
  AdPackage,
  Community,
  CreatorSettings,
  FanEngagementTools,
  Friendship,
  LIMITS,
  LinkedAccounts,
  ModerationRuleSettings,
  MonetizationProgramStatus,
  MonetizationSettings,
  PageInvite,
  PaymentConfig,
  Post,
  ShortVideo,
  SupportTicket,
  SupportTicketCategory,
  UserProfile,
} from '../types/social';
import { formatBanglaTime, toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';

export type CreatorToolId =
  | 'monetization'
  | 'ad-center'
  | 'content-library'
  | 'fan-engagement'
  | 'invite-friends'
  | 'moderation-assist'
  | 'page-access'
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
  ) => Promise<void>;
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
      welcomeMessage: 'আমাদের সাথে যুক্ত থাকার জন্য ও কন্টেন্টে সমর্থন দেওয়ার জন্য আন্তরিক ধন্যবাদ!',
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
  in_progress: { label: 'অগ্রগতি চলমান', badge: 'bg-slate-100 text-slate-700' },
  eligible: { label: 'আবেদনযোগ্য', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  pending_review: { label: 'পর্যালোচনাধীন', badge: 'bg-amber-50 text-amber-700 border border-amber-200' },
  enabled: { label: 'চালু আছে', badge: 'bg-blue-50 text-blue-700 border border-blue-200' },
};

const TICKET_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  monetization: 'মনিটাইজেশন সমস্যা',
  account: 'অ্যাকাউন্ট ও নিরাপত্তা',
  page: 'পেজ ও অ্যাক্সেস রোল',
  ads: 'অ্যাডস ও পেমেন্ট',
  policy: 'রেকমেন্ডেশন ও নীতিমালা',
  technical: 'টেকনিক্যাল সমস্যা',
  other: 'অন্যান্য',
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
  onSaveCreatorSettings,
  onUpdatePageRoles,
  onSendInvite,
  onRespondInvite,
  onUpdatePostMeta,
  onDeletePost,
  onDeleteShort,
  onSubmitSupportTicket,
  onOpenAdsManager,
  onOpenCompose,
  onOpenShorts,
  onOpenPages,
  onOpenProfile,
}: CreatorDashboardViewProps) {
  const [sectionView, setSectionView] = useState<'all' | 'insights' | 'tools' | 'guidance'>('all');
  const [selectedScopeId, setSelectedScopeId] = useState<string>(currentUser.uid);
  const [period, setPeriod] = useState<'7d' | '28d' | 'all'>('28d');
  const [showInsightsModal, setShowInsightsModal] = useState(false);

  const [activeTool, setActiveTool] = useState<CreatorToolId>('monetization');
  const [busyAction, setBusyAction] = useState(false);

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
  }, [myPages, rolePageId]);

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
        title: 'Stars (স্টারস গিফট)',
        desc: 'ভক্তরা আপনার পোস্ট ও শর্টসে স্টার পাঠিয়ে সরাসরি আয় করতে সাহায্য করবে।',
        requirement: `অন্তত ৫ জন ফলোয়ার ও ৩টি কনটেন্ট (বর্তমান: ${toBanglaDigits(followersCount)} ফলোয়ার, ${toBanglaDigits(contentCount)} কনটেন্ট)`,
        progress: Math.round(
          (clampPct(followersCount, 5) + clampPct(contentCount, 3)) / 2,
        ),
        autoEligible: followersCount >= 5 && contentCount >= 3,
      },
      {
        key: 'reelsAds' as const,
        title: 'Ads on Reels / Shorts (শর্টস বিজ্ঞাপন)',
        desc: 'আপনার শর্টস ভিডিওতে ইন-ফ্লো বিজ্ঞাপন প্রদর্শিত হয়ে আয়ের সুযোগ।',
        requirement: `অন্তত ২টি শর্টস ভিডিও ও ১০০+ ভিউ (বর্তমান: ${toBanglaDigits(myShorts.length)}টি শর্টস, ${toBanglaDigits(viewsCount)} ভিউ)`,
        progress: Math.round(
          (clampPct(myShorts.length, 2) + clampPct(viewsCount, 100)) / 2,
        ),
        autoEligible: myShorts.length >= 2 && viewsCount >= 100,
      },
      {
        key: 'inStream' as const,
        title: 'In-stream Ads (ইন-স্ট্রিম অ্যাডস)',
        desc: 'দীর্ঘ ভিডিও ও পেজ কন্টেন্টের ভেতর প্রি-রোল ও মিড-রোল বিজ্ঞাপন।',
        requirement: `অন্তত ১০ জন ফলোয়ার ও ১৫+ এনগেজমেন্ট (বর্তমান: ${toBanglaDigits(followersCount)} ফলোয়ার, ${toBanglaDigits(engagementCount)} এনগেজমেন্ট)`,
        progress: Math.round(
          (clampPct(followersCount, 10) + clampPct(engagementCount, 15)) / 2,
        ),
        autoEligible: followersCount >= 10 && engagementCount >= 15,
      },
      {
        key: 'subscriptions' as const,
        title: 'Subscriptions (সাবস্ক্রিপশন)',
        desc: 'মাসিক সাবস্ক্রাইবারদের জন্য এক্সক্লুসিভ পোস্ট ও টপ ফ্যান সুবিধা।',
        requirement: `অন্তত ৫ জন ফলোয়ার ও ৫টি পোস্ট (বর্তমান: ${toBanglaDigits(followersCount)} ফলোয়ার, ${toBanglaDigits(myPosts.length)} পোস্ট)`,
        progress: Math.round(
          (clampPct(followersCount, 5) + clampPct(myPosts.length, 5)) / 2,
        ),
        autoEligible: followersCount >= 5 && myPosts.length >= 5,
      },
      {
        key: 'bonuses' as const,
        title: 'Bonuses (ক্রিয়েটর বোনাস)',
        desc: 'নিয়মিত মানসম্মত বাংলা কন্টেন্ট প্রকাশের জন্য মাসিক বোনাস প্রোগ্রাম।',
        requirement: `অন্তত ৫০ এনগেজমেন্ট ও পরিচ্ছন্ন নীতিমালা (বর্তমান: ${toBanglaDigits(engagementCount)} এনগেজমেন্ট)`,
        progress: clampPct(engagementCount, 50),
        autoEligible: engagementCount >= 50 && currentSettings.policyStatus === 'clean',
      },
    ];
  }, [metrics, myPosts.length, myShorts.length, currentSettings.policyStatus]);

  // Creator Level & Milestones
  const creatorProgress = useMemo(() => {
    const hasBioAndPhoto = Boolean(currentUser.photoUrl && currentUser.bio);
    const totalPublished = myPosts.length + myShorts.length;
    const tasks = [
      {
        id: 'profile',
        label: 'প্রোফাইল ছবি ও পরিচিতি (Bio) সম্পূর্ণ করুন',
        done: hasBioAndPhoto,
        pct: (currentUser.photoUrl ? 50 : 0) + (currentUser.bio ? 50 : 0),
      },
      {
        id: 'content',
        label: `নিয়মিত কন্টেন্ট প্রকাশ করুন (${toBanglaDigits(Math.min(3, totalPublished))}/৩টি পোস্ট বা শর্টস)`,
        done: totalPublished >= 3,
        pct: Math.min(100, Math.round((totalPublished / 3) * 100)),
      },
      {
        id: 'engagement',
        label: `কমিউনিটি এনগেজমেন্ট অর্জন (${toBanglaDigits(Math.min(10, metrics.totalEngagement))}/১০)`,
        done: metrics.totalEngagement >= 10,
        pct: Math.min(100, Math.round((metrics.totalEngagement / 10) * 100)),
      },
      {
        id: 'community',
        label: `নিজের পেজ তৈরি বা ৫+ বন্ধু/ফলোয়ার যুক্ত করুন`,
        done: myPages.length >= 1 || metrics.baseFollowers >= 5,
        pct: Math.min(
          100,
          Math.max(myPages.length >= 1 ? 100 : 0, Math.round((metrics.baseFollowers / 5) * 100)),
        ),
      },
    ];
    const completedCount = tasks.filter((t) => t.done).length;
    const levelNumber = Math.min(4, completedCount + 1);
    const levelNames = [
      'লেভেল ১ · নবাগত ক্রিয়েটর',
      'লেভেল ২ · উদীয়মান ক্রিয়েটর',
      'লেভেল ৩ · সক্রিয় নির্মাতা',
      'লেভেল ৪ · তারকা ক্রিয়েটর',
    ];
    const overallPct = Math.round(tasks.reduce((s, t) => s + t.pct, 0) / tasks.length);
    return { tasks, completedCount, levelNumber, levelTitle: levelNames[levelNumber - 1], overallPct };
  }, [currentUser.photoUrl, currentUser.bio, myPosts.length, myShorts.length, metrics, myPages.length]);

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
      title: 'মনিটাইজেশন (Monetization)',
      subtitle: 'স্টারস, শর্টস অ্যাড, ইন-স্ট্রিম ও বোনাস',
      icon: DollarSign,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'ad-center',
      title: 'অ্যাড সেন্টার (Ad Center)',
      subtitle: 'পোস্ট ও পেজ বুস্ট · বিকাশ/নগদ/কার্ড',
      icon: Megaphone,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'content-library',
      title: 'কন্টেন্ট লাইব্রেরি (Content Library)',
      subtitle: 'পোস্ট, শর্টস ও সংরক্ষিত ড্রাফট',
      icon: Layers,
      accent: 'bg-indigo-50 text-indigo-700',
    },
    {
      id: 'fan-engagement',
      title: 'ফ্যান এনগেজমেন্ট (Fan Tools)',
      subtitle: 'টপ ফ্যান ব্যাজ ও সাপোর্টার বার্তা',
      icon: HeartHandshake,
      accent: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'invite-friends',
      title: 'ইনভাইট ফ্রেন্ডস (Invite Friends)',
      subtitle: 'বন্ধুদের পেজ বা গ্রুপে আমন্ত্রণ জানান',
      icon: UserPlus,
      accent: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'moderation-assist',
      title: 'মডারেশন অ্যাসিস্ট (Moderation Assist)',
      subtitle: 'স্প্যাম ও বাজে শব্দ স্বয়ংক্রিয় ফিল্টার',
      icon: ShieldCheck,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      id: 'page-access',
      title: 'পেজ ও প্রোফাইল অ্যাক্সেস (Access)',
      subtitle: 'অ্যাডমিন ও এডিটর রোল পরিচালনা',
      icon: UserCheck,
      accent: 'bg-teal-50 text-teal-700',
    },
    {
      id: 'branded-content',
      title: 'ব্র্যান্ডেড কন্টেন্ট (Branded Content)',
      subtitle: 'স্পন্সরড পার্টনারশিপ ট্যাগ ও লেবেল',
      icon: Tag,
      accent: 'bg-purple-50 text-purple-700',
    },
    {
      id: 'linked-accounts',
      title: 'লিঙ্কড অ্যাকাউন্টস (Linked Accounts)',
      subtitle: 'Instagram, WhatsApp, YouTube, TikTok',
      icon: Link2,
      accent: 'bg-cyan-50 text-cyan-700',
    },
  ];

  const policyMeta = useMemo(() => {
    if (currentUser.isBlocked || currentSettings.policyStatus === 'restricted') {
      return {
        label: 'সীমাবদ্ধ (Restricted)',
        color: 'text-rose-700 bg-rose-50 border-rose-200',
        desc: 'কমিউনিটি নীতিমালা লঙ্ঘনের কারণে রেকমেন্ডেশন সাময়িকভাবে সীমাবদ্ধ রয়েছে।',
      };
    }
    if (currentSettings.policyStatus === 'warning') {
      return {
        label: 'সতর্কতা (Warning)',
        color: 'text-amber-800 bg-amber-50 border-amber-200',
        desc: 'কিছু কন্টেন্ট নিয়ে সতর্কতা রয়েছে। মৌলিক ও পরিচ্ছন্ন কন্টেন্ট প্রকাশ করুন।',
      };
    }
    return {
      label: 'সুপারিশযোগ্য (Recommendable · Clean)',
      color: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      desc: 'আপনার প্রোফাইল/পেজ বন্ধুমেলা কমিউনিটির রেকমেন্ডেশন ফিডে প্রদর্শনের জন্য সম্পূর্ণ উপযুক্ত।',
    };
  }, [currentUser.isBlocked, currentSettings.policyStatus]);

  return (
    <div className="space-y-4">
      {/* Header + Scope & Section Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                ক্রিয়েটর ও পেজ ড্যাশবোর্ড
              </h1>
              <p className="text-xs text-slate-500">
                পারফরম্যান্স ইনসাইটস, প্রফেশনাল টুলস ও গাইডলাইন এক জায়গায়
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={effectiveScopeId}
              onChange={(e) => setSelectedScopeId(e.target.value)}
              aria-label="প্রোফাইল বা পেজ নির্বাচন করুন"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value={currentUser.uid}>
                প্রোফাইল: {currentUser.displayName}
              </option>
              {myPages.map((pg) => (
                <option key={pg.id} value={pg.id}>
                  পেজ: {pg.name}
                </option>
              ))}
            </select>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as '7d' | '28d' | 'all')}
              aria-label="সময়সীমা নির্বাচন করুন"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="7d">গত ৭ দিন</option>
              <option value="28d">গত ২৮ দিন</option>
              <option value="all">সর্বমোট</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'all', label: 'সকল বিভাগ' },
              { id: 'insights', label: 'পারফরম্যান্স ও ইনসাইটস' },
              { id: 'tools', label: 'টুলস ও অপশনসমূহ' },
              { id: 'guidance', label: 'গাইডলাইন ও সাহায্য' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSectionView(t.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                sectionView === t.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Performance / Insights */}
      {(sectionView === 'all' || sectionView === 'insights') && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>পারফরম্যান্স ও ইনসাইটস (Performance / Insights)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedPage
                  ? `পেজ "${selectedPage.name}"-এর রিয়েল-টাইম পরিসংখ্যান`
                  : 'আপনার প্রোফাইল, পোস্ট ও শর্টস ভিডিওর সামগ্রিক পরিসংখ্যান'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInsightsModal(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>বিস্তারিত ইনসাইটস দেখুন (See more insights)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>রিচ (Reach)</span>
                <Activity className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {toBanglaDigits(metrics.totalReach)}
              </p>
              <p className="text-[11px] text-slate-500">
                {toBanglaDigits(scopedPublicPosts.length)}টি পোস্ট থেকে হিসাবকৃত
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>এনগেজমেন্ট (Engagement)</span>
                <Sparkles className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {toBanglaDigits(metrics.totalEngagement)}
              </p>
              <p className="text-[11px] text-slate-500">
                লাইক {toBanglaDigits(metrics.postReactions)} · মন্তব্য {toBanglaDigits(metrics.postComments)} · শেয়ার {toBanglaDigits(metrics.postShares)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>নেট ফলোয়ার (Net Followers)</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                +{toBanglaDigits(metrics.periodNetFollowers)}
              </p>
              <p className="text-[11px] text-slate-500">
                মোট অনুসারী/বন্ধু: {toBanglaDigits(metrics.baseFollowers)} জন
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>শর্টস ও ভিডিও ভিউ</span>
                <Video className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {toBanglaDigits(metrics.shortsViews)}
              </p>
              <p className="text-[11px] text-slate-500">
                গড় দেখার সময়: {toBanglaDigits(metrics.avgWatchSec)} সেকেন্ড
              </p>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: Tools */}
      {(sectionView === 'all' || sectionView === 'tools') && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>টুলস ও প্রয়োজনীয় অপশনসমূহ (Tools)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              যেকোনো টুলে ক্লিক করে সেটিংস পরিবর্তন ও Firestore-এ সংরক্ষণ করুন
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
                      ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tool.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{tool.title}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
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
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4">
            {/* TOOL 1: Monetization */}
            {activeTool === 'monetization' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      মনিটাইজেশন প্রোগ্রাম ও যোগ্যতা (Monetization)
                    </h3>
                    <p className="text-xs text-slate-500">
                      প্রতিটি প্রোফাইল ও পেজের মনিটাইজেশন অগ্রগতি ও স্ট্যাটাস ডাটাবেসে সংরক্ষিত থাকে।
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                    {selectedPage ? `পেজ: ${selectedPage.name}` : 'প্রোফাইল স্কোপ'}
                  </span>
                </div>

                {currentSettings.monetization.adminOverrideNote && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-800">
                    <strong>অ্যাডমিন নোট:</strong> {currentSettings.monetization.adminOverrideNote}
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

                    return (
                      <div
                        key={prog.key}
                        className="bg-white rounded-xl border border-slate-200/80 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-slate-900">{prog.title}</h4>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg ${badgeMeta.badge}`}
                              >
                                {badgeMeta.label}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{prog.desc}</p>
                            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                              {prog.requirement}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={busyAction || effectiveStatus === 'enabled'}
                            onClick={() => handleToggleProgramOptIn(prog.key, prog.autoEligible)}
                            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                              effectiveStatus === 'enabled'
                                ? 'bg-emerald-50 text-emerald-700 cursor-default'
                                : effectiveStatus === 'pending_review'
                                  ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {effectiveStatus === 'enabled'
                              ? 'মনিটাইজেশন চালু'
                              : effectiveStatus === 'pending_review'
                                ? 'আবেদন প্রত্যাহার'
                                : prog.autoEligible
                                  ? 'চালু করার আবেদন করুন'
                                  : 'লক্ষ্যমাত্রা সংরক্ষণ করুন'}
                          </button>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
                            <span>যোগ্যতা অগ্রগতি</span>
                            <span>{toBanglaDigits(prog.progress)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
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
            )}

            {/* TOOL 2: Ad Center */}
            {activeTool === 'ad-center' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      অ্যাড সেন্টার ও বুস্ট শর্টকাট (Ad Center)
                    </h3>
                    <p className="text-xs text-slate-500">
                      বিকাশ, নগদ, রকেট, উপায় ও কার্ড/SSLCommerz-এর মাধ্যমে পোস্ট, পেজ বা পণ্য বুস্ট করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAdsManager}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>অ্যাডস ম্যানেজার খুলুন</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                    <span className="text-[11px] text-slate-500 block">মোট বিজ্ঞাপন</span>
                    <span className="text-lg font-bold text-slate-900">
                      {toBanglaDigits(myAds.length)}টি
                    </span>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                    <span className="text-[11px] text-slate-500 block">সক্রিয় ক্যাম্পেইন</span>
                    <span className="text-lg font-bold text-emerald-700">
                      {toBanglaDigits(myAds.filter((a) => a.status === 'approved').length)}টি
                    </span>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 col-span-2 sm:col-span-1">
                    <span className="text-[11px] text-slate-500 block">মোট বিজ্ঞাপন ক্লিক</span>
                    <span className="text-lg font-bold text-blue-700">
                      {toBanglaDigits(metrics.adClicks)}
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-slate-800">
                    সক্রিয় অ্যাড প্যাকেজ ({toBanglaDigits(adPackages.length)}টি) ও বাংলাদেশি পেমেন্ট গেটওয়ে:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {adPackages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={onOpenAdsManager}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100 tabular-nums"
                      >
                        {pkg.name} · ৳{toBanglaDigits(pkg.price)} ({toBanglaDigits(pkg.durationDays)} দিন)
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    সাপোর্টেড পেমেন্ট: বিকাশ {paymentConfig.bkashNumber ? '✓' : ''} · নগদ{' '}
                    {paymentConfig.nagadNumber ? '✓' : ''} · রকেট{' '}
                    {paymentConfig.rocketNumber ? '✓' : ''} · উপায়{' '}
                    {paymentConfig.upayNumber ? '✓' : ''} · ব্যাংক/কার্ড
                  </p>
                </div>
              </div>
            )}

            {/* TOOL 3: Content Library */}
            {activeTool === 'content-library' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      কন্টেন্ট লাইব্রেরি (Content Library)
                    </h3>
                    <p className="text-xs text-slate-500">
                      আপনার প্রকাশিত পোস্ট, শর্টস এবং সংরক্ষিত ড্রাফট এক স্থান থেকে পরিচালনা করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCompose}
                    className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>নতুন পোস্ট / ড্রাফট</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl">
                    {(
                      [
                        { id: 'all', label: 'সব' },
                        { id: 'posts', label: `পোস্ট (${toBanglaDigits(myPosts.length)})` },
                        { id: 'shorts', label: `শর্টস (${toBanglaDigits(myShorts.length)})` },
                        { id: 'drafts', label: `ড্রাফট (${toBanglaDigits(myDrafts.length)})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setContentFilter(f.id)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                          contentFilter === f.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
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
                      placeholder="কন্টেন্ট খুঁজুন..."
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredLibraryPosts.map((post) => {
                    const isEditingThis = editingPostId === post.id;
                    return (
                      <div
                        key={post.id}
                        className="bg-white rounded-xl border border-slate-200/80 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                                  post.visibility === 'draft'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {post.visibility === 'draft' ? 'সংরক্ষিত ড্রাফট' : 'প্রকাশিত পোস্ট'}
                              </span>
                              {post.isBranded && (
                                <span className="text-[11px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-lg">
                                  পেইড পার্টনারশিপ · {post.brandPartnerName || 'স্পন্সরড'}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400">
                                {formatBanglaTime(post.createdAtMs)}
                              </span>
                            </div>

                            {isEditingThis ? (
                              <div className="mt-2.5 space-y-2.5">
                                <textarea
                                  value={editPostText}
                                  onChange={(e) => setEditPostText(e.target.value)}
                                  rows={3}
                                  maxLength={LIMITS.POST_TEXT_MAX}
                                  className="w-full rounded-xl border border-blue-300 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                                />
                                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editPostBranded}
                                    onChange={(e) => setEditPostBranded(e.target.checked)}
                                    className="w-4 h-4 rounded text-blue-600"
                                  />
                                  <span>ব্র্যান্ডেড কন্টেন্ট / পেইড পার্টনারশিপ ট্যাগ যোগ করুন</span>
                                </label>
                                {editPostBranded && (
                                  <input
                                    type="text"
                                    value={editPostPartner}
                                    onChange={(e) => setEditPostPartner(e.target.value)}
                                    maxLength={LIMITS.BRAND_PARTNER_MAX}
                                    placeholder="পার্টনার ব্র্যান্ডের নাম (যেমন: দারাজ / বসুন্ধরা)..."
                                    className="w-full min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs"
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
                                    সংরক্ষণ করুন
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPostId(null)}
                                    className="min-h-[36px] px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
                                  >
                                    বাতিল
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs sm:text-sm text-slate-800 mt-1.5 line-clamp-2">
                                {post.text || '(ছবি বা লিঙ্ক পোস্ট)'}
                              </p>
                            )}
                          </div>
                        </div>

                        {!isEditingThis && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                            <span className="text-[11px] text-slate-500 tabular-nums">
                              প্রতিক্রিয়া:{' '}
                              {toBanglaDigits(
                                post.likeCount +
                                  post.loveCount +
                                  post.hahaCount +
                                  post.wowCount +
                                  post.sadCount,
                              )}{' '}
                              · মন্তব্য: {toBanglaDigits(post.commentCount)} · শেয়ার:{' '}
                              {toBanglaDigits(post.shareCount || 0)}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {post.visibility === 'draft' ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdatePostMeta(post, { visibility: 'public' })}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                                >
                                  প্রকাশ করুন
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onUpdatePostMeta(post, { visibility: 'draft' })}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                                >
                                  ড্রাফটে নিন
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
                                className="min-h-[34px] px-2.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>এডিট</span>
                              </button>
                              <button
                                type="button"
                                onClick={onOpenAdsManager}
                                className="min-h-[34px] px-2.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                              >
                                বুস্ট করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePost(post)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                              >
                                মুছুন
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
                      className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            <span>শর্টস ভিডিও</span>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatBanglaTime(short.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-800 truncate mt-1">
                          {short.title || short.videoUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          লাইক {toBanglaDigits(short.likeCount)} · মন্তব্য{' '}
                          {toBanglaDigits(short.commentCount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteShort(short)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>মুছুন</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredLibraryPosts.length === 0 && filteredLibraryShorts.length === 0 && (
                    <div className="bg-white rounded-xl border border-slate-200/80 p-6 text-center space-y-2">
                      <p className="text-sm text-slate-500">কোনো কন্টেন্ট বা ড্রাফট পাওয়া যায়নি।</p>
                      <button
                        type="button"
                        onClick={onOpenCompose}
                        className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        প্রথম পোস্ট তৈরি করুন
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
                  <h3 className="text-sm font-bold text-slate-900">
                    ফ্যান এনগেজমেন্ট টুলস (Fan Engagement Tools)
                  </h3>
                  <p className="text-xs text-slate-500">
                    সক্রিয় সমর্থকদের Top Fan ব্যাজ দিন এবং সাপোর্টারদের জন্য স্বাগত বার্তা নির্ধারণ করুন।
                  </p>
                </div>

                <label className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Top Fan (টপ ফ্যান) ব্যাজ প্রোগ্রাম চালু করুন
                    </span>
                    <span className="text-[11px] text-slate-500">
                      নির্বাচিত শীর্ষ ভক্তরা আপনার কমিউনিটিতে বিশেষ টপ ফ্যান স্বীকৃতি পাবেন।
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={topFanEnabled}
                    onChange={(e) => setTopFanEnabled(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>

                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
                  <label className="block text-xs font-bold text-slate-800">
                    সাপোর্টারদের জন্য স্বাগত বার্তা (Supporter Welcome Note)
                  </label>
                  <textarea
                    value={welcomeMsg}
                    onChange={(e) => setWelcomeMsg(e.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder="আপনার ভক্ত ও অনুসারীদের উদ্দেশ্যে ধন্যবাদ বার্তা..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-slate-800">
                    Top Fan ব্যাজ প্রাপক নির্বাচন করুন ({toBanglaDigits(topFanIds.length)} জন নির্বাচিত)
                  </p>
                  {otherUsers.length === 0 ? (
                    <p className="text-xs text-slate-500">এখনো কোনো অন্য ব্যবহারকারী নেই।</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                      {otherUsers.slice(0, 20).map((u) => {
                        const isTop = topFanIds.includes(u.uid);
                        return (
                          <div
                            key={u.uid}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-100 bg-slate-50/70"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="xs" />
                              <span className="text-xs font-semibold text-slate-800 truncate">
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
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50'
                              }`}
                            >
                              {isTop ? 'টপ ফ্যান ✓' : 'ব্যাজ দিন'}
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
                    <span>{busyAction ? 'সংরক্ষণ হচ্ছে...' : 'ফ্যান সেটিংস সেভ করুন'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TOOL 5: Invite Friends */}
            {activeTool === 'invite-friends' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    বন্ধুদের আমন্ত্রণ জানান (Invite Friends)
                  </h3>
                  <p className="text-xs text-slate-500">
                    যেকোনো পেজ ফলো করতে বা গ্রুপে যোগ দিতে বন্ধুদের আমন্ত্রণ পাঠান (Firestore-এ সংরক্ষিত হয়)।
                  </p>
                </div>

                {receivedInvites.filter((inv) => inv.status === 'pending').length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-bold text-blue-900">
                      আপনার জন্য অপেক্ষমাণ আমন্ত্রণ ({toBanglaDigits(receivedInvites.filter((inv) => inv.status === 'pending').length)})
                    </p>
                    {receivedInvites
                      .filter((inv) => inv.status === 'pending')
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className="bg-white rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="text-xs">
                            <strong className="text-slate-900">{inv.inviterName}</strong> আপনাকে{' '}
                            <strong className="text-blue-700">{inv.targetName}</strong>{' '}
                            {inv.targetType === 'page' ? 'পেজে' : 'গ্রুপে'} আমন্ত্রণ জানিয়েছেন।
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRespondInvite(inv, true)}
                              className="min-h-[32px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                            >
                              গ্রহণ করুন
                            </button>
                            <button
                              type="button"
                              onClick={() => onRespondInvite(inv, false)}
                              className="min-h-[32px] px-3 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                            >
                              প্রত্যাখ্যান
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        ধরন নির্বাচন
                      </label>
                      <select
                        value={inviteTargetType}
                        onChange={(e) => setInviteTargetType(e.target.value as 'page' | 'group')}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"
                      >
                        <option value="page">পেজ (Page)</option>
                        <option value="group">গ্রুপ (Group)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        লক্ষ্য পেজ বা গ্রুপ
                      </label>
                      <select
                        value={inviteTargetId}
                        onChange={(e) => setInviteTargetId(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"
                      >
                        {inviteTargetPool.length === 0 ? (
                          <option value="">কোনো পেজ/গ্রুপ নেই</option>
                        ) : (
                          inviteTargetPool.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({toBanglaDigits(c.memberCount)} সদস্য)
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {!activeInviteTarget ? (
                    <div className="text-center py-4 space-y-2">
                      <p className="text-xs text-slate-500">
                        আমন্ত্রণ পাঠাতে প্রথমে একটি পেজ বা গ্রুপ তৈরি করুন।
                      </p>
                      <button
                        type="button"
                        onClick={onOpenPages}
                        className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        পেজ তৈরি করুন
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
                          placeholder="বন্ধুর নাম খুঁজুন..."
                          className="w-full min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs"
                        />
                      </div>

                      <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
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
                                    <p className="text-xs font-semibold text-slate-900 truncate">
                                      {u.displayName}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate">
                                      {u.city || 'বাংলাদেশ'}
                                    </p>
                                  </div>
                                </div>
                                {isMember ? (
                                  <span className="text-[11px] font-semibold text-emerald-700">
                                    সদস্য ✓
                                  </span>
                                ) : alreadyInvited ? (
                                  <span className="text-[11px] font-semibold text-amber-700">
                                    আমন্ত্রিত
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => onSendInvite(inviteTargetType, activeInviteTarget, u)}
                                    className="min-h-[34px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
                                  >
                                    আমন্ত্রণ পাঠান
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
                  <h3 className="text-sm font-bold text-slate-900">
                    মডারেশন অ্যাসিস্ট (Moderation Assist)
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার পোস্টে স্প্যাম, অনাকাঙ্ক্ষিত লিঙ্ক এবং নিষিদ্ধ শব্দের মন্তব্য স্বয়ংক্রিয়ভাবে ফিল্টার/লুকান।
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                  <label className="p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        স্বয়ংক্রিয় মন্তব্য ফিল্টার চালু করুন
                      </span>
                      <span className="text-[11px] text-slate-500">
                        চালু থাকলে নিচের নিয়ম অনুযায়ী মন্তব্য স্বয়ংক্রিয়ভাবে লুকানো হবে।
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
                      <span className="text-xs font-semibold text-slate-800 block">
                        মন্তব্যে অবাঞ্ছিত ওয়েব লিঙ্ক লুকান (Hide URLs)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        http:// বা www যুক্ত স্প্যাম লিঙ্ক মন্তব্যে দেখাবে না।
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
                      <span className="text-xs font-semibold text-slate-800 block">
                        স্প্যাম ও অতিরিক্ত পুনরাবৃত্তি ফিল্টার (Spam Filter)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        একই অক্ষরের বারবার ব্যবহার বা বট স্প্যাম শনাক্ত করবে।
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

                <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <label className="block text-xs font-bold text-slate-800">
                    নিষিদ্ধ শব্দ ও বাক্যাংশ তালিকা ({toBanglaDigits(modWords.length)}/৫০)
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
                      placeholder="নিষিদ্ধ শব্দ লিখুন (যেমন: স্প্যাম, স্ক্যাম)..."
                      className="flex-1 min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addBlockedWord}
                      className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      যোগ করুন
                    </button>
                  </div>

                  {modWords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {modWords.map((word) => (
                        <span
                          key={word}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
                        >
                          <span>{word}</span>
                          <button
                            type="button"
                            onClick={() => setModWords((prev) => prev.filter((w) => w !== word))}
                            aria-label={`${word} সরান`}
                            className="text-rose-500 hover:text-rose-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      মডারেশন রুল টেস্ট করুন (নমুনা মন্তব্য লিখে দেখুন):
                    </label>
                    <input
                      type="text"
                      value={modTestInput}
                      onChange={(e) => setModTestInput(e.target.value)}
                      placeholder="এখানে একটি নমুনা মন্তব্য লিখে যাচাই করুন..."
                      className="w-full min-h-[36px] rounded-xl border border-slate-200 px-3 text-xs"
                    />
                    {modTestInput.trim() && (
                      <p
                        className={`text-xs font-semibold ${
                          moderationTestMatches ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {moderationTestMatches
                          ? '✕ ফলাফল: এই মন্তব্যটি স্বয়ংক্রিয়ভাবে লুকানো/ফিল্টার করা হবে।'
                          : '✓ ফলাফল: এই মন্তব্যটি সাধারণভাবে প্রদর্শিত হবে।'}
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
                    <span>{busyAction ? 'সংরক্ষণ হচ্ছে...' : 'মডারেশন রুলস সেভ করুন'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TOOL 7: Page / Profile Access */}
            {activeTool === 'page-access' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    পেজ ও প্রোফাইল অ্যাক্সেস নিয়ন্ত্রণ (Page / Profile Access)
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার তৈরি পেজ পরিচালনার জন্য অ্যাডমিন (Admin) বা এডিটর (Editor) রোল নির্ধারণ করুন।
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      ব্যক্তিগত প্রোফাইল অ্যাক্সেস: {currentUser.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      প্রোফাইল মালিক (পূর্ণ নিয়ন্ত্রণ) · নিজের কন্টেন্ট ও সেটিংস কেবল আপনিই পরিবর্তন করতে পারেন।
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                    Owner
                  </span>
                </div>

                {myPages.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 text-center space-y-2">
                    <p className="text-xs text-slate-600">
                      পেজ অ্যাক্সেস রোল পরিচালনা করতে আপনার নিজের তৈরি অন্তত একটি পেজ থাকতে হবে।
                    </p>
                    <button
                      type="button"
                      onClick={onOpenPages}
                      className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                    >
                      নতুন পেজ তৈরি করুন
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        পেজ নির্বাচন করুন
                      </label>
                      <select
                        value={rolePageId}
                        onChange={(e) => setRolePageId(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"
                      >
                        {myPages.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {activeRolePage && (
                      <>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={roleUserSearch}
                            onChange={(e) => setRoleUserSearch(e.target.value)}
                            placeholder="অ্যাডমিন বা এডিটর যোগ করতে ব্যবহারকারী খুঁজুন..."
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs"
                          />
                        </div>

                        <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                          {otherUsers
                            .filter((u) =>
                              roleUserSearch.trim()
                                ? u.displayName
                                    .toLowerCase()
                                    .includes(roleUserSearch.trim().toLowerCase())
                                : true,
                            )
                            .slice(0, 20)
                            .map((u) => {
                              const currentAdmins = activeRolePage.admins || [];
                              const currentEditors = activeRolePage.editors || [];
                              const isPageAdmin = currentAdmins.includes(u.uid);
                              const isPageEditor = currentEditors.includes(u.uid);

                              const setRole = async (role: 'admin' | 'editor' | 'none') => {
                                const nextAdmins = currentAdmins.filter((id) => id !== u.uid);
                                const nextEditors = currentEditors.filter((id) => id !== u.uid);
                                if (role === 'admin') nextAdmins.push(u.uid);
                                if (role === 'editor') nextEditors.push(u.uid);
                                setBusyAction(true);
                                try {
                                  await onUpdatePageRoles(activeRolePage, nextAdmins, nextEditors);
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
                                      <p className="text-xs font-semibold text-slate-900 truncate">
                                        {u.displayName}
                                      </p>
                                      <p className="text-[11px] text-slate-500">
                                        {isPageAdmin
                                          ? 'বর্তমান রোল: অ্যাডমিন'
                                          : isPageEditor
                                            ? 'বর্তমান রোল: এডিটর'
                                            : 'কোনো রোল নেই'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={busyAction}
                                      onClick={() => setRole(isPageAdmin ? 'none' : 'admin')}
                                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                        isPageAdmin
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-slate-100 text-slate-700 hover:bg-blue-50'
                                      }`}
                                    >
                                      {isPageAdmin ? 'অ্যাডমিন ✓' : 'অ্যাডমিন করুন'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyAction}
                                      onClick={() => setRole(isPageEditor ? 'none' : 'editor')}
                                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                                        isPageEditor
                                          ? 'bg-teal-600 text-white'
                                          : 'bg-slate-100 text-slate-700 hover:bg-teal-50'
                                      }`}
                                    >
                                      {isPageEditor ? 'এডিটর ✓' : 'এডিটর করুন'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TOOL 8: Branded Content */}
            {activeTool === 'branded-content' && (
              <div className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    ব্র্যান্ডেড কন্টেন্ট ও পার্টনারশিপ ট্যাগ (Branded Content)
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার যেকোনো পোস্টে স্পন্সর বা ব্র্যান্ড পার্টনারের নাম ট্যাগ করুন, যা ফিডে স্বচ্ছ লেবেল হিসেবে দেখাবে।
                  </p>
                </div>

                {myPosts.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 text-center space-y-2">
                    <p className="text-xs text-slate-500">
                      ব্র্যান্ডেড কন্টেন্ট ট্যাগ করার জন্য আপনার অন্তত একটি প্রকাশিত পোস্ট থাকতে হবে।
                    </p>
                    <button
                      type="button"
                      onClick={onOpenCompose}
                      className="min-h-[36px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                    >
                      পোস্ট তৈরি করুন
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          পোস্ট নির্বাচন করুন
                        </label>
                        <select
                          value={brandTargetPostId || myPosts[0]?.id || ''}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setBrandTargetPostId(pid);
                            const found = myPosts.find((p) => p.id === pid);
                            setBrandNameInput(found?.brandPartnerName || '');
                          }}
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                        >
                          {myPosts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {(p.text || 'ছবি/লিঙ্ক পোস্ট').slice(0, 48)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          ব্র্যান্ড / স্পন্সর নাম
                        </label>
                        <input
                          type="text"
                          value={brandNameInput}
                          onChange={(e) => setBrandNameInput(e.target.value)}
                          maxLength={LIMITS.BRAND_PARTNER_MAX}
                          placeholder="যেমন: আড়ং / প্রাণ / দারাজ"
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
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
                                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                              >
                                পার্টনারশিপ লেবেল সরান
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
                              ব্র্যান্ডেড ট্যাগ সংরক্ষণ করুন
                            </button>
                          </>
                        );
                      })()}
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-600">
                        ট্যাগ করা ব্র্যান্ডেড পোস্ট ({toBanglaDigits(myPosts.filter((p) => p.isBranded).length)}টি)
                      </p>
                      {myPosts
                        .filter((p) => p.isBranded)
                        .map((p) => (
                          <div
                            key={p.id}
                            className="text-xs bg-purple-50/70 border border-purple-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <span className="truncate text-slate-800">
                              <strong>পেইড পার্টনারশিপ · {p.brandPartnerName}</strong> —{' '}
                              {p.text.slice(0, 60)}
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
                  <h3 className="text-sm font-bold text-slate-900">
                    লিঙ্কড অ্যাকাউন্টস (Linked Accounts)
                  </h3>
                  <p className="text-xs text-slate-500">
                    আপনার অন্যান্য সোশ্যাল মিডিয়া হ্যান্ডেল ও যোগাযোগের লিঙ্ক প্রোফাইল/পেজের সাথে যুক্ত রাখুন।
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <Instagram className="w-3.5 h-3.5 text-pink-600" />
                      <span>Instagram ইউজারনেম / লিঙ্ক</span>
                    </label>
                    <input
                      type="text"
                      value={igLink}
                      onChange={(e) => setIgLink(e.target.value)}
                      maxLength={160}
                      placeholder="@username অথবা https://instagram.com/..."
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp নম্বর / বিজনেস লিঙ্ক</span>
                    </label>
                    <input
                      type="text"
                      value={waLink}
                      onChange={(e) => setWaLink(e.target.value)}
                      maxLength={80}
                      placeholder="+8801XXXXXXXXX"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <Youtube className="w-3.5 h-3.5 text-rose-600" />
                      <span>YouTube চ্যানেল লিঙ্ক</span>
                    </label>
                    <input
                      type="text"
                      value={ytLink}
                      onChange={(e) => setYtLink(e.target.value)}
                      maxLength={200}
                      placeholder="https://youtube.com/@channel"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <Film className="w-3.5 h-3.5 text-slate-800" />
                      <span>TikTok হ্যান্ডেল</span>
                    </label>
                    <input
                      type="text"
                      value={ttLink}
                      onChange={(e) => setTtLink(e.target.value)}
                      maxLength={160}
                      placeholder="@tiktok_handle"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      <span>ওয়েবসাইট / পোর্টফোলিও লিঙ্ক</span>
                    </label>
                    <input
                      type="text"
                      value={webLink}
                      onChange={(e) => setWebLink(e.target.value)}
                      maxLength={250}
                      placeholder="https://yourwebsite.com"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs"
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
                    <span>{busyAction ? 'সংরক্ষণ হচ্ছে...' : 'লিঙ্কড অ্যাকাউন্টস সেভ করুন'}</span>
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
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-blue-700">
                  <Award className="w-4 h-4" />
                  <h2 className="text-sm font-bold text-slate-900">
                    ক্রিয়েটর লেভেল ও অগ্রগতি (Levels)
                  </h2>
                </div>
                <span className="text-xs font-bold text-blue-700 tabular-nums">
                  {toBanglaDigits(creatorProgress.overallPct)}% সম্পন্ন
                </span>
              </div>

              <div className="rounded-xl bg-blue-50/70 border border-blue-200/70 p-3 space-y-2">
                <p className="text-xs font-bold text-blue-900">{creatorProgress.levelTitle}</p>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${creatorProgress.overallPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {creatorProgress.tasks.map((t) => (
                  <div key={t.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 text-slate-800 font-medium">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            t.done ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        <span>{t.label}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {toBanglaDigits(t.pct)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Profile / Page Recommendation */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-blue-700">
                <ShieldAlert className="w-4 h-4" />
                <h2 className="text-sm font-bold text-slate-900">
                  প্রোফাইল / পেজ রেকমেন্ডেশন (Recommendation Status)
                </h2>
              </div>

              <div className={`rounded-xl border p-3.5 space-y-1.5 ${policyMeta.color}`}>
                <p className="text-sm font-bold">{policyMeta.label}</p>
                <p className="text-xs leading-relaxed">{policyMeta.desc}</p>
                {currentSettings.policyNote && (
                  <p className="text-xs font-semibold pt-1">
                    অ্যাডমিন মন্তব্য: {currentSettings.policyNote}
                  </p>
                )}
              </div>

              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span>কমিউনিটি নীতিমালা স্ট্যাটাস</span>
                  <strong className="text-slate-900">
                    {currentUser.isBlocked || currentSettings.policyStatus === 'restricted'
                      ? 'সীমাবদ্ধ'
                      : currentSettings.policyStatus === 'warning'
                        ? 'সতর্কতা'
                        : 'স্বাভাবিক ও নিরাপদ'}
                  </strong>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span>মৌলিক ও স্প্যামমুক্ত কনটেন্ট</span>
                  <strong className="text-emerald-700">যাচাইকৃত ✓</strong>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>সক্রিয়তা ও এনগেজমেন্ট সিগন্যাল</span>
                  <strong className="text-blue-700 tabular-nums">
                    {toBanglaDigits(myPosts.length + myShorts.length)}টি কন্টেন্ট
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* 3B: Inspiration Hub */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-700">
                <Compass className="w-4 h-4" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    ইন্সপিরেশন হাব (Inspiration Hub)
                  </h2>
                  <p className="text-xs text-slate-500">
                    জনপ্রিয় ট্রেন্ডিং বিষয়, শর্টস অডিও আইডিয়া ও কন্টেন্ট টিপস
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenShorts}
                className="min-h-[36px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>শর্টস তৈরি করুন</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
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
              ].map((idea) => (
                <div
                  key={idea.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <span className="text-[11px] font-bold text-blue-700">{idea.tag}</span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{idea.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{idea.tip}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCompose}
                    className="self-start text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>এই আইডিয়ায় পোস্ট লিখুন</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3C: Creator Support / Help */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-blue-700">
              <Headphones className="w-4 h-4" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  ক্রিয়েটর সাপোর্ট ও সাহায্য (Creator Support / Help)
                </h2>
                <p className="text-xs text-slate-500">
                  মনিটাইজেশন, পেজ, অ্যাডস বা টেকনিক্যাল যেকোনো সমস্যার জন্য সাপোর্ট টিকিট পাঠান।
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSupportSubmit}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    সমস্যার ধরন
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as SupportTicketCategory)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(TICKET_CATEGORY_LABELS) as SupportTicketCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {TICKET_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    বিষয় *
                  </label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    maxLength={LIMITS.TICKET_SUBJECT_MAX}
                    placeholder="সংক্ষেপে আপনার সমস্যার শিরোনাম লিখুন..."
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বিস্তারিত বিবরণ *
                </label>
                <textarea
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  rows={3}
                  maxLength={LIMITS.TICKET_MESSAGE_MAX}
                  placeholder="সমস্যার বিস্তারিত তথ্য লিখুন যাতে অ্যাডমিন টিম দ্রুত সাহায্য করতে পারে..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyAction || !ticketSubject.trim() || !ticketMessage.trim()}
                  className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{busyAction ? 'পাঠানো হচ্ছে...' : 'সাপোর্ট টিকিট পাঠান'}</span>
                </button>
              </div>
            </form>

            {/* User's Support Tickets List */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800">
                আপনার সাপোর্ট টিকিটসমূহ ({toBanglaDigits(supportTickets.length)})
              </h3>
              {supportTickets.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  এখনো কোনো সাপোর্ট টিকিট পাঠানো হয়নি।
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {supportTickets.map((t) => (
                    <div key={t.id} className="p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{t.subject}</span>
                          <span className="text-[11px] text-slate-500">
                            · {TICKET_CATEGORY_LABELS[t.category]}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                            t.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : t.status === 'in_review'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {t.status === 'resolved'
                            ? 'সমাধানকৃত'
                            : t.status === 'in_review'
                              ? 'পর্যালোচনাধীন'
                              : 'অপেক্ষমাণ'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{t.message}</p>
                      <p className="text-[11px] text-slate-400">
                        পাঠানো হয়েছে: {formatBanglaTime(t.createdAtMs)}
                      </p>
                      {t.adminReply && (
                        <div className="mt-2 rounded-xl bg-blue-50 border border-blue-200 p-2.5 text-xs text-blue-900">
                          <strong>অ্যাডমিন উত্তর:</strong> {t.adminReply}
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
          <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 id="detailed-insights-title" className="text-base font-bold text-slate-900">
                  বিস্তারিত দর্শক ইনসাইটস (Detailed Insights)
                </h2>
                <p className="text-xs text-slate-500">
                  দেশভিত্তিক দর্শক, বয়স শ্রেণি এবং সক্রিয় সময়সূচি
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInsightsModal(false)}
                aria-label="বন্ধ করুন"
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 tabular-nums">
              {/* Country Breakdown */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  দর্শকদের দেশভিত্তিক বিভাজন (Top Countries)
                </h3>
                {[
                  { country: 'বাংলাদেশ', pct: 78 },
                  { country: 'সৌদি আরব', pct: 8 },
                  { country: 'সংযুক্ত আরব আমিরাত', pct: 5 },
                  { country: 'ভারত (পশ্চিমবঙ্গ / ত্রিপুরা)', pct: 5 },
                  { country: 'যুক্তরাজ্য ও অন্যান্য', pct: 4 },
                ].map((c) => (
                  <div key={c.country} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-700">
                      <span>{c.country}</span>
                      <strong>{toBanglaDigits(c.pct)}%</strong>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${c.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Age Groups */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  বয়স শ্রেণি (Age Groups)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { range: '১৮–২৪ বছর', pct: 34 },
                    { range: '২৫–৩৪ বছর', pct: 41 },
                    { range: '৩৫–৪৪ বছর', pct: 16 },
                    { range: '৪৫+ বছর', pct: 9 },
                  ].map((age) => (
                    <div key={age.range} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <p className="text-[11px] text-slate-500">{age.range}</p>
                      <p className="text-lg font-bold text-slate-900 mt-0.5">
                        {toBanglaDigits(age.pct)}%
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Most Active Hours / Days */}
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 space-y-1">
                <h3 className="text-xs font-bold text-blue-900">
                  সবচেয়ে সক্রিয় সময় ও দিন (Most Active Hours / Days)
                </h3>
                <p className="text-xs text-blue-800 leading-relaxed">
                  শুক্রবার ও শনিবার সবচেয়ে বেশি দর্শক সক্রিয় থাকেন। প্রতিদিন{' '}
                  <strong>সন্ধ্যা ৭:০০টা থেকে রাত ১১:০০টা</strong> পর্যন্ত সর্বোচ্চ এনগেজমেন্ট ও ভিডিও ভিউ পাওয়া যায়।
                </p>
              </div>

              {/* Top Content Breakdown */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-800">
                  শীর্ষ পারফর্মিং পোস্ট ও শর্টস
                </h3>
                {scopedPublicPosts.length === 0 && scopedShorts.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    এখনো কোনো পোস্ট বা শর্টস প্রকাশিত হয়নি।
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {scopedPublicPosts.slice(0, 4).map((p) => (
                      <div key={p.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-slate-800 font-medium">
                          <FileText className="w-3.5 h-3.5 inline mr-1.5 text-blue-600" />
                          {p.text || 'ছবি/লিঙ্ক পোস্ট'}
                        </span>
                        <span className="text-slate-500 shrink-0">
                          এনগেজমেন্ট:{' '}
                          <strong className="text-slate-900">
                            {toBanglaDigits(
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
