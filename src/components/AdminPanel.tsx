import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Headphones,
  Megaphone,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdCampaign,
  AdPackage,
  Announcement,
  Community,
  CreatorSettings,
  LIMITS,
  MarketplaceItem,
  MonetizationProgramStatus,
  MonetizationSettings,
  PaymentConfig,
  PolicyStatus,
  Post,
  ReportItem,
  ShortVideo,
  SupportTicket,
  UserProfile,
} from '../types/social';
import { formatBanglaTime, toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';
import { PAYMENT_METHOD_LABELS } from './AdsManagerView';
import { createDefaultCreatorSettings } from './CreatorDashboardView';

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
  isSeeded: boolean;
  onBack: () => void;
  onSeedSampleData: () => Promise<void>;
  onPublishAnnouncement: (title: string, body: string) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onToggleBlockUser: (user: UserProfile) => Promise<void>;
  onDeleteUser: (user: UserProfile) => Promise<void>;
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
    status: 'approved' | 'rejected',
    adminNote: string,
  ) => Promise<void>;
  onDeleteAd: (ad: AdCampaign) => Promise<void>;
  onSavePaymentConfig: (config: Omit<PaymentConfig, 'updatedAtMs'>) => Promise<void>;
  onSaveAdPackage: (payload: AdPackageFormPayload, existing?: AdPackage) => Promise<void>;
  onToggleAdPackageActive: (pkg: AdPackage) => Promise<void>;
  onDeleteAdPackage: (pkg: AdPackage) => Promise<void>;
  onSeedStarterPackages: () => Promise<void>;
  onToggleAllowCustomBudget: (allow: boolean) => Promise<void>;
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
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'content'
  | 'marketplace'
  | 'ads'
  | 'ad-pricing'
  | 'payment-settings'
  | 'support';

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
  isSeeded,
  onBack,
  onSeedSampleData,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  onToggleBlockUser,
  onDeleteUser,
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
  supportTickets,
  creatorSettingsMap,
  onReplySupportTicket,
  onUpdateCreatorStatus,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [contentSubTab, setContentSubTab] = useState<
    'reports' | 'posts' | 'shorts' | 'pages' | 'groups'
  >('reports');
  const [adFilter, setAdFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [userSearch, setUserSearch] = useState('');
  const [adNotes, setAdNotes] = useState<Record<string, string>>({});

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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
  const [pkgReach, setPkgReach] = useState('২,০০০+ রিচ');
  const [pkgFeaturesText, setPkgFeaturesText] = useState(
    'মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ',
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

  const creatorScopeOptions = [
    ...users
      .filter((u) => !u.isSample)
      .map((u) => ({
        scopeId: u.uid,
        scopeType: 'profile' as const,
        ownerId: u.uid,
        label: `প্রোফাইল: ${u.displayName}`,
      })),
    ...pages.map((p) => ({
      scopeId: p.id,
      scopeType: 'page' as const,
      ownerId: p.creatorId,
      label: `পেজ: ${p.name} (${p.creatorName})`,
    })),
  ];

  const activeCreatorOption =
    creatorScopeOptions.find((o) => o.scopeId === selectedCreatorScope) ||
    creatorScopeOptions[0] || {
      scopeId: currentUser.uid,
      scopeType: 'profile' as const,
      ownerId: currentUser.uid,
      label: `প্রোফাইল: ${currentUser.displayName}`,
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
  const openTickets = supportTickets.filter((t) => t.status !== 'resolved');
  const pendingAds = ads.filter((a) => a.status === 'pending');
  const activeAds = ads.filter((a) => a.status === 'approved');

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
      setStatusMsg('ঘোষণাটি নিউজ ফিডের শীর্ষে প্রকাশ করা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      await onSeedSampleData();
      setStatusMsg('১০ জন নমুনা ব্যবহারকারী ও ১৫টি নমুনা পোস্ট ডাটাবেসে যুক্ত হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const resetPackageForm = () => {
    setEditingPkg(null);
    setPkgName('');
    setPkgPrice('100');
    setPkgDuration('1');
    setPkgReach('২,০০০+ রিচ');
    setPkgFeaturesText('মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ');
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
      setErrorMsg('প্যাকেজের নাম লিখুন (যেমন: স্টার্টার বুস্ট)।');
      return;
    }
    if (!Number.isFinite(price) || price < 50 || price > 10000000) {
      setErrorMsg('প্যাকেজের মূল্য ন্যূনতম ৳৫০ টাকা হতে হবে।');
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
      setErrorMsg('মেয়াদ ১ থেকে ৩৬৫ দিনের মধ্যে হতে হবে।');
      return;
    }
    if (!cleanReach) {
      setErrorMsg('আনুমানিক রিচ / ইম্প্রেশন লিখুন (যেমন: ৫,০০০+ রিচ)।');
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
          features: features.length > 0 ? features : ['মেইন ফিডে স্পন্সরড কার্ড'],
          isActive: pkgActive,
          sortOrder,
        },
        editingPkg || undefined,
      );
      setStatusMsg(
        editingPkg
          ? `"${cleanName}" প্যাকেজটি সফলভাবে আপডেট হয়েছে।`
          : `"${cleanName}" নতুন প্যাকেজ যুক্ত হয়েছে।`,
      );
      resetPackageForm();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'প্যাকেজ সংরক্ষণ করা যায়নি।');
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
        bkashType: bkashType.trim().slice(0, 40) || 'পার্সোনাল',
        nagadNumber: nagadNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        nagadType: nagadType.trim().slice(0, 40) || 'পার্সোনাল',
        rocketNumber: rocketNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        rocketType: rocketType.trim().slice(0, 40) || 'পার্সোনাল',
        upayNumber: upayNumber.trim().slice(0, LIMITS.PAYMENT_NUMBER_MAX),
        upayType: upayType.trim().slice(0, 40) || 'পার্সোনাল',
        bankDetails: bankDetails.trim().slice(0, 600),
        instructions: instructions.trim().slice(0, 600),
        allowCustomAdBudget: paymentConfig.allowCustomAdBudget ?? true,
        packagesInitialized: paymentConfig.packagesInitialized ?? false,
      });
      setStatusMsg('পেমেন্ট গেটওয়ে নম্বর ও নির্দেশনা সফলভাবে সংরক্ষণ করা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & KPIs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="ফিরে যান"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">অ্যাডমিন প্যানেল</h2>
              <p className="text-xs text-slate-500">
                ব্যবহারকারী, কনটেন্ট, মার্কেটপ্লেস, বিজ্ঞাপন ও পেমেন্ট নিয়ন্ত্রণ
              </p>
            </div>
          </div>
          {!isSeeded && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>নমুনা ডেটা যুক্ত করুন</span>
            </button>
          )}
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 tabular-nums">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">ব্যবহারকারী</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">{toBanglaDigits(users.length)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">পোস্ট ও শর্টস</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">
              {toBanglaDigits(posts.length)} / {toBanglaDigits(shorts.length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">পেজ / গ্রুপ / পণ্য</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5">
              {toBanglaDigits(pages.length)} / {toBanglaDigits(groups.length)} /{' '}
              {toBanglaDigits(marketplaceItems.length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">অপেক্ষমাণ অ্যাড / রিপোর্ট</p>
            <p className="text-lg font-bold text-amber-600 mt-0.5">
              {toBanglaDigits(pendingAds.length)} / {toBanglaDigits(openReports.length)}
            </p>
          </div>
        </div>

        {/* 7 Main Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'ড্যাশবোর্ড' },
              { id: 'users', label: 'ব্যবহারকারী' },
              { id: 'content', label: `কনটেন্ট (${toBanglaDigits(openReports.length)})` },
              { id: 'marketplace', label: `মার্কেটপ্লেস (${toBanglaDigits(marketplaceItems.length)})` },
              { id: 'ads', label: `বিজ্ঞাপন (${toBanglaDigits(pendingAds.length)})` },
              { id: 'ad-pricing', label: `অ্যাড প্রাইস লিস্ট (${toBanglaDigits(adPackages.length)})` },
              { id: 'payment-settings', label: 'পেমেন্ট সেটিংস' },
              { id: 'support', label: `সাপোর্ট ও ক্রিয়েটর (${toBanglaDigits(openTickets.length)})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setStatusMsg('');
                setErrorMsg('');
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === item.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-700 font-medium">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}
      </div>

      {/* TAB 1: Overview & Announcements */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
            <div className="rounded-xl bg-blue-50/70 p-3">
              <span className="text-slate-600 block">সক্রিয় বিজ্ঞাপন</span>
              <span className="text-base font-bold text-blue-700">
                {toBanglaDigits(activeAds.length)}টি
              </span>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-3">
              <span className="text-slate-600 block">অপেক্ষমাণ পেমেন্ট</span>
              <span className="text-base font-bold text-amber-700">
                {toBanglaDigits(pendingAds.length)}টি
              </span>
            </div>
            <div className="rounded-xl bg-rose-50/70 p-3">
              <span className="text-slate-600 block">ব্লককৃত ব্যবহারকারী</span>
              <span className="text-base font-bold text-rose-700">
                {toBanglaDigits(users.filter((u) => u.isBlocked).length)} জন
              </span>
            </div>
          </div>

          <form
            onSubmit={handlePublishAnnouncement}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-blue-700">
              <Megaphone className="w-4 h-4" />
              <h3 className="text-sm font-bold">ফিডের শীর্ষে নতুন ঘোষণা দিন</h3>
            </div>
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              maxLength={LIMITS.ANNOUNCEMENT_TITLE_MAX}
              placeholder="ঘোষণার শিরোনাম..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900"
            />
            <textarea
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              maxLength={LIMITS.ANNOUNCEMENT_BODY_MAX}
              rows={3}
              placeholder="সবার জন্য গুরুত্বপূর্ণ বার্তা লিখুন..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || !annTitle.trim() || !annBody.trim()}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                ঘোষণা প্রকাশ করুন
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">প্রকাশিত ঘোষণাসমূহ</h3>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">কোনো ঘোষণা প্রকাশ করা হয়নি।</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{ann.title}</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.body}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {formatBanglaTime(ann.createdAtMs)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      aria-label="ঘোষণা মুছুন"
                      className="min-w-[40px] min-h-[40px] rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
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

      {/* TAB 2: Users Management */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              সকল ব্যবহারকারী ({toBanglaDigits(filteredUsers.length)})
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="নাম বা শহর খুঁজুন..."
                className="w-full min-h-[38px] rounded-xl bg-slate-50 border border-slate-200 pl-9 pr-3 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredUsers.map((u) => {
              const isSelf = u.uid === currentUser.uid;
              return (
                <div
                  key={u.uid}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {u.displayName} {isSelf ? '(আপনি)' : ''}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {u.city || 'বাংলাদেশ'} · {u.isBlocked ? 'ব্লককৃত' : 'সক্রিয়'}
                      </p>
                    </div>
                  </div>
                  {!isSelf && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleBlockUser(u)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                          u.isBlocked
                            ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        }`}
                      >
                        {u.isBlocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>আনব্লক</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>ব্লক</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u)}
                        aria-label="ব্যবহারকারী মুছুন"
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Content & Reports Moderation */}
      {tab === 'content' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'reports', label: `রিপোর্ট (${toBanglaDigits(openReports.length)})` },
                { id: 'posts', label: `পোস্ট (${toBanglaDigits(posts.length)})` },
                { id: 'shorts', label: `শর্টস (${toBanglaDigits(shorts.length)})` },
                { id: 'pages', label: `পেজ (${toBanglaDigits(pages.length)})` },
                { id: 'groups', label: `গ্রুপ (${toBanglaDigits(groups.length)})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setContentSubTab(s.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  contentSubTab === s.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {contentSubTab === 'reports' && (
            <div className="divide-y divide-slate-100">
              {reports.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <ShieldAlert className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-500">কোনো রিপোর্ট পাওয়া যায়নি।</p>
                </div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        রিপোর্টকারী: {rep.reporterName} ·{' '}
                        <span className="text-slate-500 font-normal">
                          {rep.targetType === 'post'
                            ? 'পোস্ট'
                            : rep.targetType === 'comment'
                              ? 'মন্তব্য'
                              : 'ব্যবহারকারী'}
                        </span>
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          rep.status === 'open'
                            ? 'text-amber-600'
                            : rep.status === 'resolved'
                              ? 'text-blue-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {rep.status === 'open'
                          ? 'অপেক্ষমাণ'
                          : rep.status === 'resolved'
                            ? 'সমাধানকৃত'
                            : 'বাতিল'}
                      </span>
                    </div>
                    <p className="text-xs text-rose-700 font-medium">কারণ: {rep.reason}</p>
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5">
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
                            {rep.targetType === 'user' ? 'ব্যবহারকারী ব্লক' : 'বিষয়বস্তু মুছুন'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep, 'dismiss')}
                          className="min-h-[38px] px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>বাতিল বলে চিহ্নিত</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'posts' && (
            <div className="divide-y divide-slate-100">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900">
                      {post.authorName}{' '}
                      <span className="text-slate-400 font-normal">
                        · {formatBanglaTime(post.createdAtMs)}
                      </span>
                    </p>
                    <p className="text-sm text-slate-700 mt-1 line-clamp-2">
                      {post.text || '(ছবি বা লিঙ্ক পোস্ট)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePost(post)}
                    className="min-h-[38px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>মুছুন</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {contentSubTab === 'shorts' && (
            <div className="divide-y divide-slate-100">
              {shorts.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">কোনো শর্টস নেই।</p>
              ) : (
                shorts.map((s) => (
                  <div
                    key={s.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {s.authorName} · {formatBanglaTime(s.createdAtMs)}
                      </p>
                      <p className="text-sm text-slate-700 truncate mt-0.5">
                        {s.title || s.videoUrl}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteShort(s)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'pages' && (
            <div className="divide-y divide-slate-100">
              {pages.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">কোনো পেজ নেই।</p>
              ) : (
                pages.map((p) => (
                  <div
                    key={p.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.category} · নির্মাতা: {p.creatorName} ·{' '}
                        {toBanglaDigits(p.memberCount)} জন ফলোয়ার
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePage(p)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {contentSubTab === 'groups' && (
            <div className="divide-y divide-slate-100">
              {groups.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">কোনো গ্রুপ নেই।</p>
              ) : (
                groups.map((g) => (
                  <div
                    key={g.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{g.name}</p>
                      <p className="text-xs text-slate-500">
                        {g.category} · নির্মাতা: {g.creatorName} ·{' '}
                        {toBanglaDigits(g.memberCount)} জন সদস্য
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGroup(g)}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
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
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            মার্কেটপ্লেস পণ্যসমূহ ({toBanglaDigits(marketplaceItems.length)})
          </h3>
          {marketplaceItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">কোনো পণ্য এখনো যুক্ত হয়নি।</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {marketplaceItems.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        ৳ {toBanglaDigits(item.price)} · {item.category} · {item.location} ·
                        বিক্রেতা: {item.sellerName}
                      </p>
                      <p className="text-[11px] font-semibold mt-0.5">
                        <span className={item.isApproved ? 'text-emerald-700' : 'text-amber-700'}>
                          {item.isApproved ? 'অনুমোদিত' : 'অননুমোদিত'}
                        </span>
                        {item.isFeatured && (
                          <span className="text-blue-700 ml-2">· ফিচার্ড</span>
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
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{item.isApproved ? 'অনুমোদন প্রত্যাহার' : 'অনুমোদন করুন'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFeatureMarketplace(item)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                        item.isFeatured
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{item.isFeatured ? 'ফিচার্ড সরান' : 'ফিচার্ড করুন'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMarketplaceItem(item)}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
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
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">বিজ্ঞাপন ও পেমেন্ট যাচাই</h3>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'pending', label: 'অপেক্ষমাণ' },
                  { id: 'approved', label: 'অনুমোদিত' },
                  { id: 'rejected', label: 'বাতিল' },
                  { id: 'all', label: 'সব' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAdFilter(f.id)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                    adFilter === f.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAds.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              এই বিভাগে কোনো বিজ্ঞাপন নেই।
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredAds.map((ad) => (
                <div key={ad.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">
                        {ad.advertiserName} · {formatBanglaTime(ad.createdAtMs)}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{ad.title}</h4>
                    </div>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        ad.status === 'approved'
                          ? 'text-emerald-700'
                          : ad.status === 'rejected'
                            ? 'text-rose-600'
                            : 'text-amber-700'
                      }`}
                    >
                      {ad.status === 'approved'
                        ? 'অনুমোদিত'
                        : ad.status === 'rejected'
                          ? 'বাতিল'
                          : 'অপেক্ষমাণ'}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1 tabular-nums">
                    {ad.packageName && (
                      <p>
                        প্যাকেজ: <strong className="text-blue-700">{ad.packageName}</strong>
                      </p>
                    )}
                    <p>
                      গেটওয়ে:{' '}
                      <strong className="text-slate-900">
                        {PAYMENT_METHOD_LABELS[ad.paymentMethod]}
                      </strong>{' '}
                      · বাজেট: <strong className="text-slate-900">৳ {toBanglaDigits(ad.budget)}</strong>{' '}
                      · মেয়াদ: <strong className="text-slate-900">{toBanglaDigits(ad.durationDays)} দিন</strong>
                    </p>
                    <p>
                      প্রেরকের নম্বর: <strong className="text-slate-900">{ad.senderNumber}</strong> ·{' '}
                      TrxID: <strong className="text-blue-700">{ad.transactionId}</strong>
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
                      placeholder="ঐচ্ছিক অ্যাডমিন নোট (যেমন: পেমেন্ট যাচাই সম্পন্ন / TrxID ভুল)..."
                      className="flex-1 min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ad.status !== 'approved' && (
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
                          <span>অনুমোদন</span>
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
                          className="min-h-[38px] px-3 rounded-xl bg-amber-100 text-amber-800 text-xs font-semibold hover:bg-amber-200 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>বাতিল</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteAd(ad)}
                        aria-label="বিজ্ঞাপন মুছুন"
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Dynamic Ad Pricing & Packages */}
      {tab === 'ad-pricing' && (
        <div className="space-y-4">
          {/* Custom Budget Setting & Starter Seed Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-blue-700">
                <Tag className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    অ্যাড প্রাইস ও প্যাকেজ লিস্ট
                  </h3>
                  <p className="text-xs text-slate-500">
                    এখানে তৈরি ও সক্রিয় করা প্যাকেজগুলো ইউজারদের অ্যাডস ম্যানেজারে রিয়েল-টাইমে দেখাবে।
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
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                কাস্টম বাজেট:{' '}
                {(paymentConfig.allowCustomAdBudget ?? true) ? 'চালু আছে' : 'বন্ধ আছে'}
              </button>
            </div>

            {adPackages.length === 0 && !adPackagesLoading && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-blue-900 font-medium">
                  এখনো ডাটাবেসে কোনো অ্যাড প্যাকেজ যুক্ত করা হয়নি। চাইলে ১ ক্লিকে স্টার্টার ৩টি প্যাকেজ যুক্ত করতে পারেন অথবা নিচ থেকে নতুন প্যাকেজ তৈরি করুন।
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg('');
                    try {
                      await onSeedStarterPackages();
                      setStatusMsg('ডিফল্ট স্টার্টার প্যাকেজগুলো যুক্ত করা হয়েছে।');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
                >
                  ডিফল্ট স্টার্টার প্যাকেজ যুক্ত করুন
                </button>
              </div>
            )}
          </div>

          {/* Create / Edit Package Form */}
          <form
            onSubmit={handleSaveAdPackageForm}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                <span>
                  {editingPkg
                    ? `প্যাকেজ সম্পাদনা: ${editingPkg.name}`
                    : 'নতুন প্রাইসিং প্যাকেজ যোগ করুন'}
                </span>
              </h4>
              {editingPkg && (
                <button
                  type="button"
                  onClick={resetPackageForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  নতুন প্যাকেজ ফর্ম
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  প্যাকেজের নাম *
                </label>
                <input
                  type="text"
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  maxLength={LIMITS.AD_PACKAGE_NAME_MAX}
                  placeholder="যেমন: স্টার্টার বুস্ট, পপুলার প্রোমোশন"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  আনুমানিক রিচ / ইম্প্রেশন *
                </label>
                <input
                  type="text"
                  value={pkgReach}
                  onChange={(e) => setPkgReach(e.target.value)}
                  maxLength={LIMITS.AD_PACKAGE_REACH_MAX}
                  placeholder="যেমন: ৫,০০০+ রিচ"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  প্যাকেজ মূল্য (BDT ৳) *
                </label>
                <input
                  type="number"
                  min={50}
                  max={10000000}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    মেয়াদ (দিন) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={pkgDuration}
                    onChange={(e) => setPkgDuration(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ক্রম (Order)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={pkgSortOrder}
                    onChange={(e) => setPkgSortOrder(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                প্যাকেজের সুবিধা ও প্লেসমেন্ট (প্রতি লাইনে একটি লিখুন)
              </label>
              <textarea
                value={pkgFeaturesText}
                onChange={(e) => setPkgFeaturesText(e.target.value)}
                rows={3}
                placeholder={'মেইন ফিডে স্পন্সরড কার্ড\nহাইলাইটেড ব্যাজ\nপ্রায়োরিটি ডিসপ্লে'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkgActive}
                  onChange={(e) => setPkgActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>প্যাকেজটি ইউজারদের জন্য সক্রিয় রাখুন</span>
              </label>

              <div className="flex items-center gap-2">
                {editingPkg && (
                  <button
                    type="button"
                    onClick={resetPackageForm}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                  >
                    বাতিল
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy
                    ? 'সংরক্ষণ হচ্ছে...'
                    : editingPkg
                      ? 'পরিবর্তন সংরক্ষণ করুন'
                      : 'প্যাকেজ যুক্ত করুন'}
                </button>
              </div>
            </div>
          </form>

          {/* Packages List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              বর্তমান অ্যাড প্যাকেজসমূহ ({toBanglaDigits(adPackages.length)})
            </h4>

            {adPackagesLoading ? (
              <p className="text-sm text-slate-500 py-6 text-center">প্যাকেজ লোড হচ্ছে...</p>
            ) : adPackages.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                ডাটাবেসে এখনো কোনো প্যাকেজ সংরক্ষিত নেই।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {adPackages.map((pkg) => (
                  <div key={pkg.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-sm font-bold text-slate-900">{pkg.name}</h5>
                          <span
                            className={`text-[11px] font-bold ${
                              pkg.isActive ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {pkg.isActive ? '· সক্রিয়' : '· নিষ্ক্রিয় (লুকানো)'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          মূল্য: <strong className="text-blue-700">৳ {toBanglaDigits(pkg.price)}</strong>{' '}
                          · মেয়াদ: <strong>{toBanglaDigits(pkg.durationDays)} দিন</strong> · রিচ:{' '}
                          <strong>{pkg.estimatedReach}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleAdPackageActive(pkg)}
                          className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 ${
                            pkg.isActive
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {pkg.isActive ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>লুকান</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>সক্রিয় করুন</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditPackage(pkg)}
                          className="min-h-[36px] px-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>এডিট</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAdPackage(pkg)}
                          aria-label="প্যাকেজ মুছুন"
                          className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 flex items-center justify-center"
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
                            className="text-[11px] bg-slate-50 border border-slate-200/80 text-slate-700 px-2.5 py-0.5 rounded-lg"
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
          className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-blue-700">
            <Wallet className="w-4 h-4" />
            <h3 className="text-sm font-bold">বাংলাদেশি পেমেন্ট গেটওয়ে নম্বর ও বিবরণ</h3>
          </div>
          <p className="text-xs text-slate-500">
            এখানে সংরক্ষিত নম্বর ও নির্দেশনা বিজ্ঞাপনদাতারা &ldquo;অ্যাডস ম্যানেজার&rdquo;-এ পেমেন্ট করার সময় দেখতে পাবেন।
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বিকাশ (bKash) নম্বর
              </label>
              <input
                type="text"
                value={bkashNumber}
                onChange={(e) => setBkashNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="যেমন: 017XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বিকাশ অ্যাকাউন্টের ধরন
              </label>
              <input
                type="text"
                value={bkashType}
                onChange={(e) => setBkashType(e.target.value)}
                maxLength={40}
                placeholder="পার্সোনাল / মার্চেন্ট / এজেন্ট"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                নগদ (Nagad) নম্বর
              </label>
              <input
                type="text"
                value={nagadNumber}
                onChange={(e) => setNagadNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="যেমন: 018XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                নগদ অ্যাকাউন্টের ধরন
              </label>
              <input
                type="text"
                value={nagadType}
                onChange={(e) => setNagadType(e.target.value)}
                maxLength={40}
                placeholder="পার্সোনাল / মার্চেন্ট"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                রকেট (Rocket) নম্বর
              </label>
              <input
                type="text"
                value={rocketNumber}
                onChange={(e) => setRocketNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="যেমন: 017XXXXXXXX-X"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                রকেট অ্যাকাউন্টের ধরন
              </label>
              <input
                type="text"
                value={rocketType}
                onChange={(e) => setRocketType(e.target.value)}
                maxLength={40}
                placeholder="পার্সোনাল / মার্চেন্ট"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                উপায় (Upay) নম্বর
              </label>
              <input
                type="text"
                value={upayNumber}
                onChange={(e) => setUpayNumber(e.target.value)}
                maxLength={LIMITS.PAYMENT_NUMBER_MAX}
                placeholder="যেমন: 019XXXXXXXX"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                উপায় অ্যাকাউন্টের ধরন
              </label>
              <input
                type="text"
                value={upayType}
                onChange={(e) => setUpayType(e.target.value)}
                maxLength={40}
                placeholder="পার্সোনাল / মার্চেন্ট"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ব্যাংক অ্যাকাউন্ট / কার্ড / SSLCommerz বিবরণ
            </label>
            <textarea
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
              maxLength={600}
              rows={2}
              placeholder="ব্যাংকের নাম, অ্যাকাউন্ট নাম, অ্যাকাউন্ট নম্বর ও শাখা..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              বিজ্ঞাপনদাতাদের জন্য সাধারণ পেমেন্ট নির্দেশনা
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              maxLength={600}
              rows={2}
              placeholder="যেমন: Send Money বা Payment করে সঠিক TrxID নিচে দিন। ২৪ ঘণ্টার মধ্যে অ্যাড চালু হবে।"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {busy ? 'সংরক্ষণ হচ্ছে...' : 'পেমেন্ট সেটিংস সংরক্ষণ করুন'}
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
                  `${activeCreatorOption.label}-এর মনিটাইজেশন ও নীতিমালা স্ট্যাটাস আপডেট হয়েছে।`,
                );
              } catch (err: unknown) {
                setErrorMsg(
                  err instanceof Error ? err.message : 'ক্রিয়েটর স্ট্যাটাস সংরক্ষণ করা যায়নি।',
                );
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-blue-700">
              <ShieldCheck className="w-4 h-4" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  ক্রিয়েটর মনিটাইজেশন ও রেকমেন্ডেশন নিয়ন্ত্রণ
                </h3>
                <p className="text-xs text-slate-500">
                  যেকোনো ক্রিয়েটর প্রোফাইল বা পেজের মনিটাইজেশন প্রোগ্রাম এবং নীতিমালা স্ট্যাটাস নির্ধারণ করুন
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                প্রোফাইল বা পেজ নির্বাচন করুন
              </label>
              <select
                value={activeCreatorOption.scopeId}
                onChange={(e) => setSelectedCreatorScope(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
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
                  { key: 'stars', label: 'স্টারস (Stars)' },
                  { key: 'reelsAds', label: 'শর্টস ও রিলস অ্যাডস' },
                  { key: 'inStream', label: 'ইন-স্ট্রিম অ্যাডস' },
                  { key: 'subscriptions', label: 'সাবস্ক্রিপশন' },
                  { key: 'bonuses', label: 'বোনাস প্রোগ্রাম' },
                ] as const
              ).map((prog) => (
                <div key={prog.key}>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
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
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900"
                  >
                    <option value="in_progress">অগ্রগতি চলমান (In Progress)</option>
                    <option value="eligible">আবেদনযোগ্য (Eligible)</option>
                    <option value="pending_review">পর্যালোচনাধীন (Pending Review)</option>
                    <option value="enabled">চালু আছে (Enabled)</option>
                  </select>
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  রেকমেন্ডেশন / নীতিমালা স্ট্যাটাস
                </label>
                <select
                  value={overridePolicyStatus}
                  onChange={(e) => setOverridePolicyStatus(e.target.value as PolicyStatus)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900"
                >
                  <option value="clean">পরিচ্ছন্ন / রেকমেন্ডেবল (Clean)</option>
                  <option value="warning">সতর্কতা আছে (Warning)</option>
                  <option value="restricted">সীমাবদ্ধ (Restricted)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  মনিটাইজেশন অ্যাডমিন নোট (ঐচ্ছিক)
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
                  placeholder="যেমন: স্টারস অনুমোদিত হয়েছে"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  নীতিমালা / রেকমেন্ডেশন নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={overridePolicyNote}
                  onChange={(e) => setOverridePolicyNote(e.target.value)}
                  maxLength={240}
                  placeholder="যেমন: কোনো ভায়োলেশন নেই / সতর্কতা কারণ..."
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {busy ? 'সংরক্ষণ হচ্ছে...' : 'ক্রিয়েটর স্ট্যাটাস সংরক্ষণ করুন'}
              </button>
            </div>
          </form>

          {/* Support Tickets Management */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-700">
                <Headphones className="w-4 h-4" />
                <h3 className="text-sm font-bold text-slate-900">
                  ক্রিয়েটর সাপোর্ট টিকেট ({toBanglaDigits(supportTickets.length)})
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: 'all', label: 'সব' },
                    { id: 'open', label: 'নতুন' },
                    { id: 'in_review', label: 'পর্যালোচনাধীন' },
                    { id: 'resolved', label: 'সমাধানকৃত' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTicketFilter(f.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                      ticketFilter === f.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {supportTickets.filter((t) =>
              ticketFilter === 'all' ? true : t.status === ticketFilter,
            ).length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                এই বিভাগে কোনো সাপোর্ট টিকেট নেই।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {supportTickets
                  .filter((t) => (ticketFilter === 'all' ? true : t.status === ticketFilter))
                  .map((ticket) => {
                    const draftStatus = ticketStatusDrafts[ticket.id] || ticket.status;
                    const draftReply = ticketReplyDrafts[ticket.id] ?? ticket.adminReply;
                    return (
                      <div key={ticket.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              {ticket.userName} · {ticket.category} ·{' '}
                              {formatBanglaTime(ticket.createdAtMs)}
                            </p>
                            <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                              {ticket.subject}
                            </h4>
                          </div>
                          <span
                            className={`text-xs font-bold ${
                              ticket.status === 'resolved'
                                ? 'text-emerald-700'
                                : ticket.status === 'in_review'
                                  ? 'text-blue-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {ticket.status === 'resolved'
                              ? 'সমাধানকৃত'
                              : ticket.status === 'in_review'
                                ? 'পর্যালোচনাধীন'
                                : 'খোলা'}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 rounded-xl p-3">
                          {ticket.message}
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            value={draftStatus}
                            onChange={(e) =>
                              setTicketStatusDrafts((prev) => ({
                                ...prev,
                                [ticket.id]: e.target.value as SupportTicket['status'],
                              }))
                            }
                            className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900"
                          >
                            <option value="open">খোলা (Open)</option>
                            <option value="in_review">পর্যালোচনাধীন (In Review)</option>
                            <option value="resolved">সমাধানকৃত (Resolved)</option>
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
                            placeholder="অ্যাডমিনের উত্তর / সমাধান লিখুন..."
                            className="flex-1 min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900"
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
                                setStatusMsg('সাপোর্ট টিকেটের উত্তর ও স্ট্যাটাস সংরক্ষিত হয়েছে।');
                              } catch (err: unknown) {
                                setErrorMsg(
                                  err instanceof Error
                                    ? err.message
                                    : 'উত্তর সংরক্ষণ করা যায়নি।',
                                );
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 shrink-0"
                          >
                            উত্তর পাঠান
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
  );
}
