import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  ExternalLink,
  Lock,
  Megaphone,
  MousePointerClick,
  Plus,
  SlidersHorizontal,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  AdCampaign,
  AdPackage,
  Community,
  LIMITS,
  MarketplaceItem,
  PaymentConfig,
  PaymentMethod,
  Post,
  STARTER_AD_PACKAGES,
  UserProfile,
} from '../types/social';
import {
  compressImageToDataUrl,
  formatBanglaTime,
  toBanglaDigits,
  toSafeHttpUrl,
} from '../lib/bangla';
import { UserAvatar } from './Avatar';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bkash: 'বিকাশ (bKash)',
  nagad: 'নগদ (Nagad)',
  rocket: 'রকেট (Rocket)',
  upay: 'উপায় (Upay)',
  card_bank: 'কার্ড / ব্যাংক / SSLCommerz',
};

const TARGET_TYPE_LABELS: Record<AdCampaign['targetType'], string> = {
  post: 'পোস্ট প্রচার',
  page: 'পেজ প্রচার',
  group: 'গ্রুপ প্রচার',
  product: 'মার্কেটপ্লেস পণ্য',
  custom: 'কাস্টম ওয়েব লিঙ্ক',
};

const CTA_PRESETS = ['বিস্তারিত দেখুন', 'এখনই কিনুন', 'ফলো করুন', 'যোগ দিন', 'যোগাযোগ করুন'];

export interface AdCampaignFormPayload {
  title: string;
  targetType: AdCampaign['targetType'];
  targetId: string;
  targetUrl: string;
  ctaLabel: string;
  description: string;
  mediaUrl: string;
  mediaType: AdCampaign['mediaType'];
  packageId: string;
  packageName: string;
  budget: number;
  durationDays: number;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
}

export function SponsoredAdCard({
  ad,
  onAdClick,
  onOpenProfile,
}: {
  ad: AdCampaign;
  onAdClick: (ad: AdCampaign) => void;
  onOpenProfile: (uid: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeMedia = ad.mediaUrl
    ? ad.mediaUrl.startsWith('data:')
      ? ad.mediaUrl
      : toSafeHttpUrl(ad.mediaUrl)
    : '';

  return (
    <article className="bg-white rounded-2xl border border-blue-200/80 p-4 sm:p-5 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenProfile(ad.advertiserId)}
            className="shrink-0 rounded-full"
          >
            <UserAvatar name={ad.advertiserName} photoUrl={ad.advertiserPhoto} size="md" />
          </button>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenProfile(ad.advertiserId)}
              className="text-sm font-semibold text-slate-900 hover:text-blue-700 truncate block text-left"
            >
              {ad.advertiserName}
            </button>
            <div className="flex items-center gap-1.5 text-xs text-blue-700 font-semibold">
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span>স্পন্সরড</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500 font-normal">
                {TARGET_TYPE_LABELS[ad.targetType]}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-slate-900 leading-snug">{ad.title}</h3>
        {ad.description && (
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {ad.description}
          </p>
        )}
      </div>

      {safeMedia && ad.mediaType === 'image' && !imgFailed && (
        <div className="rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70">
          <img
            src={safeMedia}
            alt={ad.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full max-h-[380px] object-cover"
          />
        </div>
      )}

      {safeMedia && ad.mediaType === 'video' && (
        <div className="rounded-xl overflow-hidden bg-black border border-slate-200">
          <video
            src={safeMedia}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[380px]"
          />
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 truncate">
          {ad.targetType === 'custom' && ad.targetUrl
            ? ad.targetUrl.replace(/^https?:\/\//i, '').slice(0, 40)
            : 'বন্ধুমেলা বিজ্ঞাপন'}
        </span>
        <button
          type="button"
          onClick={() => onAdClick(ad)}
          className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <span>{ad.ctaLabel || 'বিস্তারিত দেখুন'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}

interface AdsManagerViewProps {
  currentUser: UserProfile;
  myAds: AdCampaign[];
  myPosts: Post[];
  myPages: Community[];
  myGroups: Community[];
  myProducts: MarketplaceItem[];
  adPackages: AdPackage[];
  adPackagesLoading: boolean;
  paymentConfig: PaymentConfig;
  loading: boolean;
  onCreateAd: (payload: AdCampaignFormPayload) => Promise<void>;
  onDeleteAd: (ad: AdCampaign) => Promise<void>;
}

export function AdsManagerView({
  currentUser,
  myAds,
  myPosts,
  myPages,
  myGroups,
  myProducts,
  adPackages,
  adPackagesLoading,
  paymentConfig,
  loading,
  onCreateAd,
  onDeleteAd,
}: AdsManagerViewProps) {
  const [tab, setTab] = useState<'create' | 'list'>('create');
  const [targetType, setTargetType] = useState<AdCampaign['targetType']>('post');
  const [targetId, setTargetId] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ctaLabel, setCtaLabel] = useState(CTA_PRESETS[0]);
  const [mediaDataUrl, setMediaDataUrl] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');

  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [budgetStr, setBudgetStr] = useState('250');
  const [durationStr, setDurationStr] = useState('3');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const [copiedKey, setCopiedKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const mediaFileRef = useRef<HTMLInputElement>(null);

  const allowCustomBudget = paymentConfig.allowCustomAdBudget ?? true;

  const activePackages = useMemo<AdPackage[]>(() => {
    const dbActive = adPackages.filter((p) => p.isActive);
    if (dbActive.length > 0) return dbActive;
    if (!paymentConfig.packagesInitialized && adPackages.length === 0) {
      return STARTER_AD_PACKAGES.map((p) => ({ ...p, createdAtMs: 0, updatedAtMs: 0 }));
    }
    return [];
  }, [adPackages, paymentConfig.packagesInitialized]);

  const selectedPackage = useMemo(
    () => activePackages.find((p) => p.id === selectedPackageId) || null,
    [activePackages, selectedPackageId],
  );

  // Sync selection & locked budget/duration automatically when packages update in real time
  useEffect(() => {
    if (selectedPackageId === 'custom' && allowCustomBudget) return;
    const match = activePackages.find((p) => p.id === selectedPackageId);
    if (match) {
      setBudgetStr(String(match.price));
      setDurationStr(String(match.durationDays));
      return;
    }
    if (activePackages.length > 0) {
      const first = activePackages[0];
      setSelectedPackageId(first.id);
      setBudgetStr(String(first.price));
      setDurationStr(String(first.durationDays));
    } else if (allowCustomBudget) {
      setSelectedPackageId('custom');
    } else {
      setSelectedPackageId('');
    }
  }, [activePackages, selectedPackageId, allowCustomBudget]);

  const handleSelectPackage = (pkg: AdPackage) => {
    setSelectedPackageId(pkg.id);
    setBudgetStr(String(pkg.price));
    setDurationStr(String(pkg.durationDays));
    setFormError('');
  };

  const handleSelectCustom = () => {
    if (!allowCustomBudget) return;
    setSelectedPackageId('custom');
    setFormError('');
  };

  const selectableTargets = useMemo(() => {
    if (targetType === 'post') {
      return myPosts.map((p) => ({
        id: p.id,
        label: p.text ? p.text.slice(0, 60) : 'ছবি/লিঙ্ক পোস্ট',
      }));
    }
    if (targetType === 'page') {
      return myPages.map((p) => ({ id: p.id, label: p.name }));
    }
    if (targetType === 'group') {
      return myGroups.map((g) => ({ id: g.id, label: g.name }));
    }
    if (targetType === 'product') {
      return myProducts.map((pr) => ({
        id: pr.id,
        label: `${pr.title} (৳ ${toBanglaDigits(pr.price)})`,
      }));
    }
    return [];
  }, [targetType, myPosts, myPages, myGroups, myProducts]);

  const selectedGatewayInfo = useMemo(() => {
    switch (paymentMethod) {
      case 'bkash':
        return {
          title: 'বিকাশ (bKash)',
          number: paymentConfig.bkashNumber,
          accountType: paymentConfig.bkashType || 'পার্সোনাল / মার্চেন্ট',
        };
      case 'nagad':
        return {
          title: 'নগদ (Nagad)',
          number: paymentConfig.nagadNumber,
          accountType: paymentConfig.nagadType || 'পার্সোনাল / মার্চেন্ট',
        };
      case 'rocket':
        return {
          title: 'রকেট (Rocket)',
          number: paymentConfig.rocketNumber,
          accountType: paymentConfig.rocketType || 'পার্সোনাল / মার্চেন্ট',
        };
      case 'upay':
        return {
          title: 'উপায় (Upay)',
          number: paymentConfig.upayNumber,
          accountType: paymentConfig.upayType || 'পার্সোনাল / মার্চেন্ট',
        };
      case 'card_bank':
        return {
          title: 'কার্ড / ব্যাংক / SSLCommerz',
          number: paymentConfig.bankDetails,
          accountType: 'ব্যাংক ট্রান্সফার / কার্ড পেমেন্ট',
        };
    }
  }, [paymentMethod, paymentConfig]);

  const handleCopyNumber = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // ignore
    }
  };

  const handleMediaPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(file, 840, 0.65);
      setMediaDataUrl(compressed);
      setMediaUrlInput('');
      setMediaKind('image');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'ছবি প্রসেস করা যায়নি।');
    } finally {
      if (mediaFileRef.current) mediaFileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    const cleanTitle = title.trim().slice(0, LIMITS.AD_TITLE_MAX);
    const cleanDesc = description.trim().slice(0, LIMITS.AD_DESC_MAX);
    const cleanCta = (ctaLabel.trim() || CTA_PRESETS[0]).slice(0, LIMITS.AD_CTA_MAX);
    const isCustom = selectedPackageId === 'custom';
    if (!selectedPackage && !isCustom) {
      setFormError('অনুগ্রহ করে একটি বিজ্ঞাপন প্যাকেজ নির্বাচন করুন।');
      return;
    }

    const budget = selectedPackage
      ? selectedPackage.price
      : Math.round(Number(budgetStr.replace(/[^\d.]/g, '')));
    const durationDays = selectedPackage
      ? selectedPackage.durationDays
      : Math.round(Number(durationStr.replace(/[^\d]/g, '')));
    const cleanSender = senderNumber.trim().slice(0, 40);
    const cleanTrx = transactionId.trim().slice(0, LIMITS.TRX_ID_MAX);

    if (!cleanTitle) {
      setFormError('বিজ্ঞাপনের শিরোনাম লিখুন।');
      return;
    }

    let resolvedUrl = '';
    if (targetType === 'custom') {
      const safe = toSafeHttpUrl(targetUrl);
      if (!safe) {
        setFormError('সঠিক কাস্টম ওয়েব লিঙ্ক দিন (https://...)।');
        return;
      }
      resolvedUrl = safe.slice(0, LIMITS.LINK_URL_MAX);
    } else if (targetUrl.trim()) {
      const safe = toSafeHttpUrl(targetUrl);
      if (!safe) {
        setFormError('ঐচ্ছিক লিঙ্কটি সঠিক http/https ফরম্যাটে দিন।');
        return;
      }
      resolvedUrl = safe.slice(0, LIMITS.LINK_URL_MAX);
    }

    let resolvedMedia = mediaDataUrl;
    let resolvedMediaType: AdCampaign['mediaType'] = resolvedMedia ? 'image' : 'none';
    if (!resolvedMedia && mediaUrlInput.trim()) {
      const safe = toSafeHttpUrl(mediaUrlInput);
      if (!safe) {
        setFormError('সঠিক ছবি বা ভিডিও লিঙ্ক দিন (https://...)।');
        return;
      }
      resolvedMedia = safe.slice(0, LIMITS.PHOTO_MAX);
      resolvedMediaType =
        mediaKind === 'video' || /\.(mp4|webm|mov)(\?.*)?$/i.test(safe) ? 'video' : 'image';
    }

    if (!Number.isFinite(budget) || budget < 50 || budget > 10000000) {
      setFormError('বিজ্ঞাপনের বাজেট ন্যূনতম ৳৫০ টাকা হতে হবে।');
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
      setFormError('বিজ্ঞাপনের মেয়াদ ১ থেকে ৩৬৫ দিনের মধ্যে হতে হবে।');
      return;
    }
    if (cleanSender.length < 3) {
      setFormError('যে নম্বর বা অ্যাকাউন্ট থেকে টাকা পাঠিয়েছেন তা লিখুন (কমপক্ষে ৩ অক্ষর)।');
      return;
    }
    if (cleanTrx.length < 3) {
      setFormError('সঠিক Transaction ID (TrxID) লিখুন (কমপক্ষে ৩ অক্ষর)।');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateAd({
        title: cleanTitle,
        targetType,
        targetId: targetType === 'custom' ? '' : targetId,
        targetUrl: resolvedUrl,
        ctaLabel: cleanCta,
        description: cleanDesc,
        mediaUrl: resolvedMedia,
        mediaType: resolvedMediaType,
        packageId: selectedPackage ? selectedPackage.id : 'custom',
        packageName: selectedPackage ? selectedPackage.name : 'কাস্টম বাজেট',
        budget,
        durationDays,
        paymentMethod,
        senderNumber: cleanSender,
        transactionId: cleanTrx,
      });
      setTitle('');
      setDescription('');
      setTargetId('');
      setTargetUrl('');
      setMediaDataUrl('');
      setMediaUrlInput('');
      setSenderNumber('');
      setTransactionId('');
      setSuccessMsg(
        'আপনার বিজ্ঞাপন ও পেমেন্টের তথ্য অ্যাডমিনের অনুমোদনের জন্য জমা হয়েছে।',
      );
      setTab('list');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'বিজ্ঞাপন জমা দেওয়া যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">অ্যাডস ম্যানেজার</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              পোস্ট, পেজ, গ্রুপ, মার্কেটপ্লেস পণ্য বা ওয়েবসাইট প্রচার করুন বিকাশ, নগদ, রকেট, উপায় ও কার্ডে
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                tab === 'create' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন বিজ্ঞাপন</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums ${
                tab === 'list' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              আমার বিজ্ঞাপন ({toBanglaDigits(myAds.length)})
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-800 font-medium">
            {successMsg}
          </div>
        )}
      </div>

      {tab === 'create' ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 space-y-4"
        >
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-blue-600" />
              <span>১. বিজ্ঞাপনের বিষয়বস্তু ও লক্ষ্য</span>
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                কী প্রচার করতে চান?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(TARGET_TYPE_LABELS) as AdCampaign['targetType'][]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTargetType(t);
                      setTargetId('');
                    }}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      targetType === t
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {TARGET_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            {targetType !== 'custom' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  আপনার তৈরি আইটেম নির্বাচন করুন (ঐচ্ছিক)
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
                >
                  <option value="">-- তালিকা থেকে বেছে নিন ({toBanglaDigits(selectableTargets.length)}) --</option>
                  {selectableTargets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {targetType === 'custom' ? 'ওয়েবসাইট / গন্তব্য লিঙ্ক *' : 'ঐচ্ছিক বাহ্যিক লিঙ্ক (যদি থাকে)'}
              </label>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                maxLength={LIMITS.LINK_URL_MAX}
                placeholder="https://example.com"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বিজ্ঞাপনের শিরোনাম *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={LIMITS.AD_TITLE_MAX}
                placeholder="যেমন: ঈদ উপলক্ষে বিশেষ ছাড়ে নতুন কালেকশন!"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বিজ্ঞাপনের বিবরণ
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={LIMITS.AD_DESC_MAX}
                rows={3}
                placeholder="ক্রেতা বা দর্শকদের আকৃষ্ট করতে সংক্ষিপ্ত বিবরণ লিখুন..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বাটনের লেখা (CTA)
              </label>
              <select
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900"
              >
                {CTA_PRESETS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Media Image / Video */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-medium text-slate-700">
                বিজ্ঞাপনের ছবি বা ভিডিও (ঐচ্ছিক)
              </label>
              <input
                ref={mediaFileRef}
                type="file"
                accept="image/*"
                onChange={handleMediaPick}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => mediaFileRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>ছবি আপলোড করুন</span>
                </button>
                {mediaDataUrl && (
                  <button
                    type="button"
                    onClick={() => setMediaDataUrl('')}
                    className="text-xs text-rose-600 font-medium hover:underline"
                  >
                    ছবি সরান
                  </button>
                )}
              </div>
              {mediaDataUrl ? (
                <img
                  src={mediaDataUrl}
                  alt="বিজ্ঞাপন প্রিভিউ"
                  className="w-full max-h-48 object-cover rounded-xl border border-slate-200"
                />
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="অথবা ছবি বা .mp4 ভিডিও লিঙ্ক দিন (https://...)"
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900"
                  />
                  <select
                    value={mediaKind}
                    onChange={(e) =>
                      setMediaKind(e.target.value === 'video' ? 'video' : 'image')
                    }
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900"
                  >
                    <option value="image">ছবি</option>
                    <option value="video">ভিডিও (.mp4)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Dynamic Pricing Packages */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-blue-600" />
                <span>২. অ্যাড প্রাইস প্যাকেজ ও মেয়াদ নির্বাচন</span>
              </h2>
              {selectedPackage && (
                <span className="text-[11px] font-semibold text-blue-700 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>প্যাকেজ নির্ধারিত</span>
                </span>
              )}
            </div>

            {adPackagesLoading ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                প্যাকেজের তালিকা লোড হচ্ছে...
              </p>
            ) : activePackages.length === 0 && !allowCustomBudget ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
                বর্তমানে কোনো সক্রিয় বিজ্ঞাপন প্যাকেজ নেই। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activePackages.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectPackage(pkg)}
                      className={`text-left rounded-2xl border p-4 space-y-2.5 transition-all ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{pkg.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            মেয়াদ: {toBanglaDigits(pkg.durationDays)} দিন · {pkg.estimatedReach}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-bold text-blue-700 tabular-nums">
                            ৳ {toBanglaDigits(pkg.price)}
                          </span>
                        </div>
                      </div>

                      {pkg.features.length > 0 && (
                        <ul className="space-y-1 pt-1 border-t border-slate-100">
                          {pkg.features.map((feat, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-slate-700 flex items-start gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </button>
                  );
                })}

                {allowCustomBudget && (
                  <button
                    type="button"
                    onClick={handleSelectCustom}
                    className={`text-left rounded-2xl border p-4 space-y-2 transition-all ${
                      selectedPackageId === 'custom'
                        ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                        : 'border-dashed border-slate-300 bg-slate-50/60 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                        <span>কাস্টম বাজেট</span>
                      </span>
                      <span className="text-xs font-semibold text-blue-700">নিজে নির্ধারণ করুন</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      আপনার নিজের পছন্দমতো বাজেট (সর্বনিম্ন ৳৫০) এবং প্রচারের দিন সংখ্যা নির্ধারণ করুন।
                    </p>
                  </button>
                )}
              </div>
            )}

            {/* Locked or Custom Budget & Duration Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  বাজেট (BDT ৳) *
                </label>
                <input
                  type="number"
                  min={50}
                  max={10000000}
                  readOnly={Boolean(selectedPackage)}
                  value={budgetStr}
                  onChange={(e) => setBudgetStr(e.target.value)}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm tabular-nums ${
                    selectedPackage
                      ? 'border-blue-200 bg-blue-50/50 text-blue-900 font-bold cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  মেয়াদ (দিন) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  readOnly={Boolean(selectedPackage)}
                  value={durationStr}
                  onChange={(e) => setDurationStr(e.target.value)}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm tabular-nums ${
                    selectedPackage
                      ? 'border-blue-200 bg-blue-50/50 text-blue-900 font-bold cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Bangladesh Payment Gateways */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-blue-600" />
              <span>৩. পেমেন্ট সারাংশ ও বাংলাদেশি পেমেন্ট গেটওয়ে</span>
            </h2>

            {/* Selected Package Summary */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
              <div>
                <span className="text-slate-500 block">নির্বাচিত প্যাকেজ</span>
                <span className="font-bold text-slate-900">
                  {selectedPackage ? selectedPackage.name : 'কাস্টম বাজেট'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">পরিশোধযোগ্য মূল্য</span>
                <span className="font-bold text-blue-700">
                  ৳ {toBanglaDigits(selectedPackage ? selectedPackage.price : Number(budgetStr) || 0)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">মেয়াদ ও রিচ</span>
                <span className="font-bold text-slate-900">
                  {toBanglaDigits(
                    selectedPackage ? selectedPackage.durationDays : Number(durationStr) || 1,
                  )}{' '}
                  দিন{selectedPackage ? ` · ${selectedPackage.estimatedReach}` : ''}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors text-left ${
                    paymentMethod === method
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[method]}
                </button>
              ))}
            </div>

            {/* Selected Gateway Payment Instructions Box */}
            <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-blue-900">{selectedGatewayInfo.title}</p>
                  <p className="text-[11px] text-blue-700">{selectedGatewayInfo.accountType}</p>
                </div>
                {selectedGatewayInfo.number && paymentMethod !== 'card_bank' && (
                  <button
                    type="button"
                    onClick={() => handleCopyNumber(selectedGatewayInfo.number, paymentMethod)}
                    className="min-h-[36px] px-3 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5"
                  >
                    {copiedKey === paymentMethod ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>নম্বর কপি</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {selectedGatewayInfo.number ? (
                <p className="text-sm sm:text-base font-bold text-slate-900 whitespace-pre-line select-all tabular-nums">
                  {selectedGatewayInfo.number}
                </p>
              ) : (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  অ্যাডমিন এখনো এই পেমেন্ট মাধ্যমের নম্বর সেট করেননি। অনুগ্রহ করে অন্য সক্রিয় পেমেন্ট মাধ্যম ব্যবহার করুন অথবা অ্যাডমিনের সাথে যোগাযোগ করুন।
                </p>
              )}

              {paymentConfig.instructions && (
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line pt-1">
                  {paymentConfig.instructions}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  প্রেরকের নম্বর / অ্যাকাউন্ট *
                </label>
                <input
                  type="text"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  maxLength={40}
                  placeholder="যেমন: 017XXXXXXXX"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Transaction ID (TrxID) *
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  maxLength={LIMITS.TRX_ID_MAX}
                  placeholder="যেমন: 9A7BC12D34"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900"
                />
              </div>
            </div>
          </div>

          {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting || currentUser.isBlocked}
              className="min-h-[46px] px-6 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'জমা হচ্ছে...' : 'বিজ্ঞাপন ও পেমেন্ট জমা দিন'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
              বিজ্ঞাপনের তালিকা লোড হচ্ছে...
            </div>
          ) : myAds.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
              <Megaphone className="w-8 h-8 text-blue-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                আপনি এখনো কোনো বিজ্ঞাপন তৈরি করেননি।
              </p>
              <button
                type="button"
                onClick={() => setTab('create')}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 mt-1"
              >
                প্রথম বিজ্ঞাপন তৈরি করুন
              </button>
            </div>
          ) : (
            myAds.map((ad) => (
              <article
                key={ad.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className={
                          ad.status === 'approved'
                            ? 'text-emerald-700'
                            : ad.status === 'rejected'
                              ? 'text-rose-600'
                              : 'text-amber-700'
                        }
                      >
                        {ad.status === 'approved'
                          ? 'অনুমোদিত (চলমান)'
                          : ad.status === 'rejected'
                            ? 'বাতিলকৃত'
                            : 'অপেক্ষমাণ (যাচাই চলছে)'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{TARGET_TYPE_LABELS[ad.targetType]}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{formatBanglaTime(ad.createdAtMs)}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">{ad.title}</h3>
                  </div>

                  {ad.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onDeleteAd(ad)}
                      aria-label="বিজ্ঞাপন মুছুন"
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 rounded-xl p-3 tabular-nums">
                  <div>
                    <span className="text-slate-500 block">প্যাকেজ ও বাজেট</span>
                    <span className="font-bold text-slate-900">
                      {ad.packageName ? `${ad.packageName} · ` : ''}৳ {toBanglaDigits(ad.budget)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">মেয়াদ</span>
                    <span className="font-bold text-slate-900">
                      {toBanglaDigits(ad.durationDays)} দিন
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">গেটওয়ে</span>
                    <span className="font-bold text-slate-900 truncate block">
                      {PAYMENT_METHOD_LABELS[ad.paymentMethod]}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ক্লিক</span>
                    <span className="font-bold text-blue-700 inline-flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      {toBanglaDigits(ad.clicks)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600">
                  প্রেরকের নম্বর: <strong className="text-slate-800">{ad.senderNumber}</strong> ·
                  TrxID: <strong className="text-slate-800">{ad.transactionId}</strong>
                </p>

                {ad.adminNote && (
                  <p className="text-xs text-slate-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    অ্যাডমিনের মন্তব্য: {ad.adminNote}
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
