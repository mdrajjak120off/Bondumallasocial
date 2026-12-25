import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Ban,
  Banknote,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  HardDrive,
  Headphones,
  Info,
  LayoutDashboard,
  Loader2,
  Lock,
  Megaphone,
  MessageCircle,
  Navigation,
  Pause,
  Pencil,
  Plus,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
  UserX,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  AdFundRequest,
  AdPackage,
  AdNetworkEvent,
  AdRevenueConfig,
  AdsControlConfig,
  AdminAuditLog,
  AdminRevenueEntry,
  Announcement,
  Community,
  CreatorSettings,
  DEFAULT_ADS_CONTROL_CONFIG,
  DEFAULT_AD_REVENUE_CONFIG,
  DEFAULT_MONETIZATION_CONFIG,
  FundraiserItem,
  LIMITS,
  MarketplaceItem,
  MonetizationApplication,
  MonetizationConfig,
  MonetizationProgramStatus,
  MonetizationSettings,
  PaymentConfig,
  PolicyStatus,
  Post,
  ReportItem,
  ShortVideo,
  CopyrightStrike,
  Friendship,
  PrivacyGlobalDefaults,
  SiteFeature,
  SocialEvent,
  SupportTicket,
  UserProfile,
  UserRole,
  VerificationIdentityType,
  VerificationRequest,
  VerificationStatusType,
  VerifiedBadgeType,
  WithdrawalRequest,
  getBadgeTypeLabel,
} from '../types/social';
import { toSafeHttpUrl } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import {
  CascadeDeleteOptions,
  CascadeDeletePlan,
  CascadeDeleteProgress,
  CascadeDeleteSummary,
  getCascadeCounts,
  scanUserCascadeData,
} from '../lib/cascadeDelete';
import {
  COMMUNITY_SEED_ACCOUNTS,
  COMMUNITY_SEED_STATS,
  importCommunitySeedAccounts,
} from '../lib/communitySeedData';
import { formatPresenceText, isUserActive, UserAvatar, UserBadges, VerifiedBadge } from './Avatar';
import { PAYMENT_METHOD_LABELS } from './AdsManagerView';
import { createDefaultCreatorSettings } from './CreatorDashboardView';
import { FeatureManagerTab } from './admin/FeatureManagerTab';
import { AdsControlTab } from './admin/AdsControlTab';
import { YandexAdsManagementTab } from './admin/YandexAdsManagementTab';
import { TelegramStorageTab } from './admin/TelegramStorageTab';
import {
  AccountsCenterAdminTab,
  CopyrightStrikesAdminTab,
  PageAccessAdminTab,
  PrivacyDefaultsAdminTab,
} from './admin/NewAdminSections';
import {
  AnalyticsTab,
  BroadcastBannerTab,
  EventsFundraisersAdminTab,
  LanguageManagerTab,
  MenuNavBuilderTab,
  MessengerControlsTab,
  RolesPermissionsTab,
  SecurityCenterTab,
  SiteSettingsTab,
  StorageMediaTab,
} from './admin/AdminModulesTabs';

export interface AdminUserEditPayload {
  displayName: string;
  bio: string;
  city: string;
  emailNote: string;
  role: UserRole;
  isVerified: boolean;
  badgeType: VerifiedBadgeType;
  verificationStatus: VerificationStatusType;
  isModerator: boolean;
  isPopular: boolean;
  monetizationStatus: NonNullable<UserProfile['monetizationStatus']>;
  adWalletDelta: number;
  earningsDelta: number;
  reason: string;
}

const IDENTITY_LABELS: Record<VerificationIdentityType, { bn: string; en: string }> = {
  nid: { bn: 'জাতীয় পরিচয়পত্র (NID)', en: 'National ID (NID)' },
  passport: { bn: 'পাসপোর্ট (Passport)', en: 'Passport' },
  driving_license: { bn: 'ড্রাইভিং লাইসেন্স', en: 'Driving License' },
  identity_card: { bn: 'অফিশিয়াল আইডি কার্ড', en: 'Official ID Card' },
};

export interface AdPackageFormPayload {
  name: string;
  price: number;
  durationDays: number;
  estimatedReach: string;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

interface AdminPanelProps {
  currentUser: UserProfile;
  users: UserProfile[];
  posts: Post[];
  shorts: ShortVideo[];
  pages: Community[];
  groups: Community[];
  marketplaceItems: MarketplaceItem[];
  ads: AdCampaign[];
  adPackages: AdPackage[];
  adPackagesLoading: boolean;
  reports: ReportItem[];
  announcements: Announcement[];
  paymentConfig: PaymentConfig;
  monetizationConfig: MonetizationConfig;
  adRevenueConfig?: AdRevenueConfig;
  adsControlConfig?: AdsControlConfig;
  adNetworkEvents?: AdNetworkEvent[];
  monetizationApps: MonetizationApplication[];
  withdrawalRequests: WithdrawalRequest[];
  verificationRequests: VerificationRequest[];
  adminRevenueEntries: AdminRevenueEntry[];
  onBack: () => void;
  onPublishAnnouncement: (title: string, body: string) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onToggleBlockUser: (user: UserProfile) => Promise<void>;
  onToggleVerifyUser: (user: UserProfile) => Promise<void>;
  onDeleteUser: (user: UserProfile) => Promise<void>;
  onCascadeDeleteUser: (
    user: UserProfile,
    plan: CascadeDeletePlan,
    options: CascadeDeleteOptions,
  ) => Promise<CascadeDeleteSummary>;
  onDeletePost: (post: Post) => Promise<void>;
  onDeleteShort: (short: ShortVideo) => Promise<void>;
  onDeletePage: (page: Community) => Promise<void>;
  onDeleteGroup: (group: Community) => Promise<void>;
  onResolveReport: (report: ReportItem, action: 'delete_target' | 'dismiss') => Promise<void>;
  onToggleApproveMarketplace: (item: MarketplaceItem) => Promise<void>;
  onToggleFeatureMarketplace: (item: MarketplaceItem) => Promise<void>;
  onDeleteMarketplaceItem: (item: MarketplaceItem) => Promise<void>;
  onUpdateAdStatus: (
    ad: AdCampaign,
    status: 'approved' | 'paused' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  onDeleteAd: (ad: AdCampaign) => Promise<void>;
  onSavePaymentConfig: (config: Omit<PaymentConfig, 'updatedAtMs'>) => Promise<void>;
  onSaveAdPackage: (payload: AdPackageFormPayload, existing?: AdPackage) => Promise<void>;
  onToggleAdPackageActive: (pkg: AdPackage) => Promise<void>;
  onDeleteAdPackage: (pkg: AdPackage) => Promise<void>;
  onSeedStarterPackages: () => Promise<void>;
  onToggleAllowCustomBudget: (allow: boolean) => Promise<void>;
  onSaveMonetizationConfig: (config: Omit<MonetizationConfig, 'updatedAtMs'>) => Promise<void>;
  onSaveAdRevenueConfig?: (config: Omit<AdRevenueConfig, 'updatedAtMs'>) => Promise<void>;
  onSaveAdsControlConfig?: (config: Omit<AdsControlConfig, 'updatedAtMs'>) => Promise<void>;
  onRebackupPost?: (post: Post) => Promise<void>;
  onRebackupShort?: (short: ShortVideo) => Promise<void>;
  onReviewMonetizationApp: (
    app: MonetizationApplication,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  onReviewWithdrawal: (
    req: WithdrawalRequest,
    status: 'approved' | 'paid' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  onReviewVerification: (
    req: VerificationRequest,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  supportTickets: SupportTicket[];
  creatorSettingsMap: Record<string, CreatorSettings>;
  onReplySupportTicket: (
    ticket: SupportTicket,
    status: SupportTicket['status'],
    adminReply: string,
  ) => Promise<void>;
  onUpdateCreatorStatus: (
    scopeId: string,
    scopeType: 'profile' | 'page',
    ownerId: string,
    updates: {
      monetization: MonetizationSettings;
      policyStatus: PolicyStatus;
      policyNote: string;
    },
  ) => Promise<void>;
  adFundRequests?: AdFundRequest[];
  auditLogs?: AdminAuditLog[];
  onReviewAdFund?: (
    req: AdFundRequest,
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  onEditUserAccount?: (user: UserProfile, payload: AdminUserEditPayload) => Promise<void>;
  onOpenProfile?: (uid: string) => void;
  events?: SocialEvent[];
  fundraisers?: FundraiserItem[];
  onDeleteEvent?: (ev: SocialEvent) => Promise<void>;
  onDeleteFundraiser?: (item: FundraiserItem) => Promise<void>;
  siteFeatures?: SiteFeature[];
  featuresSeeded?: boolean;
  friendships?: Friendship[];
  copyrightStrikes?: CopyrightStrike[];
  privacyDefaults?: PrivacyGlobalDefaults;
  onUpdatePageRoles?: (
    page: Community,
    admins: string[],
    editors: string[],
    moderators: string[],
  ) => Promise<void>;
  onTransferPageOwnership?: (page: Community, newOwner: UserProfile) => Promise<void>;
  onSavePrivacyDefaults?: (next: PrivacyGlobalDefaults) => Promise<void>;
  onCopyrightAction?: (
    strike: CopyrightStrike,
    action: 'issue_strike' | 'remove_content' | 'dismiss' | 'resolve_appeal' | 'suspend_user',
    adminNote: string,
  ) => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'features'
  | 'menu-builder'
  | 'analytics'
  | 'monetization'
  | 'verification'
  | 'ad-funds'
  | 'users'
  | 'content'
  | 'events-aid'
  | 'messenger'
  | 'marketplace'
  | 'ads'
  | 'ads-control'
  | 'yandex-ads'
  | 'telegram-storage'
  | 'ad-pricing'
  | 'payment-settings'
  | 'broadcast'
  | 'roles'
  | 'site-settings'
  | 'languages'
  | 'storage'
  | 'security'
  | 'support'
  | 'audit-log'
  | 'page-access'
  | 'privacy-controls'
  | 'accounts-security'
  | 'copyright-strikes';

export function AdminPanel({
  currentUser,
  users,
  posts,
  shorts,
  pages,
  groups,
  marketplaceItems,
  ads,
  adPackages,
  adPackagesLoading,
  reports,
  announcements,
  paymentConfig,
  monetizationConfig,
  adRevenueConfig,
  adsControlConfig,
  adNetworkEvents = [],
  monetizationApps,
  withdrawalRequests,
  verificationRequests,
  adminRevenueEntries,
  onBack,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  onToggleBlockUser,
  onToggleVerifyUser,
  onDeleteUser,
  onCascadeDeleteUser,
  onDeletePost,
  onDeleteShort,
  onDeletePage,
  onDeleteGroup,
  onResolveReport,
  onToggleApproveMarketplace,
  onToggleFeatureMarketplace,
  onDeleteMarketplaceItem,
  onUpdateAdStatus,
  onDeleteAd,
  onSavePaymentConfig,
  onSaveAdPackage,
  onToggleAdPackageActive,
  onDeleteAdPackage,
  onSeedStarterPackages,
  onToggleAllowCustomBudget,
  onSaveMonetizationConfig,
  onSaveAdRevenueConfig,
  onSaveAdsControlConfig,
  onRebackupPost,
  onRebackupShort,
  onReviewMonetizationApp,
  onReviewWithdrawal,
  onReviewVerification,
  supportTickets,
  creatorSettingsMap,
  onReplySupportTicket,
  onUpdateCreatorStatus,
  adFundRequests = [],
  auditLogs = [],
  onReviewAdFund,
  onEditUserAccount,
  onOpenProfile,
  events = [],
  fundraisers = [],
  onDeleteEvent,
  onDeleteFundraiser,
  siteFeatures = [],
  featuresSeeded = false,
  friendships = [],
  copyrightStrikes = [],
  privacyDefaults = {
    followersVisibility: 'public',
    followingVisibility: 'public',
    friendsVisibility: 'public',
    whoCanFollow: 'public',
    publicPostComments: 'public',
    publicPostNotifications: 'public',
    publicProfileInfo: 'public',
    updatedAtMs: 0,
  },
  onUpdatePageRoles,
  onTransferPageOwnership,
  onSavePrivacyDefaults,
  onCopyrightAction,
}: AdminPanelProps) {
  const { language, t, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [activeNavId, setActiveNavId] = useState<string>('overview');
  const [contentSubTab, setContentSubTab] = useState<
    'reports' | 'posts' | 'shorts' | 'pages' | 'groups'
  >('reports');
  const [adFilter, setAdFilter] = useState<'pending' | 'approved' | 'paused' | 'rejected' | 'all'>('pending');
  const [verifBadgeFilter, setVerifBadgeFilter] = useState<
    'all' | 'creator' | 'short_creator' | 'gaming' | 'blue'
  >('all');
  const [verifStatusFilter, setVerifStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [userSearch, setUserSearch] = useState('');
  const [adNotes, setAdNotes] = useState<Record<string, string>>({});

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [importingSeed, setImportingSeed] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const existingSeedCount = COMMUNITY_SEED_ACCOUNTS.filter((acc) =>
    users.some((u) => u.uid === acc.id),
  ).length;
  const allSeedUsersPresent = existingSeedCount === COMMUNITY_SEED_STATS.users;

  const handleImportCommunityAccounts = async () => {
    setImportingSeed(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const res = await importCommunitySeedAccounts();
      setStatusMsg(
        t('adminSeedImportSuccess', {
          users: String(res.usersCreated),
          posts: String(res.postsCreated),
          comments: String(res.commentsCreated),
        }),
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('adminSeedImportError'),
      );
    } finally {
      setImportingSeed(false);
    }
  };

  // Cascade Delete modal state
  const [cascadeTarget, setCascadeTarget] = useState<UserProfile | null>(null);
  const [cascadeLoading, setCascadeLoading] = useState(false);
  const [cascadeScanError, setCascadeScanError] = useState('');
  const [cascadePlan, setCascadePlan] = useState<CascadeDeletePlan | null>(null);
  const [cascadeIncludeMarketplace, setCascadeIncludeMarketplace] = useState(true);
  const [cascadeCommunityAction, setCascadeCommunityAction] = useState<'transfer' | 'delete'>(
    'transfer',
  );
  const [cascadeOwnerSearch, setCascadeOwnerSearch] = useState('');
  const [cascadeSelectedOwnerId, setCascadeSelectedOwnerId] = useState('');
  const [cascadeConfirmChecked, setCascadeConfirmChecked] = useState(false);
  const [cascadeConfirmText, setCascadeConfirmText] = useState('');
  const [cascadeExecuting, setCascadeExecuting] = useState(false);
  const [cascadeProgress, setCascadeProgress] = useState<CascadeDeleteProgress | null>(null);
  const [cascadeExecError, setCascadeExecError] = useState('');

  // Support tickets & creator policy override state
  const [ticketFilter, setTicketFilter] = useState<'all' | 'open' | 'in_review' | 'resolved'>('all');
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<Record<string, string>>({});
  const [ticketStatusDrafts, setTicketStatusDrafts] = useState<
    Record<string, SupportTicket['status']>
  >({});
  const [selectedCreatorScope, setSelectedCreatorScope] = useState<string>(currentUser.uid);
  const [overrideMonetization, setOverrideMonetization] = useState<MonetizationSettings>(
    createDefaultCreatorSettings(currentUser.uid, 'profile', currentUser.uid).monetization,
  );
  const [overridePolicyStatus, setOverridePolicyStatus] = useState<PolicyStatus>('clean');
  const [overridePolicyNote, setOverridePolicyNote] = useState('');

  // Ad package pricing form state
  const [editingPkg, setEditingPkg] = useState<AdPackage | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState('100');
  const [pkgDuration, setPkgDuration] = useState('1');
  const [pkgReach, setPkgReach] = useState(isBn ? '২,০০০+ রিচ' : '2,000+ Reach');
  const [pkgFeaturesText, setPkgFeaturesText] = useState(
    isBn
      ? 'মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ'
      : 'Sponsored card in main feed\nHighlighted badge',
  );
  const [pkgSortOrder, setPkgSortOrder] = useState('1');
  const [pkgActive, setPkgActive] = useState(true);

  // Payment settings form state
  const [bkashNumber, setBkashNumber] = useState(paymentConfig.bkashNumber);
  const [bkashType, setBkashType] = useState(paymentConfig.bkashType);
  const [nagadNumber, setNagadNumber] = useState(paymentConfig.nagadNumber);
  const [nagadType, setNagadType] = useState(paymentConfig.nagadType);
  const [rocketNumber, setRocketNumber] = useState(paymentConfig.rocketNumber);
  const [rocketType, setRocketType] = useState(paymentConfig.rocketType);
  const [upayNumber, setUpayNumber] = useState(paymentConfig.upayNumber);
  const [upayType, setUpayType] = useState(paymentConfig.upayType);
  const [bankDetails, setBankDetails] = useState(paymentConfig.bankDetails);
  const [instructions, setInstructions] = useState(paymentConfig.instructions);

  // Monetization config & review notes
  const [reqFollowers, setReqFollowers] = useState(
    String(monetizationConfig?.requiredFollowers ?? DEFAULT_MONETIZATION_CONFIG.requiredFollowers),
  );
  const [reqViews, setReqViews] = useState(
    String(monetizationConfig?.requiredViews ?? DEFAULT_MONETIZATION_CONFIG.requiredViews),
  );
  const [reqPosts, setReqPosts] = useState(
    String(monetizationConfig?.requiredPosts ?? DEFAULT_MONETIZATION_CONFIG.requiredPosts),
  );
  const [adRevPerEvent, setAdRevPerEvent] = useState(
    String(monetizationConfig?.adRevenuePerEvent ?? DEFAULT_MONETIZATION_CONFIG.adRevenuePerEvent),
  );
  const [ratePerViewPost, setRatePerViewPost] = useState(
    String(monetizationConfig?.ratePerViewPost ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewPost ?? 0.05),
  );
  const [ratePerViewVideo, setRatePerViewVideo] = useState(
    String(monetizationConfig?.ratePerViewVideo ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewVideo ?? 0.15),
  );
  const [ratePerViewShort, setRatePerViewShort] = useState(
    String(monetizationConfig?.ratePerViewShort ?? DEFAULT_MONETIZATION_CONFIG.ratePerViewShort ?? 0.1),
  );
  const [minWithdraw, setMinWithdraw] = useState(
    String(monetizationConfig?.minWithdrawalAmount ?? DEFAULT_MONETIZATION_CONFIG.minWithdrawalAmount),
  );
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [previewDocImage, setPreviewDocImage] = useState<string | null>(null);
  const [previewDocFailed, setPreviewDocFailed] = useState(false);

  // Inspect Applicant Modal state
  const [inspectApp, setInspectApp] = useState<MonetizationApplication | null>(null);

  // Edit User Account Modal state
  const [editUserTarget, setEditUserTarget] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editEmailNote, setEditEmailNote] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('user');
  const [editBadgeType, setEditBadgeType] = useState<VerifiedBadgeType>('none');
  const [editVerificationStatus, setEditVerificationStatus] =
    useState<VerificationStatusType>('none');
  const [editIsModerator, setEditIsModerator] = useState(false);
  const [editIsPopular, setEditIsPopular] = useState(false);
  const [editMonetizationStatus, setEditMonetizationStatus] =
    useState<NonNullable<UserProfile['monetizationStatus']>>('none');
  const [editAdWalletDelta, setEditAdWalletDelta] = useState('0');
  const [editEarningsDelta, setEditEarningsDelta] = useState('0');
  const [editReason, setEditReason] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const openEditUserModal = (u: UserProfile) => {
    const resolvedBadge: VerifiedBadgeType = u.badgeType || (u.isVerified ? 'blue' : 'none');
    const resolvedVerifStatus: VerificationStatusType =
      u.verificationStatus || (u.isVerified ? 'approved' : 'none');
    setEditUserTarget(u);
    setEditName(u.displayName);
    setEditBio(u.bio || '');
    setEditCity(u.city || '');
    setEditEmailNote(u.emailNote || '');
    setEditRole((u.role || 'user') as UserRole);
    setEditBadgeType(resolvedBadge);
    setEditVerificationStatus(resolvedVerifStatus);
    setEditIsModerator(Boolean(u.isModerator));
    setEditIsPopular(Boolean(u.isPopular));
    setEditMonetizationStatus((u.monetizationStatus || 'none') as NonNullable<UserProfile['monetizationStatus']>);
    setEditAdWalletDelta('0');
    setEditEarningsDelta('0');
    setEditReason('');
    setErrorMsg('');
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUserTarget || !onEditUserAccount) return;
    setEditSaving(true);
    setErrorMsg('');
    try {
      await onEditUserAccount(editUserTarget, {
        displayName: editName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || editUserTarget.displayName,
        bio: editBio.trim().slice(0, LIMITS.BIO_MAX),
        city: editCity.trim().slice(0, LIMITS.CITY_MAX),
        emailNote: editEmailNote.trim().slice(0, 160),
        role: editRole,
        isVerified: editBadgeType !== 'none',
        badgeType: editBadgeType,
        verificationStatus: editVerificationStatus,
        isModerator: editIsModerator,
        isPopular: editIsPopular,
        monetizationStatus: editMonetizationStatus,
        adWalletDelta: Number(editAdWalletDelta) || 0,
        earningsDelta: Number(editEarningsDelta) || 0,
        reason: editReason.trim().slice(0, 300),
      });
      setEditUserTarget(null);
      setStatusMsg(
        isBn
          ? `"${editName.trim()}" অ্যাকাউন্ট সফলভাবে আপডেট করা হয়েছে।`
          : `Account "${editName.trim()}" updated successfully.`,
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setEditSaving(false);
    }
  };

  useEffect(() => {
    setBkashNumber(paymentConfig.bkashNumber);
    setBkashType(paymentConfig.bkashType);
    setNagadNumber(paymentConfig.nagadNumber);
    setNagadType(paymentConfig.nagadType);
    setRocketNumber(paymentConfig.rocketNumber);
    setRocketType(paymentConfig.rocketType);
    setUpayNumber(paymentConfig.upayNumber);
    setUpayType(paymentConfig.upayType);
    setBankDetails(paymentConfig.bankDetails);
    setInstructions(paymentConfig.instructions);
  }, [paymentConfig]);

  useEffect(() => {
    if (!monetizationConfig) return;
    setReqFollowers(String(monetizationConfig.requiredFollowers));
    setReqViews(String(monetizationConfig.requiredViews));
    setReqPosts(String(monetizationConfig.requiredPosts));
    setAdRevPerEvent(String(monetizationConfig.adRevenuePerEvent));
    setRatePerViewPost(String(monetizationConfig.ratePerViewPost ?? 0.05));
    setRatePerViewVideo(String(monetizationConfig.ratePerViewVideo ?? 0.15));
    setRatePerViewShort(String(monetizationConfig.ratePerViewShort ?? 0.1));
    setMinWithdraw(String(monetizationConfig.minWithdrawalAmount));
  }, [monetizationConfig]);

  const [revAdvertiserRate, setRevAdvertiserRate] = useState(
    String(adRevenueConfig?.advertiserRatePerView ?? DEFAULT_AD_REVENUE_CONFIG.advertiserRatePerView),
  );
  const [revCreatorRate, setRevCreatorRate] = useState(
    String(adRevenueConfig?.creatorRatePerView ?? DEFAULT_AD_REVENUE_CONFIG.creatorRatePerView),
  );
  const [revPostViewRate, setRevPostViewRate] = useState(
    String(adRevenueConfig?.postViewRate ?? DEFAULT_AD_REVENUE_CONFIG.postViewRate),
  );
  const [revVideoViewRate, setRevVideoViewRate] = useState(
    String(adRevenueConfig?.videoViewRate ?? DEFAULT_AD_REVENUE_CONFIG.videoViewRate),
  );
  const [revShortViewRate, setRevShortViewRate] = useState(
    String(adRevenueConfig?.shortViewRate ?? DEFAULT_AD_REVENUE_CONFIG.shortViewRate),
  );
  const [revCooldownSec, setRevCooldownSec] = useState(
    String(adRevenueConfig?.impressionCooldownSeconds ?? DEFAULT_AD_REVENUE_CONFIG.impressionCooldownSeconds),
  );
  const [revAutoPublish, setRevAutoPublish] = useState<boolean>(
    adRevenueConfig?.autoPublishFundedAds ?? DEFAULT_AD_REVENUE_CONFIG.autoPublishFundedAds,
  );

  useEffect(() => {
    if (!adRevenueConfig) return;
    setRevAdvertiserRate(String(adRevenueConfig.advertiserRatePerView));
    setRevCreatorRate(String(adRevenueConfig.creatorRatePerView));
    setRevPostViewRate(String(adRevenueConfig.postViewRate));
    setRevVideoViewRate(String(adRevenueConfig.videoViewRate));
    setRevShortViewRate(String(adRevenueConfig.shortViewRate));
    setRevCooldownSec(String(adRevenueConfig.impressionCooldownSeconds));
    setRevAutoPublish(adRevenueConfig.autoPublishFundedAds ?? true);
  }, [adRevenueConfig]);

  const handleSaveAdRevenueConfigForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveAdRevenueConfig) return;
    const advertiserRatePerView = Math.min(100, Math.max(0, Number(revAdvertiserRate) || 0));
    const creatorRatePerView = Math.min(100, Math.max(0, Number(revCreatorRate) || 0));
    const postViewRate = Math.min(50, Math.max(0, Number(revPostViewRate) || 0));
    const videoViewRate = Math.min(50, Math.max(0, Number(revVideoViewRate) || 0));
    const shortViewRate = Math.min(50, Math.max(0, Number(revShortViewRate) || 0));
    const impressionCooldownSeconds = Math.min(86400, Math.max(5, Math.round(Number(revCooldownSec) || 60)));
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await onSaveAdRevenueConfig({
        advertiserRatePerView,
        creatorRatePerView,
        postViewRate,
        videoViewRate,
        shortViewRate,
        impressionCooldownSeconds,
        autoPublishFundedAds: revAutoPublish,
      });
      setStatusMsg(t('adRevenueConfigSavedToast'));
    } catch {
      setErrorMsg(t('adRevenueConfigSaveError'));
    } finally {
      setBusy(false);
    }
  };

  const creatorScopeOptions = [
    ...users
      .filter((u) => !u.isSample)
      .map((u) => ({
        scopeId: u.uid,
        scopeType: 'profile' as const,
        ownerId: u.uid,
        label: `${t('profile')}: ${u.displayName}`,
      })),
    ...pages.map((p) => ({
      scopeId: p.id,
      scopeType: 'page' as const,
      ownerId: p.creatorId,
      label: `${t('pageLabel')}: ${p.name} (${p.creatorName})`,
    })),
  ];

  const activeCreatorOption =
    creatorScopeOptions.find((o) => o.scopeId === selectedCreatorScope) ||
    creatorScopeOptions[0] || {
      scopeId: currentUser.uid,
      scopeType: 'profile' as const,
      ownerId: currentUser.uid,
      label: `${t('profile')}: ${currentUser.displayName}`,
    };

  useEffect(() => {
    const existing =
      creatorSettingsMap[activeCreatorOption.scopeId] ||
      createDefaultCreatorSettings(
        activeCreatorOption.scopeId,
        activeCreatorOption.scopeType,
        activeCreatorOption.ownerId,
      );
    setOverrideMonetization(existing.monetization);
    setOverridePolicyStatus(existing.policyStatus);
    setOverridePolicyNote(existing.policyNote);
  }, [
    activeCreatorOption.scopeId,
    activeCreatorOption.scopeType,
    activeCreatorOption.ownerId,
    creatorSettingsMap,
  ]);

  const openReports = reports.filter((r) => r.status === 'open');
  const openTickets = supportTickets.filter((ticket) => ticket.status !== 'resolved');
  const pendingAds = ads.filter((a) => a.status === 'pending');
  const activeAds = ads.filter((a) => a.status === 'approved' || a.status === 'active');
  const pendingMonetizationApps = monetizationApps.filter((a) => a.status === 'pending');
  const pendingWithdrawals = withdrawalRequests.filter((w) => w.status === 'pending');
  const pendingVerifications = verificationRequests.filter((v) => v.status === 'pending');
  const pendingAdFunds = adFundRequests.filter((f) => f.status === 'pending');
  const totalAdminRevenue = adminRevenueEntries.reduce((s, r) => s + Number(r.adminShare || 0), 0);
  const totalCreatorRevenue = adminRevenueEntries.reduce(
    (s, r) => s + Number(r.creatorShare || 0),
    0,
  );

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return `${u.displayName} ${u.city} ${u.nameLower || ''}`.toLowerCase().includes(q);
  });

  const filteredAds = ads.filter((a) => (adFilter === 'all' ? true : a.status === adFilter));

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = annTitle.trim().slice(0, LIMITS.ANNOUNCEMENT_TITLE_MAX);
    const body = annBody.trim().slice(0, LIMITS.ANNOUNCEMENT_BODY_MAX);
    if (!title || !body) return;
    setBusy(true);
    setStatusMsg('');
    try {
      await onPublishAnnouncement(title, body);
      setAnnTitle('');
      setAnnBody('');
      setStatusMsg(
        isBn
          ? 'ঘোষণাটি নিউজ ফিডের শীর্ষে প্রকাশ করা হয়েছে।'
          : 'Announcement published to the top of the news feed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMonetizationSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const requiredFollowers = Math.max(0, Math.round(Number(reqFollowers) || 0));
    const requiredViews = Math.max(0, Math.round(Number(reqViews) || 0));
    const requiredPosts = Math.max(0, Math.round(Number(reqPosts) || 0));
    const adRevenuePerEvent = Math.min(20, Math.max(0.1, Number(adRevPerEvent) || 2));
    const parsedPostRate = Math.min(50, Math.max(0, Number(ratePerViewPost) || 0));
    const parsedVideoRate = Math.min(50, Math.max(0, Number(ratePerViewVideo) || 0));
    const parsedShortRate = Math.min(50, Math.max(0, Number(ratePerViewShort) || 0));
    const minWithdrawalAmount = Math.max(50, Math.round(Number(minWithdraw) || 100));

    setBusy(true);
    try {
      await onSaveMonetizationConfig({
        requiredFollowers,
        requiredViews,
        requiredPosts,
        adRevenuePerEvent,
        ratePerViewPost: parsedPostRate,
        ratePerViewVideo: parsedVideoRate,
        ratePerViewShort: parsedShortRate,
        creatorSharePercent: 50,
        minWithdrawalAmount,
      });
      setStatusMsg(
        isBn
          ? 'মনিটাইজেশন যোগ্যতা ও ৫০/৫০ রেভিনিউ সেটিংস সংরক্ষিত হয়েছে।'
          : 'Monetization eligibility & 50/50 revenue settings saved.',
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isBn
            ? 'সেটিংস সংরক্ষণ করা যায়নি।'
            : 'Could not save settings.',
      );
    } finally {
      setBusy(false);
    }
  };

  const resetPackageForm = () => {
    setEditingPkg(null);
    setPkgName('');
    setPkgPrice('100');
    setPkgDuration('1');
    setPkgReach(isBn ? '২,০০০+ রিচ' : '2,000+ Reach');
    setPkgFeaturesText(
      isBn
        ? 'মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ'
        : 'Sponsored card in main feed\nHighlighted badge',
    );
    setPkgSortOrder(String(adPackages.length + 1));
    setPkgActive(true);
  };

  const startEditPackage = (pkg: AdPackage) => {
    setEditingPkg(pkg);
    setPkgName(pkg.name);
    setPkgPrice(String(pkg.price));
    setPkgDuration(String(pkg.durationDays));
    setPkgReach(pkg.estimatedReach);
    setPkgFeaturesText(pkg.features.join('\n'));
    setPkgSortOrder(String(pkg.sortOrder || 1));
    setPkgActive(pkg.isActive);
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleSaveAdPackageForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const cleanName = pkgName.trim().slice(0, LIMITS.AD_PACKAGE_NAME_MAX);
    const price = Math.round(Number(pkgPrice.replace(/[^\d.]/g, '')));
    const durationDays = Math.round(Number(pkgDuration.replace(/[^\d]/g, '')));
    const cleanReach = pkgReach.trim().slice(0, LIMITS.AD_PACKAGE_REACH_MAX);
    const sortOrder = Math.max(0, Math.min(1000, Math.round(Number(pkgSortOrder) || 1)));
    const features = pkgFeaturesText
      .split(/\n|,/)
      .map((f) => f.trim().slice(0, LIMITS.AD_FEATURE_MAX))
      .filter(Boolean)
      .slice(0, 10);

    if (!cleanName) {
      setErrorMsg(
        isBn
          ? 'প্যাকেজের নাম লিখুন (যেমন: স্টার্টার বুস্ট)।'
          : 'Enter a package name (e.g., Starter Boost).',
      );
      return;
    }
    if (!Number.isFinite(price) || price < 50 || price > 10000000) {
      setErrorMsg(
        isBn
          ? 'প্যাকেজের মূল্য ন্যূনতম ৳৫০ টাকা হতে হবে।'
          : 'Package price must be at least ৳50.',
      );
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
      setErrorMsg(
        isBn
          ? 'মেয়াদ ১ থেকে ৩৬৫ দিনের মধ্যে হতে হবে।'
          : 'Duration must be between 1 and 365 days.',
      );
      return;
    }
    if (!cleanReach) {
      setErrorMsg(
        isBn
          ? 'আনুমানিক রিচ / ইম্প্রেশন লিখুন (যেমন: ৫,০০০+ রিচ)।'
          : 'Enter estimated reach/impressions (e.g., 5,000+ Reach).',
      );
      return;
    }

    setBusy(true);
    try {
      await onSaveAdPackage(
        {
          name: cleanName,
          price,
          durationDays,
          estimatedReach: cleanReach,
          features:
            features.length > 0
              ? features
              : [isBn ? 'মেইন ফিডে স্পন্সরড কার্ড' : 'Sponsored card in main feed'],
          isActive: pkgActive,
          sortOrder,
        },
        editingPkg || undefined,
      );
      setStatusMsg(
        editingPkg
          ? isBn
            ? `"${cleanName}" প্যাকেজটি সফলভাবে আপডেট হয়েছে।`
            : `"${cleanName}" package updated successfully.`
          : isBn
            ? `"${cleanName}" নতুন প্যাকেজ যুক্ত হয়েছে।`
            : `"${cleanName}" package added.`,
      );
      resetPackageForm();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isBn
            ? 'প্যাকেজ সংরক্ষণ করা যায়নি।'
            : 'Could not save package.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSavePayments = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await onSavePaymentConfig({
        bkashNumber: bkashNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        bkashType: bkashType.trim().slice(0, 40) || 'Personal',
        nagadNumber: nagadNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        nagadType: nagadType.trim().slice(0, 40) || 'Personal',
        rocketNumber: rocketNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        rocketType: rocketType.trim().slice(0, 40) || 'Personal',
        upayNumber: upayNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        upayType: upayType.trim().slice(0, 40) || 'Personal',
        bankDetails: bankDetails.trim().slice(0, 600),
        instructions: instructions.trim().slice(0, 600),
        allowCustomAdBudget: paymentConfig.allowCustomAdBudget ?? true,
        packagesInitialized: paymentConfig.packagesInitialized ?? false,
      });
      setStatusMsg(
        isBn
          ? 'পেমেন্ট গেটওয়ে নম্বর ও নির্দেশনা সফলভাবে সংরক্ষণ করা হয়েছে।'
          : 'Payment gateway numbers and instructions saved successfully.',
      );
    } finally {
      setBusy(false);
    }
  };

  type NavEntry = {
    key: string;
    tab: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    onSelect?: () => void;
  };

  const navSections: {
    id: string;
    title: string;
    items: NavEntry[];
  }[] = [
    {
      id: 'core',
      title: t('adminSectionCore'),
      items: [
        { key: 'overview', tab: 'overview', label: t('adminDashboard'), icon: LayoutDashboard },
        {
          key: 'features',
          tab: 'features',
          label: t('adminFeatureManager'),
          icon: Sparkles,
          badge: siteFeatures.length > 0 ? siteFeatures.length : undefined,
        },
        { key: 'menu-builder', tab: 'menu-builder', label: t('adminMenuBuilder'), icon: Navigation },
      ],
    },
    {
      id: 'users-content',
      title: t('adminSectionUsersContent'),
      items: [
        {
          key: 'users',
          tab: 'users',
          label: `${t('adminUsersManagement')} (${formatNumber(users.length)})`,
          icon: Users,
        },
        {
          key: 'verification',
          tab: 'verification',
          label: t('adminVerificationQueue'),
          icon: BadgeCheck,
          badge: pendingVerifications.length,
        },
        {
          key: 'content',
          tab: 'content',
          label: t('adminContentModeration'),
          icon: FileText,
          badge: openReports.length,
          onSelect: () => setContentSubTab('posts'),
        },
        {
          key: 'copyright-strikes',
          tab: 'copyright-strikes',
          label: t('adminCopyrightNav'),
          icon: ShieldAlert,
          badge: copyrightStrikes.filter((s) => s.status === 'pending' || s.status === 'appealed')
            .length,
        },
        {
          key: 'support',
          tab: 'support',
          label: t('adminReportsSupport'),
          icon: Headphones,
          badge: openTickets.length,
        },
      ],
    },
    {
      id: 'monetization-ads',
      title: t('adminSectionMonetizationAds'),
      items: [
        {
          key: 'monetization',
          tab: 'monetization',
          label: t('adminMonetizationTab'),
          icon: DollarSign,
          badge: pendingMonetizationApps.length,
        },
        {
          key: 'ad-funds',
          tab: 'ad-funds',
          label: t('adminAdFundRequests'),
          icon: Wallet,
          badge: pendingAdFunds.length,
        },
        {
          key: 'payment-settings',
          tab: 'payment-settings',
          label: t('adminPaymentGateways'),
          icon: Banknote,
        },
        {
          key: 'ads-control',
          tab: 'ads-control',
          label: t('adsControlNav'),
          icon: Radio,
        },
        {
          key: 'yandex-ads',
          tab: 'yandex-ads',
          label: 'Ads Management',
          icon: Sliders,
        },
        {
          key: 'telegram-storage',
          tab: 'telegram-storage',
          label: 'Telegram Storage',
          icon: HardDrive,
        },
        {
          key: 'ad-pricing',
          tab: 'ad-pricing',
          label: t('adminAdNetworksRates'),
          icon: Tag,
        },
        {
          key: 'withdrawals',
          tab: 'monetization',
          label: t('adminWithdrawals'),
          icon: DollarSign,
          badge: pendingWithdrawals.length,
          onSelect: () => {
            window.setTimeout(() => {
              document
                .getElementById('admin-withdrawals-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          },
        },
      ],
    },
    {
      id: 'community-chat',
      title: t('adminSectionCommunityChat'),
      items: [
        {
          key: 'pages-groups',
          tab: 'content',
          label: t('adminPagesGroups'),
          icon: Users,
          badge: pages.length + groups.length > 0 ? pages.length + groups.length : undefined,
          onSelect: () => setContentSubTab('pages'),
        },
        {
          key: 'events-aid',
          tab: 'events-aid',
          label: t('adminEventsFundraisers'),
          icon: Calendar,
          badge: events.length + fundraisers.length > 0 ? events.length + fundraisers.length : undefined,
        },
        {
          key: 'messenger',
          tab: 'messenger',
          label: t('adminMessengerControl'),
          icon: MessageCircle,
        },
        {
          key: 'storage',
          tab: 'storage',
          label: t('adminStorageBackups'),
          icon: HardDrive,
        },
        {
          key: 'audit-log',
          tab: 'audit-log',
          label: t('adminAuditLogs'),
          icon: ShieldAlert,
        },
      ],
    },
    {
      id: 'system',
      title: t('adminSectionSystem'),
      items: [
        { key: 'analytics', tab: 'analytics', label: t('adminAnalytics'), icon: BarChart3 },
        { key: 'marketplace', tab: 'marketplace', label: t('marketplace'), icon: ShoppingBag },
        {
          key: 'ads',
          tab: 'ads',
          label: t('adminAdCampaigns'),
          icon: Megaphone,
          badge: pendingAds.length,
        },
        { key: 'broadcast', tab: 'broadcast', label: t('adminBroadcastBanner'), icon: Megaphone },
        { key: 'roles', tab: 'roles', label: t('adminRolesPermissions'), icon: ShieldCheck },
        { key: 'site-settings', tab: 'site-settings', label: t('adminSiteSettings'), icon: Sliders },
        { key: 'languages', tab: 'languages', label: t('adminLanguageManager'), icon: Globe },
        {
          key: 'page-access',
          tab: 'page-access',
          label: t('adminPageAccessNav'),
          icon: ShieldCheck,
        },
        {
          key: 'privacy-controls',
          tab: 'privacy-controls',
          label: t('adminPrivacyControlsNav'),
          icon: Eye,
        },
        {
          key: 'accounts-security',
          tab: 'accounts-security',
          label: t('adminAccountsSecurityNav'),
          icon: ShieldCheck,
        },
        { key: 'security', tab: 'security', label: t('adminSecurityCenter'), icon: ShieldAlert },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top SaaS Header Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label={t('back')}
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('adminControlPanel')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('adminSubtitle')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
            <Banknote className="w-4 h-4" />
            <span>
              {t('adminPlatformShare')}: ৳{formatNumber(Number(totalAdminRevenue.toFixed(2)))}
            </span>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 tabular-nums">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'ব্যবহারকারী ও ভেরিফাইড' : 'Users & Verified'}
            </p>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatNumber(users.length)} /{' '}
              {formatNumber(users.filter((u) => u.isVerified).length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'পোস্ট ও শর্টস' : 'Posts & Shorts'}
            </p>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {formatNumber(posts.length)} / {formatNumber(shorts.length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'অপেক্ষমাণ ভেরিফিকেশন / মনিটাইজেশন' : 'Pending Verification / Monetization'}
            </p>
            <p className="text-lg font-bold text-blue-700 dark:text-blue-400 mt-0.5">
              {formatNumber(pendingVerifications.length)} /{' '}
              {formatNumber(pendingMonetizationApps.length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'অ্যাড / রিপোর্ট / উত্তোলন' : 'Ads / Reports / Withdrawals'}
            </p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {formatNumber(pendingAds.length)} / {formatNumber(openReports.length)} /{' '}
              {formatNumber(pendingWithdrawals.length)}
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-2.5 text-xs text-blue-700 dark:text-blue-300 font-medium">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {errorMsg}
          </div>
        )}
      </div>

      {/* SaaS Left-Sidebar + Right Content Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-start">
        <aside className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200/80 dark:border-[#1c2c42] p-2.5 flex lg:flex-col gap-3 overflow-x-auto lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {navSections.map((section) => (
            <div key={section.id} className="flex lg:flex-col gap-1 shrink-0">
              <p className="hidden lg:block px-3 pt-1.5 pb-1 text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
                {section.title}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveNavId(item.key);
                      setTab(item.tab);
                      setStatusMsg('');
                      setErrorMsg('');
                      item.onSelect?.();
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#16253b]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {formatNumber(item.badge)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <div className="space-y-4 min-w-0">
          {/* TAB 1: Overview, 50% Revenue Ledger & Announcements */}
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 p-3">
                  <span className="text-slate-600 dark:text-slate-400 block">
                    {isBn ? 'প্ল্যাটফর্ম ৫০% মোট আয়' : 'Platform 50% Revenue'}
                  </span>
                  <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                    ৳{formatNumber(Number(totalAdminRevenue.toFixed(2)))}
                  </span>
                </div>
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 p-3">
                  <span className="text-slate-600 dark:text-slate-400 block">
                    {isBn ? 'ক্রিয়েটর ৫০% মোট শেয়ার' : 'Creator 50% Share'}
                  </span>
                  <span className="text-base font-bold text-blue-700 dark:text-blue-400">
                    ৳{formatNumber(Number(totalCreatorRevenue.toFixed(2)))}
                  </span>
                </div>
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/40 p-3">
                  <span className="text-slate-600 dark:text-slate-400 block">
                    {isBn ? 'সক্রিয় / অপেক্ষমাণ অ্যাড' : 'Active / Pending Ads'}
                  </span>
                  <span className="text-base font-bold text-amber-700 dark:text-amber-400">
                    {formatNumber(activeAds.length)} / {formatNumber(pendingAds.length)}
                  </span>
                </div>
                <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/40 p-3">
                  <span className="text-slate-600 dark:text-slate-400 block">
                    {isBn ? 'ব্লককৃত ব্যবহারকারী' : 'Blocked Users'}
                  </span>
                  <span className="text-base font-bold text-rose-700 dark:text-rose-400">
                    {formatNumber(users.filter((u) => u.isBlocked).length)}
                    {isBn ? ' জন' : ''}
                  </span>
                </div>
              </div>

              {/* 50% Platform Revenue Ledger Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn
                      ? `৫০/৫০ বিজ্ঞাপন রেভিনিউ লেজার (${formatNumber(adminRevenueEntries.length)}টি এন্ট্রি)`
                      : `50/50 Ad Revenue Ledger (${formatNumber(adminRevenueEntries.length)} entries)`}
                  </h3>
                </div>
                {adminRevenueEntries.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    {isBn
                      ? 'এখনো কোনো মনিটাইজড কনটেন্ট বিজ্ঞাপন ইভেন্ট রেকর্ড হয়নি।'
                      : 'No monetized ad revenue events recorded yet.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-3 font-semibold">{isBn ? 'তারিখ' : 'Date'}</th>
                          <th className="py-2 pr-3 font-semibold">{isBn ? 'ক্রিয়েটর' : 'Creator'}</th>
                          <th className="py-2 pr-3 font-semibold">{isBn ? 'ধরন' : 'Type'}</th>
                          <th className="py-2 pr-3 font-semibold">{isBn ? 'মোট' : 'Total'}</th>
                          <th className="py-2 pr-3 font-semibold">{isBn ? 'ক্রিয়েটর ৫০%' : 'Creator 50%'}</th>
                          <th className="py-2 font-semibold">{isBn ? 'প্ল্যাটফর্ম ৫০%' : 'Platform 50%'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {adminRevenueEntries.slice(0, 25).map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
                              {formatTime(entry.createdAtMs)}
                            </td>
                            <td className="py-2 pr-3 font-semibold text-slate-800 dark:text-slate-200">
                              {entry.creatorName}
                            </td>
                            <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                              {entry.contentType === 'short' ? t('shortsTitle') : t('postsLabel')}
                            </td>
                            <td className="py-2 pr-3 text-slate-900 dark:text-slate-100">
                              ৳{formatNumber(entry.totalAmount)}
                            </td>
                            <td className="py-2 pr-3 text-blue-700 dark:text-blue-400 font-semibold">
                              ৳{formatNumber(entry.creatorShare)}
                            </td>
                            <td className="py-2 text-emerald-700 dark:text-emerald-400 font-bold">
                              ৳{formatNumber(entry.adminShare)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <form
                onSubmit={handlePublishAnnouncement}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                  <Megaphone className="w-4 h-4" />
                  <h3 className="text-sm font-bold">
                    {isBn ? 'ফিডের শীর্ষে নতুন ঘোষণা দিন' : 'Publish Feed Announcement'}
                  </h3>
                </div>
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  maxLength={LIMITS.ANNOUNCEMENT_TITLE_MAX}
                  placeholder={isBn ? 'ঘোষণার শিরোনাম...' : 'Announcement title...'}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
                <textarea
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  maxLength={LIMITS.ANNOUNCEMENT_BODY_MAX}
                  rows={3}
                  placeholder={
                    isBn
                      ? 'সবার জন্য গুরুত্বপূর্ণ বার্তা লিখুন...'
                      : 'Write an important message for all users...'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busy || !annTitle.trim() || !annBody.trim()}
                    className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isBn ? 'ঘোষণা প্রকাশ করুন' : 'Publish Announcement'}
                  </button>
                </div>
              </form>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn ? 'প্রকাশিত ঘোষণাসমূহ' : 'Published Announcements'}
                </h3>
                {announcements.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {isBn ? 'কোনো ঘোষণা প্রকাশ করা হয়নি।' : 'No announcements published yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {ann.title}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {ann.body}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {formatTime(ann.createdAtMs)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAnnouncement(ann.id)}
                          aria-label={t('delete')}
                          className="min-w-[40px] min-h-[40px] rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1B: Dynamic Monetization Config, Applications & Withdrawals */}
          {tab === 'monetization' && (
            <div className="space-y-4">
              {/* Dynamic Monetization Targets */}
              <form
                onSubmit={handleSaveMonetizationSettingsForm}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {isBn
                        ? 'ডায়নামিক মনিটাইজেশন যোগ্যতা ও ৫০/৫০ শেয়ার সেটিংস'
                        : 'Dynamic Monetization Eligibility & 50/50 Share Settings'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isBn
                        ? 'এখানে সেট করা শর্তগুলো সরাসরি ইউজারদের ক্রিয়েটর ড্যাশবোর্ডে প্রদর্শিত হয়।'
                        : 'Requirements set here appear live in users’ Creator Dashboards.'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg">
                    {isBn ? 'ক্রিয়েটর ৫০% · প্ল্যাটফর্ম ৫০%' : 'Creator 50% · Platform 50%'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 tabular-nums">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'প্রয়োজনীয় ফলোয়ার' : 'Required Followers'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={reqFollowers}
                      onChange={(e) => setReqFollowers(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'প্রয়োজনীয় ভিউ' : 'Required Views'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={reqViews}
                      onChange={(e) => setReqViews(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'প্রয়োজনীয় পোস্ট' : 'Required Posts'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={reqPosts}
                      onChange={(e) => setReqPosts(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'প্রতি অ্যাড ইভেন্ট (৳)' : 'Per Ad Event (৳)'}
                    </label>
                    <input
                      type="number"
                      min={0.1}
                      max={20}
                      step="0.1"
                      value={adRevPerEvent}
                      onChange={(e) => setAdRevPerEvent(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isBn ? 'সর্বনিম্ন উত্তোলন (৳)' : 'Min Withdrawal (৳)'}
                    </label>
                    <input
                      type="number"
                      min={50}
                      value={minWithdraw}
                      onChange={(e) => setMinWithdraw(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Per-View Monetization Rates */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn
                      ? 'প্রতি ভিউ আয়ের হার (Per-View Monetization Rates, ৳ BDT)'
                      : 'Per-View Monetization Rates (৳ BDT per counted view)'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isBn ? 'প্রতি পোস্ট ভিউ (৳)' : 'Per Post View (৳)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.01"
                        value={ratePerViewPost}
                        onChange={(e) => setRatePerViewPost(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isBn ? 'প্রতি ভিডিও ভিউ (৳)' : 'Per Video View (৳)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.01"
                        value={ratePerViewVideo}
                        onChange={(e) => setRatePerViewVideo(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isBn ? 'প্রতি শর্টস ভিউ (৳)' : 'Per Short View (৳)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step="0.01"
                        value={ratePerViewShort}
                        onChange={(e) => setRatePerViewShort(e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    {isBn ? 'মনিটাইজেশন সেটিংস সেভ করুন' : 'Save Monetization Settings'}
                  </button>
                </div>
              </form>

              {/* Monetization Applications Queue */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? `মনিটাইজেশন আবেদনসমূহ (${formatNumber(monetizationApps.length)}টি)`
                    : `Monetization Applications (${formatNumber(monetizationApps.length)})`}
                </h3>
                {monetizationApps.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn ? 'কোনো মনিটাইজেশন আবেদন এখনো আসেনি।' : 'No monetization applications yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {monetizationApps.map((app) => (
                      <div key={app.id} className="py-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                              {app.targetName} (
                              {app.targetType === 'page' ? t('pageLabel') : t('profile')})
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {isBn ? 'আবেদনকারী:' : 'Applicant:'} {app.applicantName} ·{' '}
                              {t('followersLabel')}: {formatNumber(app.followersCount)} ·{' '}
                              {isBn ? 'ভিউ:' : 'Views:'} {formatNumber(app.viewsCount)} ·{' '}
                              {t('postsLabel')}: {formatNumber(app.postsCount)}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                              app.status === 'approved'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : app.status === 'rejected'
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {app.status === 'approved'
                              ? t('statusApproved')
                              : app.status === 'rejected'
                                ? t('statusRejected')
                                : t('statusPending')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={reviewNotes[app.id] ?? app.adminNote ?? ''}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                            }
                            placeholder={isBn ? 'অ্যাডমিন নোট (ঐচ্ছিক)...' : 'Admin note (optional)...'}
                            className="flex-1 min-w-[180px] min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => setInspectApp(app)}
                            className="min-h-[36px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isBn ? 'অ্যাকাউন্ট দেখুন' : 'Inspect Account'}</span>
                          </button>
                          {app.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onReviewMonetizationApp(
                                  app,
                                  'approved',
                                  (reviewNotes[app.id] ?? '').trim(),
                                )
                              }
                              className="min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              {t('adminApproveBtn')}
                            </button>
                          )}
                          {app.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onReviewMonetizationApp(
                                  app,
                                  'rejected',
                                  (reviewNotes[app.id] ?? '').trim(),
                                )
                              }
                              className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60"
                            >
                              {t('adminRejectBtn')}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Withdrawal Requests Queue */}
              <div
                id="admin-withdrawals-section"
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 scroll-mt-20"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? `টাকা উত্তোলন অনুরোধ (${formatNumber(withdrawalRequests.length)}টি)`
                    : `Withdrawal Requests (${formatNumber(withdrawalRequests.length)})`}
                </h3>
                {withdrawalRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn ? 'কোনো উত্তোলন অনুরোধ নেই।' : 'No withdrawal requests yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {withdrawalRequests.map((req) => (
                      <div key={req.id} className="py-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                              {req.userName} · ৳{formatNumber(req.amount)} ({req.method.toUpperCase()})
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {isBn ? 'নম্বর/অ্যাকাউন্ট:' : 'Account:'}{' '}
                              <strong>{req.accountNumber}</strong>
                              {req.accountDetails ? ` · ${req.accountDetails}` : ''} ·{' '}
                              {formatTime(req.createdAtMs)}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                              req.status === 'paid'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : req.status === 'approved'
                                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                  : req.status === 'rejected'
                                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {req.status === 'paid'
                              ? isBn
                                ? 'পরিশোধিত'
                                : 'Paid'
                              : req.status === 'approved'
                                ? t('statusApproved')
                                : req.status === 'rejected'
                                  ? t('statusRejected')
                                  : t('statusPending')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={reviewNotes[req.id] ?? req.adminNote ?? ''}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder={
                              isBn
                                ? 'পেমেন্ট রেফারেন্স বা মন্তব্য...'
                                : 'Payment reference or note...'
                            }
                            className="flex-1 min-w-[180px] min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                          {req.status !== 'paid' && req.status !== 'rejected' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onReviewWithdrawal(
                                    req,
                                    'paid',
                                    (reviewNotes[req.id] ?? '').trim(),
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                              >
                                {isBn ? 'পরিশোধিত চিহ্নিত করুন' : 'Mark as Paid'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onReviewWithdrawal(
                                    req,
                                    'rejected',
                                    (reviewNotes[req.id] ?? '').trim(),
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60"
                              >
                                {isBn ? 'বাতিল (রিফান্ড)' : 'Reject (Refund)'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1C: Verified Badge Management Queue */}
          {tab === 'verification' && (() => {
            const getReqBadge = (req: VerificationRequest): Exclude<VerifiedBadgeType, 'none'> =>
              req.badgeType || 'blue';
            const filteredVerifications = verificationRequests.filter((req) => {
              const badge = getReqBadge(req);
              if (verifBadgeFilter !== 'all' && badge !== verifBadgeFilter) return false;
              if (verifStatusFilter !== 'all' && req.status !== verifStatusFilter) return false;
              return true;
            });
            const badgeFilterCounts = {
              all: verificationRequests.length,
              creator: verificationRequests.filter((r) => getReqBadge(r) === 'creator').length,
              short_creator: verificationRequests.filter((r) => getReqBadge(r) === 'short_creator').length,
              gaming: verificationRequests.filter((r) => getReqBadge(r) === 'gaming').length,
              blue: verificationRequests.filter((r) => getReqBadge(r) === 'blue').length,
            };
            const statusFilterCounts = {
              all: verificationRequests.length,
              pending: verificationRequests.filter((r) => r.status === 'pending').length,
              approved: verificationRequests.filter((r) => r.status === 'approved').length,
              rejected: verificationRequests.filter((r) => r.status === 'rejected').length,
            };
            const badgePillStyles: Record<Exclude<VerifiedBadgeType, 'none'>, string> = {
              creator:
                'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900',
              short_creator:
                'bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200 dark:border-fuchsia-900',
              gaming:
                'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
              blue:
                'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900',
            };

            return (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BadgeCheck className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {isBn
                        ? `ভেরিফায়েড ব্যাজ আবেদন (${formatNumber(filteredVerifications.length)}/${formatNumber(verificationRequests.length)}টি)`
                        : `Verified Badge Applications (${formatNumber(filteredVerifications.length)}/${formatNumber(verificationRequests.length)})`}
                    </h3>
                  </div>

                  {/* Quick Legend */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <VerifiedBadge variant="creator" size="xs" />
                      {isBn ? 'ক্রিয়েটর' : 'Creator'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <VerifiedBadge variant="short_creator" size="xs" />
                      {isBn ? 'শর্ট ক্রিয়েটর' : 'Short Creator'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <VerifiedBadge variant="gaming" size="xs" />
                      {isBn ? 'গেমিং' : 'Gaming'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <VerifiedBadge variant="blue" size="xs" />
                      {isBn ? 'ব্লু' : 'Blue'}
                    </span>
                  </div>
                </div>

                {/* Filters: Badge Type & Status */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {isBn ? 'ব্যাজের ধরন অনুযায়ী ফিল্টার' : 'Filter by Badge Type'}
                    </label>
                    <select
                      value={verifBadgeFilter}
                      onChange={(e) =>
                        setVerifBadgeFilter(
                          e.target.value as 'all' | 'creator' | 'short_creator' | 'gaming' | 'blue',
                        )
                      }
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-900 dark:text-slate-100"
                    >
                      <option value="all">
                        {isBn ? `সব ব্যাজ (${formatNumber(badgeFilterCounts.all)})` : `All Badges (${formatNumber(badgeFilterCounts.all)})`}
                      </option>
                      <option value="creator">
                        {isBn ? `ক্রিয়েটর ব্যাজ (${formatNumber(badgeFilterCounts.creator)})` : `Creator Badge (${formatNumber(badgeFilterCounts.creator)})`}
                      </option>
                      <option value="short_creator">
                        {isBn ? `শর্ট ক্রিয়েটর ব্যাজ (${formatNumber(badgeFilterCounts.short_creator)})` : `Short Creator Badge (${formatNumber(badgeFilterCounts.short_creator)})`}
                      </option>
                      <option value="gaming">
                        {isBn ? `গেমিং ব্যাজ (${formatNumber(badgeFilterCounts.gaming)})` : `Gaming Badge (${formatNumber(badgeFilterCounts.gaming)})`}
                      </option>
                      <option value="blue">
                        {isBn ? `ব্লু ভেরিফায়েড (${formatNumber(badgeFilterCounts.blue)})` : `Blue Verified (${formatNumber(badgeFilterCounts.blue)})`}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {isBn ? 'স্ট্যাটাস অনুযায়ী ফিল্টার' : 'Filter by Status'}
                    </label>
                    <select
                      value={verifStatusFilter}
                      onChange={(e) =>
                        setVerifStatusFilter(
                          e.target.value as 'all' | 'pending' | 'approved' | 'rejected',
                        )
                      }
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-900 dark:text-slate-100"
                    >
                      <option value="all">
                        {isBn ? `সব স্ট্যাটাস (${formatNumber(statusFilterCounts.all)})` : `All Statuses (${formatNumber(statusFilterCounts.all)})`}
                      </option>
                      <option value="pending">
                        {isBn ? `অপেক্ষমাণ (${formatNumber(statusFilterCounts.pending)})` : `Pending (${formatNumber(statusFilterCounts.pending)})`}
                      </option>
                      <option value="approved">
                        {isBn ? `অনুমোদিত (${formatNumber(statusFilterCounts.approved)})` : `Approved (${formatNumber(statusFilterCounts.approved)})`}
                      </option>
                      <option value="rejected">
                        {isBn ? `বাতিল (${formatNumber(statusFilterCounts.rejected)})` : `Rejected (${formatNumber(statusFilterCounts.rejected)})`}
                      </option>
                    </select>
                  </div>
                </div>

                {filteredVerifications.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                    {verificationRequests.length === 0
                      ? isBn
                        ? 'কোনো ভেরিফিকেশন আবেদন এখনো জমা পড়েনি।'
                        : 'No verification badge applications submitted yet.'
                      : isBn
                        ? 'নির্বাচিত ফিল্টারে কোনো আবেদন পাওয়া যায়নি।'
                        : 'No applications match the selected filters.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredVerifications.map((req) => {
                      const reqBadge = getReqBadge(req);
                      const safeLink = req.channelLink ? toSafeHttpUrl(req.channelLink) : '';
                      const applicantUser = users.find((u) => u.uid === req.userId);
                      return (
                        <div key={req.id} className="py-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <UserAvatar
                                name={req.userName || applicantUser?.displayName || 'User'}
                                photoUrl={req.userPhoto || applicantUser?.photoUrl}
                                size="sm"
                              />
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {req.targetName}
                                  </p>
                                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                    ({req.targetType === 'page' ? t('pageLabel') : t('profile')})
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badgePillStyles[reqBadge]}`}
                                  >
                                    <VerifiedBadge variant={reqBadge} size="xs" />
                                    <span>{getBadgeTypeLabel(reqBadge, isBn)}</span>
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span>
                                    {isBn ? 'আবেদনকারী:' : 'Applicant:'}{' '}
                                    <strong className="text-slate-700 dark:text-slate-200">
                                      {req.userName}
                                    </strong>
                                  </span>
                                  <span>·</span>
                                  <span>{formatTime(req.createdAtMs)}</span>
                                  {onOpenProfile && (
                                    <>
                                      <span>·</span>
                                      <button
                                        type="button"
                                        onClick={() => onOpenProfile(req.userId)}
                                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>{isBn ? 'প্রোফাইল দেখুন' : 'View Profile'}</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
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
                                ? isBn
                                  ? 'অনুমোদিত ✓'
                                  : 'Approved ✓'
                                : req.status === 'rejected'
                                  ? t('statusRejected')
                                  : t('statusPending')}
                            </span>
                          </div>

                          {/* Submitted Proof Details */}
                          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 p-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                            <p>
                              <span className="text-slate-500 dark:text-slate-400">
                                {isBn ? 'আইনি নাম:' : 'Legal Name:'}
                              </span>{' '}
                              <strong>{req.fullName}</strong> ·{' '}
                              <span className="text-slate-500 dark:text-slate-400">
                                {isBn ? 'আইডি ধরন:' : 'ID Type:'}
                              </span>{' '}
                              {isBn ? IDENTITY_LABELS[req.identityType].bn : IDENTITY_LABELS[req.identityType].en} ·{' '}
                              <span className="text-slate-500 dark:text-slate-400">
                                {isBn ? 'নম্বর:' : 'ID #:'}
                              </span>{' '}
                              <strong className="font-mono">{req.documentNumber}</strong>
                            </p>

                            {safeLink && (
                              <p className="flex flex-wrap items-center gap-1.5">
                                <span className="text-slate-500 dark:text-slate-400">
                                  {isBn ? 'চ্যানেল/পেজ লিংক:' : 'Channel / Page Link:'}
                                </span>
                                <a
                                  href={safeLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline break-all"
                                >
                                  <span>{safeLink}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              </p>
                            )}

                            {req.followerProof && (
                              <p>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {isBn ? 'ফলোয়ার / প্রমাণ:' : 'Followers / Proof:'}
                                </span>{' '}
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {req.followerProof}
                                </span>
                              </p>
                            )}

                            {req.reason && (
                              <p>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {isBn ? 'সংক্ষিপ্ত বিবরণ / কারণ:' : 'Reason / Bio:'}
                                </span>{' '}
                                <span>{req.reason}</span>
                              </p>
                            )}
                          </div>

                          {req.documentImageUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewDocFailed(false);
                                setPreviewDocImage(req.documentImageUrl);
                              }}
                              className="inline-flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <img
                                src={req.documentImageUrl}
                                alt={isBn ? 'পরিচয়পত্র ডকুমেন্ট' : 'Identity document'}
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                                className="h-16 w-24 object-cover rounded-lg"
                              />
                              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 pr-2">
                                {isBn ? 'ডকুমেন্ট বড় করে দেখুন' : 'View Document Large'}
                              </span>
                            </button>
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={reviewNotes[req.id] ?? req.adminNote ?? ''}
                              onChange={(e) =>
                                setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder={
                                isBn
                                  ? 'অ্যাডমিন নোট বা বাতিলের কারণ (ঐচ্ছিক)...'
                                  : 'Admin note or rejection reason (optional)...'
                              }
                              className="flex-1 min-w-[200px] min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                            />
                            {req.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onReviewVerification(
                                    req,
                                    'approved',
                                    (reviewNotes[req.id] ?? '').trim(),
                                  )
                                }
                                className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {isBn
                                    ? `${getBadgeTypeLabel(reqBadge, true)} অনুমোদন`
                                    : `Approve ${getBadgeTypeLabel(reqBadge, false)}`}
                                </span>
                              </button>
                            )}
                            {req.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onReviewVerification(
                                    req,
                                    'rejected',
                                    (reviewNotes[req.id] ?? '').trim(),
                                  )
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60"
                              >
                                {t('adminRejectBtn')}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB: Ad Fund Top-Up Requests Queue */}
          {tab === 'ad-funds' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? `অ্যাড ফান্ড টপ-আপ অনুরোধ (${formatNumber(adFundRequests.length)}টি)`
                    : `Ad Fund Top-Up Requests (${formatNumber(adFundRequests.length)})`}
                </h3>
              </div>
              {adFundRequests.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  {isBn
                    ? 'কোনো অ্যাড ফান্ড অনুরোধ এখনো জমা পড়েনি।'
                    : 'No ad fund top-up requests yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adFundRequests.map((req) => (
                    <div key={req.id} className="py-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <UserAvatar name={req.userName} photoUrl={req.userPhoto} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                              {req.userName} · ৳{formatNumber(req.amount)}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                              {PAYMENT_METHOD_LABELS[req.paymentMethod] || req.paymentMethod} ·{' '}
                              {req.senderNumber} · TrxID: {req.transactionId}
                            </p>
                            <p className="text-[11px] text-slate-400">{formatTime(req.createdAtMs)}</p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                            req.status === 'approved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : req.status === 'rejected'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {req.status === 'approved'
                            ? t('statusApproved')
                            : req.status === 'rejected'
                              ? t('statusRejected')
                              : t('statusPending')}
                        </span>
                      </div>

                      {req.status === 'pending' && onReviewAdFund && (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={reviewNotes[req.id] ?? ''}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder={isBn ? 'অ্যাডমিন নোট (ঐচ্ছিক)...' : 'Admin note (optional)...'}
                            className="flex-1 min-w-[180px] min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onReviewAdFund(req, 'approved', (reviewNotes[req.id] ?? '').trim())
                            }
                            className="min-h-[36px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            {isBn ? 'অনুমোদন ও ব্যালেন্স যোগ' : 'Approve & Credit'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onReviewAdFund(req, 'rejected', (reviewNotes[req.id] ?? '').trim())
                            }
                            className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100"
                          >
                            {t('adminRejectBtn')}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NEW DEDICATED ADMIN SECTIONS */}
          {tab === 'page-access' && (
            <PageAccessAdminTab
              pages={pages}
              users={users}
              friendships={friendships}
              onUpdatePageRoles={onUpdatePageRoles}
              onTransferOwnership={onTransferPageOwnership}
            />
          )}

          {tab === 'privacy-controls' && (
            <PrivacyDefaultsAdminTab
              defaults={privacyDefaults}
              onSaveDefaults={onSavePrivacyDefaults}
            />
          )}

          {tab === 'accounts-security' && (
            <AccountsCenterAdminTab users={users} pages={pages} />
          )}

          {tab === 'copyright-strikes' && (
            <CopyrightStrikesAdminTab
              strikes={copyrightStrikes}
              users={users}
              onAction={onCopyrightAction}
            />
          )}

          {/* TAB: Immutable Admin Audit Log */}
          {tab === 'audit-log' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? `অ্যাডমিন অডিট লগ (${formatNumber(auditLogs.length)}টি)`
                    : `Admin Audit Log (${formatNumber(auditLogs.length)})`}
                </h3>
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  {isBn ? 'এখনো কোনো অডিট লগ এন্ট্রি নেই।' : 'No audit log entries recorded yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {log.action}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            · {log.targetType}: {log.targetName || log.targetId}
                          </span>
                          {log.source && (
                            <span className="ml-2 inline-block px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 font-mono">
                              {log.source}
                            </span>
                          )}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 break-words">{log.details}</p>
                        <p className="text-[11px] text-slate-400">
                          {isBn ? 'অ্যাডমিন / উৎস:' : 'By:'} {log.adminName}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {formatTime(log.createdAtMs)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NEW MODULAR ADMIN TABS */}
          {tab === 'features' && (
            <FeatureManagerTab
              features={siteFeatures}
              isSeeded={featuresSeeded}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'ads-control' && onSaveAdsControlConfig && (
            <AdsControlTab
              config={adsControlConfig || { ...DEFAULT_ADS_CONTROL_CONFIG, updatedAtMs: 0 }}
              recentEvents={adNetworkEvents}
              onSaveConfig={onSaveAdsControlConfig}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'yandex-ads' && (
            <YandexAdsManagementTab
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'telegram-storage' && onRebackupPost && onRebackupShort && (
            <TelegramStorageTab
              posts={posts}
              shorts={shorts}
              onRebackupPost={onRebackupPost}
              onRebackupShort={onRebackupShort}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'menu-builder' && (
            <MenuNavBuilderTab
              features={siteFeatures}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'analytics' && (
            <AnalyticsTab
              users={users}
              posts={posts}
              shorts={shorts}
              pages={pages}
              groups={groups}
              marketplaceItems={marketplaceItems}
              ads={ads}
              events={events}
              fundraisers={fundraisers}
            />
          )}

          {tab === 'events-aid' && (
            <EventsFundraisersAdminTab
              events={events}
              fundraisers={fundraisers}
              onDeleteEvent={onDeleteEvent}
              onDeleteFundraiser={onDeleteFundraiser}
            />
          )}

          {tab === 'messenger' && (
            <MessengerControlsTab
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'broadcast' && (
            <BroadcastBannerTab
              currentUser={currentUser}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'roles' && (
            <RolesPermissionsTab
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'site-settings' && (
            <SiteSettingsTab
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'languages' && (
            <LanguageManagerTab
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'storage' && (
            <StorageMediaTab
              posts={posts}
              shorts={shorts}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

          {tab === 'security' && (
            <SecurityCenterTab
              features={siteFeatures}
              users={users}
              posts={posts}
              pages={pages}
              groups={groups}
              onStatusMessage={(m) => {
                setErrorMsg('');
                setStatusMsg(m);
              }}
              onErrorMessage={(m) => {
                setStatusMsg('');
                setErrorMsg(m);
              }}
            />
          )}

      {/* TAB 2: Users Management */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          {/* One-click Community Accounts Importer */}
          <div className="rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 shrink-0" />
                <span>{t('adminSeedImportTitle')}</span>
              </p>
              <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 tabular-nums">
                {t('adminSeedImportDesc', {
                  users: formatNumber(COMMUNITY_SEED_STATS.users),
                  posts: formatNumber(COMMUNITY_SEED_STATS.posts),
                  comments: formatNumber(COMMUNITY_SEED_STATS.comments),
                  existing: formatNumber(existingSeedCount),
                })}
              </p>
            </div>
            <button
              type="button"
              disabled={importingSeed}
              onClick={handleImportCommunityAccounts}
              className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              {importingSeed ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>
                {importingSeed
                  ? t('adminSeedImportingBtn')
                  : allSeedUsersPresent
                    ? t('adminSeedSyncBtn')
                    : t('adminSeedImportBtn')}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('adminAllUsers')} ({formatNumber(filteredUsers.length)})
            </h3>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t('adminSearchUserPlaceholder')}
                  className="w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const rows = [
                    ['UID', 'Name', 'Role', 'Verified', 'Badge', 'Followers', 'Blocked', 'Wallet', 'AdWallet'],
                    ...filteredUsers.map((u) => [
                      u.uid,
                      `"${(u.displayName || '').replace(/"/g, '""')}"`,
                      u.role || 'user',
                      u.isVerified ? 'yes' : 'no',
                      u.badgeType || 'none',
                      String(u.followersCount || 0),
                      u.isBlocked ? 'yes' : 'no',
                      String(u.walletBalance || 0),
                      String(u.adWalletBalance || 0),
                    ]),
                  ];
                  const csv = rows.map((r) => r.join(',')).join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `bondhumela-users-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setStatusMsg(isBn ? 'CSV ডাউনলোড হয়েছে।' : 'Users CSV exported.');
                }}
                className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredUsers.map((u) => {
              const isSelf = u.uid === currentUser.uid;
              return (
                <div
                  key={u.uid}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      name={u.displayName}
                      photoUrl={u.photoUrl}
                      size="sm"
                      online={isUserActive(u)}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate flex flex-wrap items-center gap-1.5">
                        <span className="truncate">
                          {u.displayName} {isSelf ? `(${t('youLabel')})` : ''}
                        </span>
                        <UserBadges user={u} size="xs" />
                        {u.isProfileLocked && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('adminProfileLockedBadge')}</span>
                          </span>
                        )}
                        {u.isPictureGuardOn && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[10px] font-semibold text-blue-700 dark:text-blue-300 shrink-0">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            <span>{t('adminPictureShieldBadge')}</span>
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {u.city || (isBn ? 'বাংলাদেশ' : 'Bangladesh')} ·{' '}
                        {u.isBlocked ? t('adminBlockedStatus') : t('adminActiveStatus')} ·{' '}
                        {isBn ? 'ফলোয়ার:' : 'Followers:'} {formatNumber(Number(u.followersCount || 0))} ·{' '}
                        {isBn ? 'আয়:' : 'Earnings:'} ৳{formatNumber(Number((u.walletBalance || 0).toFixed(2)))} ·{' '}
                        {isBn ? 'অ্যাড ফান্ড:' : 'Ad Wallet:'} ৳{formatNumber(Number((u.adWalletBalance || 0).toFixed(2)))}
                        {u.monetizationStatus === 'approved'
                          ? ` · ${isBn ? 'মনিটাইজড' : 'Monetized'}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    {onEditUserAccount && (
                      <button
                        type="button"
                        onClick={() => openEditUserModal(u)}
                        className="min-h-[38px] px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-semibold flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isBn ? 'এডিট' : 'Edit'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleVerifyUser(u)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        u.isVerified
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{u.isVerified ? t('adminUnverifyBtn') : t('adminVerifyBtn')}</span>
                    </button>
                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleBlockUser(u)}
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                            u.isBlocked
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                          }`}
                        >
                          {u.isBlocked ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>{t('adminUnblockBtn')}</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>{t('adminBlockBtn')}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteUser(u)}
                          title={t('adminDeleteUserBtn')}
                          aria-label={t('adminDeleteUserBtn')}
                          className="min-w-[38px] min-h-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setCascadeTarget(u);
                            setCascadeLoading(true);
                            setCascadeScanError('');
                            setCascadePlan(null);
                            setCascadeIncludeMarketplace(true);
                            setCascadeCommunityAction('transfer');
                            setCascadeOwnerSearch('');
                            const defaultOwner =
                              users.find((x) => x.uid === currentUser.uid && x.uid !== u.uid) ||
                              users.find((x) => x.uid !== u.uid && !x.isBlocked) ||
                              null;
                            setCascadeSelectedOwnerId(defaultOwner?.uid || '');
                            setCascadeConfirmChecked(false);
                            setCascadeConfirmText('');
                            setCascadeProgress(null);
                            setCascadeExecError('');
                            try {
                              const scanned = await scanUserCascadeData(u.uid);
                              setCascadePlan(scanned);
                            } catch (err: unknown) {
                              setCascadeScanError(
                                err instanceof Error ? err.message : t('adminCascadeScanError'),
                              );
                            } finally {
                              setCascadeLoading(false);
                            }
                          }}
                          className="min-h-[38px] px-2.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>{t('adminCascadeDeleteBtn')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Content & Reports Moderation */}
      {tab === 'content' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                {
                  id: 'reports',
                  label: `${isBn ? 'রিপোর্ট' : 'Reports'} (${formatNumber(openReports.length)})`,
                },
                { id: 'posts', label: `${t('postsLabel')} (${formatNumber(posts.length)})` },
                { id: 'shorts', label: `${t('shortsTitle')} (${formatNumber(shorts.length)})` },
                { id: 'pages', label: `${t('pages')} (${formatNumber(pages.length)})` },
                { id: 'groups', label: `${t('groups')} (${formatNumber(groups.length)})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setContentSubTab(s.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  contentSubTab === s.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {contentSubTab === 'reports' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reports.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <ShieldAlert className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {isBn ? 'কোনো রিপোর্ট পাওয়া যায়নি।' : 'No reports found.'}
                  </p>
                </div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {isBn ? 'রিপোর্টকারী:' : 'Reporter:'} {rep.reporterName} ·{' '}
                        <span className="text-slate-500 dark:text-slate-400 font-normal">
                          {rep.targetType === 'post'
                            ? isBn
                              ? 'পোস্ট'
                              : 'Post'
                            : rep.targetType === 'comment'
                              ? t('comment')
                              : t('profile')}
                        </span>
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          rep.status === 'open'
                            ? 'text-amber-600 dark:text-amber-400'
                            : rep.status === 'resolved'
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {rep.status === 'open'
                          ? t('statusPending')
                          : rep.status === 'resolved'
                            ? isBn
                              ? 'সমাধানকৃত'
                              : 'Resolved'
                            : t('statusRejected')}
                      </span>
                    </div>
                    <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                      {isBn ? 'কারণ:' : 'Reason:'} {rep.reason}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-xl p-2.5">
                      {rep.targetPreview}
                    </p>
                    {rep.status === 'open' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep, 'delete_target')}
                          className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            {rep.targetType === 'user'
                              ? isBn
                                ? 'ব্যবহারকারী ব্লক'
                                : 'Block User'
                              : isBn
                                ? 'বিষয়বস্তু মুছুন'
                                : 'Delete Content'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep, 'dismiss')}
                          className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isBn ? 'বাতিল বলে চিহ্নিত' : 'Dismiss Report'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'posts' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {post.authorName}{' '}
                      <span className="text-slate-400 font-normal">
                        · {formatTime(post.createdAtMs)}
                      </span>
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 line-clamp-2">
                      {post.text || (isBn ? '(ছবি বা লিঙ্ক পোস্ট)' : '(Photo or Link post)')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePost(post)}
                    className="min-h-[38px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('delete')}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {contentSubTab === 'shorts' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {shorts.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  {t('noShortsTitle')}
                </p>
              ) : (
                shorts.map((s) => (
                  <div
                    key={s.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {s.authorName} · {formatTime(s.createdAtMs)}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 truncate mt-0.5">
                        {s.title || s.videoUrl}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteShort(s)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'pages' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pages.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  {t('noPagesFound')}
                </p>
              ) : (
                pages.map((p) => (
                  <div
                    key={p.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.category} · {isBn ? 'নির্মাতা:' : 'Creator:'} {p.creatorName} ·{' '}
                        {formatNumber(p.memberCount)} {t('followersCount')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePage(p)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'groups' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {groups.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                  {t('noGroupsFound')}
                </p>
              ) : (
                groups.map((g) => (
                  <div
                    key={g.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {g.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {g.category} · {isBn ? 'নির্মাতা:' : 'Creator:'} {g.creatorName} ·{' '}
                        {formatNumber(g.memberCount)} {t('membersCount')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGroup(g)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Marketplace Control */}
      {tab === 'marketplace' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('marketplaceTitle')} ({formatNumber(marketplaceItems.length)})
          </h3>
          {marketplaceItems.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              {t('noProductsFound')}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {marketplaceItems.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        ৳ {formatNumber(item.price)} ·{' '}
                        {(() => {
                          const catMap: Record<string, string> = {
                            'ইলেকট্রনিক্স': t('mktCatElectronics'),
                            'মোবাইল': t('mktCatMobile'),
                            'ফ্যাশন': t('mktCatFashion'),
                            'হোম অ্যান্ড লিভিং': t('mktCatHome'),
                            'গাড়ি ও বাইক': t('mktCatVehicles'),
                            'প্রপার্টি': t('mktCatProperty'),
                            'বই': t('mktCatBooks'),
                            'সার্ভিস': t('mktCatServices'),
                            'অন্যান্য': t('catOther'),
                          };
                          return catMap[item.category] || item.category;
                        })()}{' '}
                        · {item.location} · {t('sellerLabel')}: {item.sellerName}
                      </p>
                      <p className="text-[11px] font-semibold mt-0.5">
                        <span
                          className={
                            item.isApproved
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {item.isApproved ? t('statusApproved') : t('statusPending')}
                        </span>
                        {item.isFeatured && (
                          <span className="text-blue-700 dark:text-blue-400 ml-2">
                            · {t('featuredBadge')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleApproveMarketplace(item)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        item.isApproved
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {item.isApproved
                          ? isBn
                            ? 'অনুমোদন প্রত্যাহার'
                            : 'Revoke Approval'
                          : t('adminApproveBtn')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFeatureMarketplace(item)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        item.isFeatured
                          ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {item.isFeatured
                          ? isBn
                            ? 'ফিচার্ড সরান'
                            : 'Unfeature'
                          : isBn
                            ? 'ফিচার্ড করুন'
                            : 'Feature'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMarketplaceItem(item)}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Ads & Payment Verification */}
      {tab === 'ads' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'বিজ্ঞাপন ও পেমেন্ট যাচাই' : 'Ads & Payment Verification'}
            </h3>
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {(
                [
                  { id: 'pending', label: t('statusPending') },
                  { id: 'approved', label: t('statusApproved') },
                  { id: 'paused', label: t('statusPaused') },
                  { id: 'rejected', label: t('statusRejected') },
                  { id: 'all', label: t('allLabel') },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAdFilter(f.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                    adFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAds.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              {isBn ? 'এই বিভাগে কোনো বিজ্ঞাপন নেই।' : 'No ads in this filter.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAds.map((ad) => {
                const impressions = Number(ad.impressions || 0);
                const clicks = Number(ad.clicks || 0);
                const ratePerView = Number(
                  ad.lastRatePerView ??
                    adRevenueConfig?.advertiserRatePerView ??
                    DEFAULT_AD_REVENUE_CONFIG.advertiserRatePerView,
                );
                const budgetUsed = Number(ad.budgetUsed || 0);
                const remainingBudget = Math.max(0, Number((ad.budget - budgetUsed).toFixed(2)));
                const progressPct = ad.budget > 0 ? Math.min(100, Math.round((budgetUsed / ad.budget) * 100)) : 0;

                return (
                <div key={ad.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {ad.advertiserName} · {formatTime(ad.createdAtMs)}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                        {ad.title}
                      </h4>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          ad.status === 'active' || ad.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ad.status === 'low_balance'
                              ? 'text-rose-600 dark:text-rose-400'
                              : ad.status === 'paused'
                                ? 'text-orange-600 dark:text-orange-400'
                                : ad.status === 'rejected'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {ad.status === 'active'
                          ? t('adStatusActive')
                          : ad.status === 'approved'
                            ? t('statusApproved')
                            : ad.status === 'low_balance'
                              ? t('adStatusLowBalance')
                              : ad.status === 'paused'
                                ? t('statusPaused')
                                : ad.status === 'rejected'
                                  ? t('statusRejected')
                                  : t('statusPending')}
                      </span>
                      {ad.autoPublished && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {t('adAutoPublishBadge')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Impression & Budget Analytics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 tabular-nums">
                    <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 px-3 py-2">
                      <p className="text-[11px] font-medium text-blue-700 dark:text-blue-300">{t('adImpressionsLabel')}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{formatNumber(impressions)}</p>
                    </div>
                    <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-2">
                      <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{t('adClicksLabel')}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{formatNumber(clicks)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 px-3 py-2">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">{t('adRatePerViewLabel')}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">৳{ratePerView.toFixed(2)}</p>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 px-3 py-2">
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">{t('adBudgetUsedLabel')}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">৳{budgetUsed.toFixed(2)}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-3 py-2 col-span-2 sm:col-span-1">
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">{t('adRemainingBudgetLabel')}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">৳{remainingBudget.toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        progressPct >= 100 ? 'bg-orange-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs space-y-1 tabular-nums text-slate-700 dark:text-slate-300">
                    {ad.packageName && (
                      <p>
                        {isBn ? 'প্যাকেজ:' : 'Package:'}{' '}
                        <strong className="text-blue-700 dark:text-blue-400">{ad.packageName}</strong>
                      </p>
                    )}
                    <p>
                      {isBn ? 'গেটওয়ে:' : 'Gateway:'}{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {isBn ? PAYMENT_METHOD_LABELS[ad.paymentMethod] : ad.paymentMethod.toUpperCase()}
                      </strong>{' '}
                      · {t('adBudgetLabel')}:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        ৳ {formatNumber(ad.budget)}
                      </strong>{' '}
                      · {t('adDurationLabel')}:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {formatNumber(ad.durationDays)} {t('daysLabel')}
                      </strong>
                    </p>
                    <p>
                      {ad.paymentMethod === 'ad_wallet' ? (
                        <>
                          Ref: <strong className="text-blue-700 dark:text-blue-400 font-mono">{ad.transactionId}</strong>
                          {ad.source === 'wallet_auto_publish' && (
                            <> · <strong className="text-emerald-700 dark:text-emerald-400">{t('adWalletSourceBadge')}</strong></>
                          )}
                        </>
                      ) : (
                        <>
                          {t('senderNumberLabel')}:{' '}
                          <strong className="text-slate-900 dark:text-slate-100">{ad.senderNumber}</strong> ·{' '}
                          TrxID: <strong className="text-blue-700 dark:text-blue-400">{ad.transactionId}</strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={adNotes[ad.id] ?? ad.adminNote ?? ''}
                      onChange={(e) =>
                        setAdNotes((prev) => ({ ...prev, [ad.id]: e.target.value }))
                      }
                      maxLength={LIMITS.AD_NOTE_MAX}
                      placeholder={
                        isBn
                          ? 'ঐচ্ছিক অ্যাডমিন নোট (যেমন: পেমেন্ট যাচাই সম্পন্ন / TrxID ভুল)...'
                          : 'Optional admin note (e.g., Payment verified / Invalid TrxID)...'
                      }
                      className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {ad.status !== 'approved' && ad.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAdStatus(
                              ad,
                              'approved',
                              (adNotes[ad.id] ?? ad.adminNote ?? '').trim(),
                            )
                          }
                          className="min-h-[38px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {ad.status === 'paused' || ad.status === 'low_balance'
                              ? t('adminResumeAdBtn')
                              : t('adminApproveBtn')}
                          </span>
                        </button>
                      )}
                      {(ad.status === 'approved' || ad.status === 'active') && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAdStatus(
                              ad,
                              'paused',
                              (adNotes[ad.id] ?? ad.adminNote ?? '').trim(),
                            )
                          }
                          className="min-h-[38px] px-3 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 text-xs font-semibold hover:bg-orange-200 dark:hover:bg-orange-900/60 flex items-center gap-1"
                        >
                          <Pause className="w-3.5 h-3.5" />
                          <span>{t('adminPauseAdBtn')}</span>
                        </button>
                      )}
                      {ad.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAdStatus(
                              ad,
                              'rejected',
                              (adNotes[ad.id] ?? ad.adminNote ?? '').trim(),
                            )
                          }
                          className="min-h-[38px] px-3 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-200 dark:hover:bg-amber-900/60 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t('adminRejectBtn')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteAd(ad)}
                        aria-label={t('delete')}
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Dynamic Ad Pricing & Packages */}
      {tab === 'ad-pricing' && (
        <div className="space-y-4">
          {/* Custom Budget Setting & Starter Seed Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Tag className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'অ্যাড প্রাইস ও প্যাকেজ লিস্ট' : 'Ad Pricing & Packages'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn
                      ? 'এখানে তৈরি ও সক্রিয় করা প্যাকেজগুলো ইউজারদের অ্যাডস ম্যানেজারে রিয়েল-টাইমে দেখাবে।'
                      : 'Active packages created here appear in real time inside Ads Manager.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onToggleAllowCustomBudget(!(paymentConfig.allowCustomAdBudget ?? true))
                }
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                  paymentConfig.allowCustomAdBudget ?? true
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {t('customBudgetOption')}:{' '}
                {(paymentConfig.allowCustomAdBudget ?? true)
                  ? isBn
                    ? 'চালু আছে'
                    : 'Enabled'
                  : isBn
                    ? 'বন্ধ আছে'
                    : 'Disabled'}
              </button>
            </div>

            {adPackages.length === 0 && !adPackagesLoading && (
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-blue-900 dark:text-blue-200 font-medium">
                  {isBn
                    ? 'এখনো ডাটাবেসে কোনো অ্যাড প্যাকেজ যুক্ত করা হয়নি। চাইলে ১ ক্লিকে স্টার্টার ৩টি প্যাকেজ যুক্ত করতে পারেন অথবা নিচ থেকে নতুন প্যাকেজ তৈরি করুন।'
                    : 'No ad packages in the database yet. Seed 3 starter packages in one click or create one below.'}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg('');
                    try {
                      await onSeedStarterPackages();
                      setStatusMsg(
                        isBn
                          ? 'ডিফল্ট স্টার্টার প্যাকেজগুলো যুক্ত করা হয়েছে।'
                          : 'Default starter packages added.',
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
                >
                  {isBn ? 'ডিফল্ট স্টার্টার প্যাকেজ যুক্ত করুন' : 'Add Starter Packages'}
                </button>
              </div>
            )}
          </div>

          {/* Ad Networks & View Rates (settings/adRevenueConfig) */}
          {onSaveAdRevenueConfig && (
            <form
              onSubmit={handleSaveAdRevenueConfigForm}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                  <DollarSign className="w-4 h-4" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('adRevenueConfigTitle')}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('adRevenueConfigDesc')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('advertiserRatePerViewLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={revAdvertiserRate}
                    onChange={(e) => setRevAdvertiserRate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('creatorRatePerViewLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={revCreatorRate}
                    onChange={(e) => setRevCreatorRate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('postViewRateLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="50"
                    value={revPostViewRate}
                    onChange={(e) => setRevPostViewRate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('videoViewRateLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="50"
                    value={revVideoViewRate}
                    onChange={(e) => setRevVideoViewRate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('shortViewRateLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="50"
                    value={revShortViewRate}
                    onChange={(e) => setRevShortViewRate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('impressionCooldownSecondsLabel')}
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="5"
                    max="86400"
                    value={revCooldownSec}
                    onChange={(e) => setRevCooldownSec(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <label className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 p-3.5 cursor-pointer">
                <div className="space-y-0.5 min-w-0">
                  <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                    {t('adAutoPublishToggleLabel')}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('adAutoPublishToggleDesc')}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={revAutoPublish}
                  onChange={(e) => setRevAutoPublish(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-600 shrink-0"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{t('saveAdRevenueConfigBtn')}</span>
                </button>
              </div>
            </form>
          )}

          {/* Create / Edit Package Form */}
          <form
            onSubmit={handleSaveAdPackageForm}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                <span>
                  {editingPkg
                    ? isBn
                      ? `প্যাকেজ সম্পাদনা: ${editingPkg.name}`
                      : `Edit Package: ${editingPkg.name}`
                    : isBn
                      ? 'নতুন প্রাইসিং প্যাকেজ যোগ করুন'
                      : 'Add New Pricing Package'}
                </span>
              </h4>
              {editingPkg && (
                <button
                  type="button"
                  onClick={resetPackageForm}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {isBn ? 'নতুন প্যাকেজ ফর্ম' : 'New Package Form'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'প্যাকেজের নাম *' : 'Package Name *'}
                </label>
                <input
                  type="text"
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  maxLength={LIMITS.AD_PACKAGE_NAME_MAX}
                  placeholder={
                    isBn
                      ? 'যেমন: স্টার্টার বুস্ট, পপুলার প্রোমোশন'
                      : 'e.g., Starter Boost, Popular Promo'
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'আনুমানিক রিচ / ইম্প্রেশন *' : 'Estimated Reach / Impressions *'}
                </label>
                <input
                  type="text"
                  value={pkgReach}
                  onChange={(e) => setPkgReach(e.target.value)}
                  maxLength={LIMITS.AD_PACKAGE_REACH_MAX}
                  placeholder={isBn ? 'যেমন: ৫,০০০+ রিচ' : 'e.g., 5,000+ Reach'}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'প্যাকেজ মূল্য (BDT ৳) *' : 'Package Price (BDT ৳) *'}
                </label>
                <input
                  type="number"
                  min={50}
                  max={10000000}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'মেয়াদ (দিন) *' : 'Duration (Days) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={pkgDuration}
                    onChange={(e) => setPkgDuration(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'ক্রম (Order)' : 'Sort Order'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={pkgSortOrder}
                    onChange={(e) => setPkgSortOrder(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn
                  ? 'প্যাকেজের সুবিধা ও প্লেসমেন্ট (প্রতি লাইনে একটি লিখুন)'
                  : 'Package Features & Placements (One per line)'}
              </label>
              <textarea
                value={pkgFeaturesText}
                onChange={(e) => setPkgFeaturesText(e.target.value)}
                rows={3}
                placeholder={
                  isBn
                    ? 'মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ\nপ্রায়োরিটি ডিসপ্লে'
                    : 'Sponsored card in main feed\nHighlighted badge\nPriority placement'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkgActive}
                  onChange={(e) => setPkgActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  {isBn
                    ? 'প্যাকেজটি ইউজারদের জন্য সক্রিয় রাখুন'
                    : 'Keep this package active for users'}
                </span>
              </label>

              <div className="flex items-center gap-2">
                {editingPkg && (
                  <button
                    type="button"
                    onClick={resetPackageForm}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    {t('cancel')}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy
                    ? t('saving')
                    : editingPkg
                      ? t('saveChangesBtn')
                      : isBn
                        ? 'প্যাকেজ যুক্ত করুন'
                        : 'Add Package'}
                </button>
              </div>
            </div>
          </form>

          {/* Packages List */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isBn
                ? `বর্তমান অ্যাড প্যাকেজসমূহ (${formatNumber(adPackages.length)})`
                : `Current Ad Packages (${formatNumber(adPackages.length)})`}
            </h4>

            {adPackagesLoading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                {t('loading')}
              </p>
            ) : adPackages.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                {isBn
                  ? 'ডাটাবেসে এখনো কোনো প্যাকেজ সংরক্ষিত নেই।'
                  : 'No packages saved in the database yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {adPackages.map((pkg) => (
                  <div key={pkg.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {pkg.name}
                          </h5>
                          <span
                            className={`text-[11px] font-bold ${
                              pkg.isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {pkg.isActive
                              ? isBn
                                ? '· সক্রিয়'
                                : '· Active'
                              : isBn
                                ? '· নিষ্ক্রিয় (লুকানো)'
                                : '· Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                          {t('priceLabel')}:{' '}
                          <strong className="text-blue-700 dark:text-blue-400">
                            ৳ {formatNumber(pkg.price)}
                          </strong>{' '}
                          · {t('adDurationLabel')}:{' '}
                          <strong>
                            {formatNumber(pkg.durationDays)} {t('daysLabel')}
                          </strong>{' '}
                          · {isBn ? 'রিচ' : 'Reach'}: <strong>{pkg.estimatedReach}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleAdPackageActive(pkg)}
                          className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                            pkg.isActive
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                          }`}
                        >
                          {pkg.isActive ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>{isBn ? 'লুকান' : 'Hide'}</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isBn ? 'সক্রিয় করুন' : 'Activate'}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditPackage(pkg)}
                          className="min-h-[36px] px-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{t('edit')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAdPackage(pkg)}
                          aria-label={t('delete')}
                          className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {pkg.features.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {pkg.features.map((feat, i) => (
                          <span
                            key={i}
                            className="text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-lg"
                          >
                            ✓ {feat}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: Bangladesh Payment Gateway Settings */}
      {tab === 'payment-settings' && (
        <form
          onSubmit={handleSavePayments}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <Wallet className="w-4 h-4" />
            <h3 className="text-sm font-bold">
              {isBn
                ? 'বাংলাদেশি পেমেন্ট গেটওয়ে নম্বর ও বিবরণ'
                : 'Bangladesh Payment Gateway Numbers & Details'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? 'এখানে সংরক্ষিত নম্বর ও নির্দেশনা বিজ্ঞাপনদাতারা “অ্যাডস ম্যানেজার”-এ পেমেন্ট করার সময় দেখতে পাবেন।'
              : 'Saved numbers and instructions appear to advertisers inside Ads Manager during checkout.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('payMethodBkash')} {isBn ? 'নম্বর' : 'Number'}
              </label>
              <input
                type="text"
                value={bkashNumber}
                onChange={(e) => setBkashNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="017XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'বিকাশ অ্যাকাউন্টের ধরন' : 'bKash Account Type'}
              </label>
              <input
                type="text"
                value={bkashType}
                onChange={(e) => setBkashType(e.target.value)}
                maxLength={40}
                placeholder={isBn ? 'পার্সোনাল / মার্চেন্ট / এজেন্ট' : 'Personal / Merchant / Agent'}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('payMethodNagad')} {isBn ? 'নম্বর' : 'Number'}
              </label>
              <input
                type="text"
                value={nagadNumber}
                onChange={(e) => setNagadNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="018XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'নগদ অ্যাকাউন্টের ধরন' : 'Nagad Account Type'}
              </label>
              <input
                type="text"
                value={nagadType}
                onChange={(e) => setNagadType(e.target.value)}
                maxLength={40}
                placeholder={isBn ? 'পার্সোনাল / মার্চেন্ট' : 'Personal / Merchant'}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('payMethodRocket')} {isBn ? 'নম্বর' : 'Number'}
              </label>
              <input
                type="text"
                value={rocketNumber}
                onChange={(e) => setRocketNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="017XXXXXXXX-X"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'রকেট অ্যাকাউন্টের ধরন' : 'Rocket Account Type'}
              </label>
              <input
                type="text"
                value={rocketType}
                onChange={(e) => setRocketType(e.target.value)}
                maxLength={40}
                placeholder={isBn ? 'পার্সোনাল / মার্চেন্ট' : 'Personal / Merchant'}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('payMethodUpay')} {isBn ? 'নম্বর' : 'Number'}
              </label>
              <input
                type="text"
                value={upayNumber}
                onChange={(e) => setUpayNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="019XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'উপায় অ্যাকাউন্টের ধরন' : 'Upay Account Type'}
              </label>
              <input
                type="text"
                value={upayType}
                onChange={(e) => setUpayType(e.target.value)}
                maxLength={40}
                placeholder={isBn ? 'পার্সোনাল / মার্চেন্ট' : 'Personal / Merchant'}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('payMethodCard')} {isBn ? 'বিবরণ' : 'Details'}
            </label>
            <textarea
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
              maxLength={600}
              rows={2}
              placeholder={
                isBn
                  ? 'ব্যাংকের নাম, অ্যাকাউন্ট নাম, অ্যাকাউন্ট নম্বর ও শাখা...'
                  : 'Bank name, account title, account number, and branch...'
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {isBn ? 'বিজ্ঞাপনদাতাদের জন্য সাধারণ পেমেন্ট নির্দেশনা' : 'General Payment Instructions'}
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              maxLength={600}
              rows={2}
              placeholder={
                isBn
                  ? 'যেমন: Send Money বা Payment করে সঠিক TrxID নিচে দিন। ২৪ ঘণ্টার মধ্যে অ্যাড চালু হবে।'
                  : 'e.g., Send Money or Payment and submit your exact TrxID below. Ads go live within 24 hours.'
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {busy
                ? t('saving')
                : isBn
                  ? 'পেমেন্ট সেটিংস সংরক্ষণ করুন'
                  : 'Save Payment Settings'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 8: Creator Support Tickets & Monetization / Policy Controls */}
      {tab === 'support' && (
        <div className="space-y-4">
          {/* Creator Monetization & Recommendation Policy Override */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setStatusMsg('');
              setErrorMsg('');
              try {
                await onUpdateCreatorStatus(
                  activeCreatorOption.scopeId,
                  activeCreatorOption.scopeType,
                  activeCreatorOption.ownerId,
                  {
                    monetization: {
                      ...overrideMonetization,
                      adminOverrideNote: (overrideMonetization.adminOverrideNote || '')
                        .trim()
                        .slice(0, 240),
                    },
                    policyStatus: overridePolicyStatus,
                    policyNote: overridePolicyNote.trim().slice(0, 240),
                  },
                );
                setStatusMsg(
                  isBn
                    ? `${activeCreatorOption.label}-এর মনিটাইজেশন ও নীতিমালা স্ট্যাটাস আপডেট হয়েছে।`
                    : `Updated monetization & policy status for ${activeCreatorOption.label}.`,
                );
              } catch (err: unknown) {
                setErrorMsg(
                  err instanceof Error
                    ? err.message
                    : isBn
                      ? 'ক্রিয়েটর স্ট্যাটাস সংরক্ষণ করা যায়নি।'
                      : 'Could not save creator status.',
                );
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <ShieldCheck className="w-4 h-4" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? 'ক্রিয়েটর মনিটাইজেশন ও রেকমেন্ডেশন নিয়ন্ত্রণ'
                    : 'Creator Monetization & Recommendation Controls'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'যেকোনো ক্রিয়েটর প্রোফাইল বা পেজের মনিটাইজেশন প্রোগ্রাম এবং নীতিমালা স্ট্যাটাস নির্ধারণ করুন'
                    : 'Configure monetization program eligibility and policy status for any Profile or Page'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'প্রোফাইল বা পেজ নির্বাচন করুন' : 'Select Profile or Page'}
              </label>
              <select
                value={activeCreatorOption.scopeId}
                onChange={(e) => setSelectedCreatorScope(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {creatorScopeOptions.map((opt) => (
                  <option key={opt.scopeId} value={opt.scopeId}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(
                [
                  { key: 'stars', label: isBn ? 'স্টারস (Stars)' : 'Stars' },
                  { key: 'reelsAds', label: isBn ? 'শর্টস ও রিলস অ্যাডস' : 'Shorts & Reels Ads' },
                  { key: 'inStream', label: isBn ? 'ইন-স্ট্রিম অ্যাডস' : 'In-Stream Ads' },
                  { key: 'subscriptions', label: isBn ? 'সাবস্ক্রিপশন' : 'Subscriptions' },
                  { key: 'bonuses', label: isBn ? 'বোনাস প্রোগ্রাম' : 'Bonuses' },
                ] as const
              ).map((prog) => (
                <div key={prog.key}>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {prog.label}
                  </label>
                  <select
                    value={overrideMonetization[prog.key]}
                    onChange={(e) =>
                      setOverrideMonetization((prev) => ({
                        ...prev,
                        [prog.key]: e.target.value as MonetizationProgramStatus,
                      }))
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="in_progress">{isBn ? 'অগ্রগতি চলমান' : 'In Progress'}</option>
                    <option value="eligible">{isBn ? 'আবেদনযোগ্য' : 'Eligible'}</option>
                    <option value="pending_review">{isBn ? 'পর্যালোচনাধীন' : 'Pending Review'}</option>
                    <option value="enabled">{isBn ? 'চালু আছে' : 'Enabled'}</option>
                  </select>
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'রেকমেন্ডেশন / নীতিমালা স্ট্যাটাস' : 'Recommendation / Policy Status'}
                </label>
                <select
                  value={overridePolicyStatus}
                  onChange={(e) => setOverridePolicyStatus(e.target.value as PolicyStatus)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="clean">
                    {isBn ? 'পরিচ্ছন্ন / রেকমেন্ডেবল (Clean)' : 'Clean / Recommendable'}
                  </option>
                  <option value="warning">{isBn ? 'সতর্কতা আছে (Warning)' : 'Warning'}</option>
                  <option value="restricted">{isBn ? 'সীমাবদ্ধ (Restricted)' : 'Restricted'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'মনিটাইজেশন অ্যাডমিন নোট (ঐচ্ছিক)' : 'Monetization Admin Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={overrideMonetization.adminOverrideNote}
                  onChange={(e) =>
                    setOverrideMonetization((prev) => ({
                      ...prev,
                      adminOverrideNote: e.target.value,
                    }))
                  }
                  maxLength={240}
                  placeholder={isBn ? 'যেমন: স্টারস অনুমোদিত হয়েছে' : 'e.g., Stars enabled'}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'নীতিমালা / রেকমেন্ডেশন নোট (ঐচ্ছিক)' : 'Policy / Recommendation Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={overridePolicyNote}
                  onChange={(e) => setOverridePolicyNote(e.target.value)}
                  maxLength={240}
                  placeholder={
                    isBn
                      ? 'যেমন: কোনো ভায়োলেশন নেই / সতর্কতা কারণ...'
                      : 'e.g., No violations / warning reason...'
                  }
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {busy
                  ? t('saving')
                  : isBn
                    ? 'ক্রিয়েটর স্ট্যাটাস সংরক্ষণ করুন'
                    : 'Save Creator Status'}
              </button>
            </div>
          </form>

          {/* Support Tickets Management */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Headphones className="w-4 h-4" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? `ক্রিয়েটর সাপোর্ট টিকেট (${formatNumber(supportTickets.length)})`
                    : `Creator Support Tickets (${formatNumber(supportTickets.length)})`}
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(
                  [
                    { id: 'all', label: t('allLabel') },
                    { id: 'open', label: isBn ? 'নতুন' : 'Open' },
                    { id: 'in_review', label: isBn ? 'পর্যালোচনাধীন' : 'In Review' },
                    { id: 'resolved', label: isBn ? 'সমাধানকৃত' : 'Resolved' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTicketFilter(f.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                      ticketFilter === f.id
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {supportTickets.filter((ticket) =>
              ticketFilter === 'all' ? true : ticket.status === ticketFilter,
            ).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                {isBn ? 'এই বিভাগে কোনো সাপোর্ট টিকেট নেই।' : 'No support tickets in this filter.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {supportTickets
                  .filter((ticket) =>
                    ticketFilter === 'all' ? true : ticket.status === ticketFilter,
                  )
                  .map((ticket) => {
                    const draftStatus = ticketStatusDrafts[ticket.id] || ticket.status;
                    const draftReply = ticketReplyDrafts[ticket.id] ?? ticket.adminReply;
                    return (
                      <div key={ticket.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              {ticket.userName} · {ticket.category} · {formatTime(ticket.createdAtMs)}
                            </p>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              {ticket.subject}
                            </h4>
                          </div>
                          <span
                            className={`text-xs font-bold ${
                              ticket.status === 'resolved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : ticket.status === 'in_review'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : 'text-amber-700 dark:text-amber-400'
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
                                : isBn
                                  ? 'খোলা'
                                  : 'Open'}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-xl p-3">
                          {ticket.message}
                        </p>

                        {ticket.screenshotUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewDocImage(ticket.screenshotUrl || null)}
                            className="inline-flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <img
                              src={ticket.screenshotUrl}
                              alt={isBn ? 'সাপোর্ট স্ক্রিনশট' : 'Support screenshot'}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="h-14 w-20 object-cover rounded-lg"
                            />
                            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 pr-2">
                              {isBn ? 'স্ক্রিনশট দেখুন' : 'View Screenshot'}
                            </span>
                          </button>
                        )}

                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            value={draftStatus}
                            onChange={(e) =>
                              setTicketStatusDrafts((prev) => ({
                                ...prev,
                                [ticket.id]: e.target.value as SupportTicket['status'],
                              }))
                            }
                            className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                          >
                            <option value="open">{isBn ? 'খোলা (Open)' : 'Open'}</option>
                            <option value="in_review">
                              {isBn ? 'পর্যালোচনাধীন (In Review)' : 'In Review'}
                            </option>
                            <option value="resolved">
                              {isBn ? 'সমাধানকৃত (Resolved)' : 'Resolved'}
                            </option>
                          </select>
                          <input
                            type="text"
                            value={draftReply}
                            onChange={(e) =>
                              setTicketReplyDrafts((prev) => ({
                                ...prev,
                                [ticket.id]: e.target.value,
                              }))
                            }
                            maxLength={LIMITS.TICKET_REPLY_MAX}
                            placeholder={
                              isBn
                                ? 'অ্যাডমিনের উত্তর / সমাধান লিখুন...'
                                : 'Write admin reply / resolution...'
                            }
                            className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              setStatusMsg('');
                              setErrorMsg('');
                              try {
                                await onReplySupportTicket(ticket, draftStatus, draftReply.trim());
                                setStatusMsg(
                                  isBn
                                    ? 'সাপোর্ট টিকেটের উত্তর ও স্ট্যাটাস সংরক্ষিত হয়েছে।'
                                    : 'Support ticket reply and status saved.',
                                );
                              } catch (err: unknown) {
                                setErrorMsg(
                                  err instanceof Error
                                    ? err.message
                                    : isBn
                                      ? 'উত্তর সংরক্ষণ করা যায়নি।'
                                      : 'Could not save reply.',
                                );
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 shrink-0"
                          >
                            {isBn ? 'উত্তর পাঠান' : 'Send Reply'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}
        </div>
      </div>

      {/* Cascade Delete & Ownership Transfer Modal */}
      {cascadeTarget && (() => {
        const ownedCommunitiesCount = cascadePlan
          ? cascadePlan.ownedPages.length + cascadePlan.ownedGroups.length
          : 0;
        const counts = cascadePlan
          ? getCascadeCounts(cascadePlan, cascadeIncludeMarketplace, cascadeCommunityAction)
          : null;

        const eligibleOwners = users
          .filter((candidate) => candidate.uid !== cascadeTarget.uid && !candidate.isBlocked)
          .sort((a, b) => {
            const roleWeight = (r?: string) =>
              r === 'admin' ? 0 : r === 'moderator' ? 1 : 2;
            return roleWeight(a.role) - roleWeight(b.role);
          });

        const ownerQuery = cascadeOwnerSearch.trim().toLowerCase();
        const filteredOwners = eligibleOwners.filter((candidate) => {
          if (!ownerQuery) return true;
          const roleText = candidate.role || 'user';
          return (
            candidate.displayName.toLowerCase().includes(ownerQuery) ||
            candidate.uid.toLowerCase().includes(ownerQuery) ||
            roleText.toLowerCase().includes(ownerQuery) ||
            (candidate.city || '').toLowerCase().includes(ownerQuery)
          );
        });

        const selectedOwner =
          eligibleOwners.find((c) => c.uid === cascadeSelectedOwnerId) || null;

        const needsTransferOwner =
          ownedCommunitiesCount > 0 && cascadeCommunityAction === 'transfer';

        const canSubmitCascade =
          !cascadeLoading &&
          !cascadeExecuting &&
          Boolean(cascadePlan) &&
          cascadeConfirmChecked &&
          cascadeConfirmText.trim().toUpperCase() === 'DELETE' &&
          (!needsTransferOwner || Boolean(selectedOwner));

        const handleRetryScan = async () => {
          if (!cascadeTarget) return;
          setCascadeLoading(true);
          setCascadeScanError('');
          try {
            const scanned = await scanUserCascadeData(cascadeTarget.uid);
            setCascadePlan(scanned);
          } catch (err: unknown) {
            setCascadeScanError(
              err instanceof Error ? err.message : t('adminCascadeScanError'),
            );
          } finally {
            setCascadeLoading(false);
          }
        };

        const handleRunCascade = async () => {
          if (!cascadeTarget || !cascadePlan || !canSubmitCascade) return;
          setCascadeExecuting(true);
          setCascadeExecError('');
          setCascadeProgress(null);
          try {
            const summary = await onCascadeDeleteUser(cascadeTarget, cascadePlan, {
              includeMarketplace: cascadeIncludeMarketplace,
              communityAction: cascadeCommunityAction,
              transferToUser: needsTransferOwner ? selectedOwner : null,
              onProgress: (prog) => setCascadeProgress(prog),
            });
            setStatusMsg(
              t('adminCascadeSuccessToast', {
                name: cascadeTarget.displayName,
                deleted: formatNumber(summary.deletedDocsCount),
              }) +
                (summary.transferredCommunitiesCount > 0
                  ? t('adminCascadeTransferSuccessSuffix', {
                      count: formatNumber(summary.transferredCommunitiesCount),
                    })
                  : ''),
            );
            setCascadeTarget(null);
            setCascadePlan(null);
          } catch (err: unknown) {
            setCascadeExecError(
              err instanceof Error ? err.message : t('adminCascadeErrorToast'),
            );
          } finally {
            setCascadeExecuting(false);
          }
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cascade-delete-modal-title"
          >
            <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="cascade-delete-modal-title"
                      className="text-base font-bold text-slate-900 dark:text-slate-100"
                    >
                      {t('adminCascadeModalTitle')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('adminCascadeModalSubtitle', { name: cascadeTarget.displayName })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cascadeExecuting}
                  onClick={() => {
                    if (!cascadeExecuting) setCascadeTarget(null);
                  }}
                  aria-label={t('close')}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {cascadeLoading && (
                  <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
                    <p className="text-xs font-medium">{t('adminCascadeScanning')}</p>
                  </div>
                )}

                {!cascadeLoading && cascadeScanError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      {cascadeScanError}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryScan}
                      className="min-h-[34px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
                    </button>
                  </div>
                )}

                {!cascadeLoading && cascadePlan && counts && (
                  <>
                    {/* Exact Affected Document Counts */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                          {t('adminCascadeAffectedDocs')}
                        </h3>
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatNumber(counts.totalAffectedDocs)}{' '}
                          {isBn ? 'ডকুমেন্ট' : 'docs'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                        {[
                          { label: t('adminCascadeCountUsers'), val: counts.users },
                          { label: t('adminCascadeCountPosts'), val: counts.posts },
                          { label: t('adminCascadeCountShorts'), val: counts.shorts },
                          { label: t('adminCascadeCountComments'), val: counts.comments },
                          { label: t('adminCascadeCountMarketplace'), val: counts.marketplace },
                          { label: t('adminCascadeCountPages'), val: counts.pages },
                          { label: t('adminCascadeCountGroups'), val: counts.groups },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 px-3 py-2"
                          >
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {stat.label}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              {formatNumber(stat.val)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Optional Marketplace Deletion Toggle */}
                    {counts.totalMarketplaceAvailable > 0 && (
                      <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 px-3.5 py-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cascadeIncludeMarketplace}
                          disabled={cascadeExecuting}
                          onChange={(e) => setCascadeIncludeMarketplace(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {t('adminCascadeIncludeMarketplace', {
                            count: formatNumber(counts.totalMarketplaceAvailable),
                          })}
                        </span>
                      </label>
                    )}

                    {/* Pages & Groups Ownership Choice (Only if user owns Pages or Groups) */}
                    {ownedCommunitiesCount > 0 && (
                      <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/25 p-4 space-y-3">
                        <div>
                          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {t('adminCascadeOwnershipTitle', {
                              pages: formatNumber(cascadePlan.ownedPages.length),
                              groups: formatNumber(cascadePlan.ownedGroups.length),
                            })}
                          </h3>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            {t('adminCascadeOwnershipDesc')}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {cascadePlan.ownedPages.map((pg) => (
                              <span
                                key={pg.id}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              >
                                {t('pageLabel')}: {pg.name}
                              </span>
                            ))}
                            {cascadePlan.ownedGroups.map((grp) => (
                              <span
                                key={grp.id}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              >
                                {t('groupLabel')}: {grp.name}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {/* Option 1: Transfer Ownership */}
                          <label
                            className={`block rounded-xl border p-3 cursor-pointer transition-colors ${
                              cascadeCommunityAction === 'transfer'
                                ? 'border-blue-600 bg-white dark:bg-slate-900'
                                : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <input
                                type="radio"
                                name="cascadeCommunityAction"
                                value="transfer"
                                checked={cascadeCommunityAction === 'transfer'}
                                disabled={cascadeExecuting}
                                onChange={() => setCascadeCommunityAction('transfer')}
                                className="mt-0.5 text-blue-600 focus:ring-blue-500"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                  {t('adminCascadeTransferOption')}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {t('adminCascadeTransferOptionDesc')}
                                </p>
                              </div>
                            </div>
                          </label>

                          {/* Searchable New Owner Picker */}
                          {cascadeCommunityAction === 'transfer' && (
                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2">
                              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                {t('adminCascadeSelectNewOwner')}
                              </label>
                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="search"
                                  value={cascadeOwnerSearch}
                                  disabled={cascadeExecuting}
                                  onChange={(e) => setCascadeOwnerSearch(e.target.value)}
                                  placeholder={t('adminCascadeSearchOwnerPlaceholder')}
                                  className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                                />
                              </div>

                              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-100 dark:border-slate-800">
                                {filteredOwners.length === 0 ? (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 p-2.5 text-center">
                                    {t('adminCascadeNoOwnerFound')}
                                  </p>
                                ) : (
                                  filteredOwners.map((candidate) => {
                                    const isChosen = selectedOwner?.uid === candidate.uid;
                                    const roleText =
                                      candidate.role === 'admin'
                                        ? t('adminBadge')
                                        : candidate.role === 'moderator'
                                          ? t('moderatorBadge')
                                          : t('userBadge');
                                    return (
                                      <button
                                        key={candidate.uid}
                                        type="button"
                                        disabled={cascadeExecuting}
                                        onClick={() => setCascadeSelectedOwnerId(candidate.uid)}
                                        className={`w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                                          isChosen
                                            ? 'bg-blue-50 dark:bg-blue-950/60'
                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <UserAvatar
                                            name={candidate.displayName}
                                            photoUrl={candidate.photoUrl}
                                            size="sm"
                                          />
                                          <div className="min-w-0">
                                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1 truncate">
                                              <span className="truncate">
                                                {candidate.displayName}
                                              </span>
                                              {candidate.isVerified && <VerifiedBadge size="xs" />}
                                            </p>
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                              {roleText}
                                              {candidate.city ? ` · ${candidate.city}` : ''} ·{' '}
                                              {candidate.uid.slice(0, 8)}
                                            </p>
                                          </div>
                                        </div>
                                        {isChosen && (
                                          <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                        )}
                                      </button>
                                    );
                                  })
                                )}
                              </div>

                              {!selectedOwner && (
                                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                  {t('adminCascadeSelectOwnerRequired')}
                                </p>
                              )}

                              {counts.preservedCommunityPostsCount > 0 && (
                                <p className="text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                                  {t('adminCascadeCommunityPostsNote', {
                                    count: formatNumber(counts.preservedCommunityPostsCount),
                                  })}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Option 2: Delete Pages & Groups */}
                          <label
                            className={`block rounded-xl border p-3 cursor-pointer transition-colors ${
                              cascadeCommunityAction === 'delete'
                                ? 'border-rose-600 bg-rose-50/40 dark:bg-rose-950/20'
                                : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <input
                                type="radio"
                                name="cascadeCommunityAction"
                                value="delete"
                                checked={cascadeCommunityAction === 'delete'}
                                disabled={cascadeExecuting}
                                onChange={() => setCascadeCommunityAction('delete')}
                                className="mt-0.5 text-rose-600 focus:ring-rose-500"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                                  {t('adminCascadeDeleteCommunitiesOption')}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {t('adminCascadeDeleteCommunitiesDesc')}
                                </p>
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Firebase Auth Admin SDK Notice */}
                    <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{t('adminAuthDeleteNotice')}</p>
                    </div>

                    {/* Safety Guard: Checkbox + DELETE Text Input */}
                    <div className="space-y-3 pt-1">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cascadeConfirmChecked}
                          disabled={cascadeExecuting}
                          onChange={(e) => setCascadeConfirmChecked(e.target.checked)}
                          className="w-4 h-4 mt-0.5 rounded text-rose-600 focus:ring-rose-500"
                        />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                          {t('adminCascadeGuardCheckbox')}
                        </span>
                      </label>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t('adminCascadeTypeDeleteLabel')}
                        </label>
                        <input
                          type="text"
                          value={cascadeConfirmText}
                          disabled={cascadeExecuting}
                          onChange={(e) => setCascadeConfirmText(e.target.value)}
                          placeholder={t('adminCascadeTypeDeletePlaceholder')}
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {cascadeExecuting && (
                      <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-800 dark:text-blue-200">
                          <span className="flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>
                              {cascadeProgress
                                ? t('adminCascadeProgressLabel', {
                                    batch: formatNumber(cascadeProgress.batchIndex),
                                    totalBatches: formatNumber(cascadeProgress.totalBatches),
                                    done: formatNumber(cascadeProgress.completedOps),
                                    total: formatNumber(cascadeProgress.totalOps),
                                  })
                                : t('adminCascadeExecuting')}
                            </span>
                          </span>
                          {cascadeProgress && cascadeProgress.totalOps > 0 && (
                            <span className="tabular-nums">
                              {formatNumber(
                                Math.round(
                                  (cascadeProgress.completedOps / cascadeProgress.totalOps) * 100,
                                ),
                              )}
                              %
                            </span>
                          )}
                        </div>
                        <progress
                          max={100}
                          value={
                            cascadeProgress && cascadeProgress.totalOps > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (cascadeProgress.completedOps / cascadeProgress.totalOps) * 100,
                                  ),
                                )
                              : 12
                          }
                          className="w-full h-2 rounded-full overflow-hidden accent-blue-600"
                        />
                      </div>
                    )}

                    {cascadeExecError && (
                      <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                        {cascadeExecError}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-900">
                <button
                  type="button"
                  disabled={cascadeExecuting}
                  onClick={() => setCascadeTarget(null)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  disabled={!canSubmitCascade}
                  onClick={handleRunCascade}
                  className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {cascadeExecuting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserX className="w-3.5 h-3.5" />
                  )}
                  <span>{t('adminCascadeConfirmBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Inspect Monetization Applicant Account Modal */}
      {inspectApp && (() => {
        const applicant = users.find((u) => u.uid === inspectApp.applicantId);
        const appPosts = posts.filter((p) =>
          inspectApp.targetType === 'page'
            ? p.communityId === inspectApp.targetId
            : p.authorId === inspectApp.applicantId,
        );
        const appShorts = shorts.filter((s) => s.authorId === inspectApp.applicantId);
        const calcTotalViews =
          appPosts.reduce((s, p) => s + Number(p.viewCount || 0), 0) +
          appShorts.reduce((s, sh) => s + Number(sh.viewCount || 0), 0);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setInspectApp(null)}
          >
            <div
              className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    name={applicant?.displayName || inspectApp.applicantName}
                    photoUrl={applicant?.photoUrl || inspectApp.applicantPhoto}
                    size="md"
                    online={isUserActive(applicant)}
                  />
                  <div className="min-w-0">
                    <p className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                      <span>{inspectApp.targetName}</span>
                      <UserBadges user={applicant} size="xs" showLabels />
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {applicant ? formatPresenceText(applicant, language, formatTime) : inspectApp.applicantName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectApp(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center tabular-nums">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'ফলোয়ার' : 'Followers'}
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {formatNumber(applicant?.followersCount ?? inspectApp.followersCount)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'পোস্ট' : 'Posts'}
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {formatNumber(appPosts.length)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'শর্টস' : 'Shorts'}
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {formatNumber(appShorts.length)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'মোট ভিউ' : 'Total Views'}
                  </p>
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {formatNumber(Math.max(calcTotalViews, inspectApp.viewsCount))}
                  </p>
                </div>
              </div>

              {applicant?.bio && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3">
                  {applicant.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setInspectApp(null)}
                  className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {t('close')}
                </button>
                {inspectApp.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await onReviewMonetizationApp(
                        inspectApp,
                        'rejected',
                        (reviewNotes[inspectApp.id] ?? '').trim(),
                      );
                      setInspectApp(null);
                    }}
                    className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    {t('adminRejectBtn')}
                  </button>
                )}
                {inspectApp.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await onReviewMonetizationApp(
                        inspectApp,
                        'approved',
                        (reviewNotes[inspectApp.id] ?? '').trim(),
                      );
                      setInspectApp(null);
                    }}
                    className="min-h-[38px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    {t('adminApproveBtn')}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Full Edit User Account Modal */}
      {editUserTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => !editSaving && setEditUserTarget(null)}
        >
          <form
            onSubmit={handleSaveEditUser}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <UserAvatar name={editUserTarget.displayName} photoUrl={editUserTarget.photoUrl} size="sm" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBn ? 'ইউজার অ্যাকাউন্ট এডিট করুন' : 'Edit User Account'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {editUserTarget.uid}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditUserTarget(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'নাম' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'শহর' : 'City'}
                </label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'বায়ো' : 'Bio'}
                </label>
                <input
                  type="text"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'ইমেইল / অ্যাডমিন নোট' : 'Email / Account Note'}
                </label>
                <input
                  type="text"
                  value={editEmailNote}
                  onChange={(e) => setEditEmailNote(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'রোল' : 'Role'}
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="user">User</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'মনিটাইজেশন স্ট্যাটাস' : 'Monetization Status'}
                </label>
                <select
                  value={editMonetizationStatus}
                  onChange={(e) =>
                    setEditMonetizationStatus(
                      e.target.value as NonNullable<UserProfile['monetizationStatus']>,
                    )
                  }
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="none">None</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved (Granted)</option>
                  <option value="rejected">Rejected / Revoked</option>
                </select>
              </div>
            </div>

            {/* Verified Badge Category & Account Badges */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isBn ? 'ভেরিফায়েড ব্যাজের ধরন' : 'Verified Badge Category'}
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={editBadgeType}
                      onChange={(e) => {
                        const next = e.target.value as VerifiedBadgeType;
                        setEditBadgeType(next);
                        if (next === 'none' && editVerificationStatus === 'approved') {
                          setEditVerificationStatus('none');
                        } else if (next !== 'none') {
                          setEditVerificationStatus('approved');
                        }
                      }}
                      className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">{isBn ? 'কোনো ব্যাজ নেই (Revoke)' : 'None (Revoke)'}</option>
                      <option value="blue">{isBn ? 'ব্লু ভেরিফায়েড' : 'Blue Verified'}</option>
                      <option value="creator">{isBn ? 'ক্রিয়েটর ব্যাজ' : 'Creator Badge'}</option>
                      <option value="short_creator">{isBn ? 'শর্ট ক্রিয়েটর ব্যাজ' : 'Short Creator Badge'}</option>
                      <option value="gaming">{isBn ? 'গেমিং ব্যাজ' : 'Gaming Badge'}</option>
                    </select>
                    {editBadgeType !== 'none' && (
                      <div
                        className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0"
                        title={getBadgeTypeLabel(editBadgeType, isBn)}
                      >
                        <VerifiedBadge size="md" variant={editBadgeType} />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isBn ? 'ভেরিফিকেশন স্ট্যাটাস' : 'Verification Status'}
                  </label>
                  <select
                    value={editVerificationStatus}
                    onChange={(e) =>
                      setEditVerificationStatus(e.target.value as VerificationStatusType)
                    }
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">None</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {isBn ? 'অতিরিক্ত ব্যাজসমূহ' : 'Additional Account Badges'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editIsModerator}
                      onChange={(e) => setEditIsModerator(e.target.checked)}
                    />
                    <span>Moderator Badge</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editIsPopular}
                      onChange={(e) => setEditIsPopular(e.target.checked)}
                    />
                    <span>Popular Person Badge</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Balance Adjustments */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn
                    ? `অ্যাড ওয়ালেট (+/-) · বর্তমান ৳${formatNumber(Number((editUserTarget.adWalletBalance || 0).toFixed(2)))}`
                    : `Ad Wallet (+/-) · Current ৳${formatNumber(Number((editUserTarget.adWalletBalance || 0).toFixed(2)))}`}
                </label>
                <input
                  type="number"
                  step="1"
                  value={editAdWalletDelta}
                  onChange={(e) => setEditAdWalletDelta(e.target.value)}
                  placeholder="e.g. 500 or -100"
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn
                    ? `ক্রিয়েটর আয় (+/-) · বর্তমান ৳${formatNumber(Number((editUserTarget.walletBalance || 0).toFixed(2)))}`
                    : `Earnings Balance (+/-) · Current ৳${formatNumber(Number((editUserTarget.walletBalance || 0).toFixed(2)))}`}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editEarningsDelta}
                  onChange={(e) => setEditEarningsDelta(e.target.value)}
                  placeholder="e.g. 100 or -50"
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {isBn ? 'পরিবর্তনের কারণ (অডিট লগে সংরক্ষিত হবে)' : 'Reason for changes (logged to Audit Log)'}
                </label>
                <input
                  type="text"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder={isBn ? 'যেমন: বোনাস ক্রেডিট / ম্যানুয়াল আপডেট' : 'e.g., Manual balance credit / account update'}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditUserTarget(null)}
                className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="min-h-[38px] px-5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {editSaving ? t('submittingLabel') : isBn ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Document / Screenshot Lightbox Modal */}
      {previewDocImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDocImage(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white dark:bg-slate-900 rounded-2xl p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewDocImage(null)}
              aria-label={t('close')}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/80 text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {previewDocFailed ? (
              <div className="h-48 flex items-center justify-center text-xs text-slate-500">
                {isBn ? 'ডকুমেন্ট ছবিটি লোড করা যায়নি।' : 'Could not load document image.'}
              </div>
            ) : (
              <img
                src={previewDocImage}
                alt={isBn ? 'প্রিভিউ' : 'Preview'}
                onError={() => setPreviewDocFailed(true)}
                className="w-full max-h-[75vh] object-contain rounded-xl"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
