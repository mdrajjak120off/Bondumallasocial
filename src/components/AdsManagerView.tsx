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
  AdFundRequest,
  AdPackage,
  AdRevenueConfig,
  Community,
  LIMITS,
  MarketplaceItem,
  PaymentConfig,
  PaymentMethod,
  Post,
  STARTER_AD_PACKAGES,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl, toSafeHttpUrl } from '../lib/bangla';
import { TranslationKey } from '../lib/translations';
import { useLanguage } from '../lib/i18n';
import { BondhumelaLogo, UserAvatar } from './Avatar';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  upay: 'Upay',
  card: 'Card',
  bank: 'Bank Transfer',
  sslcommerz: 'SSLCommerz',
  card_bank: 'Card / Bank / SSLCommerz',
  ad_wallet: 'Ad Wallet',
};

const SELECTABLE_PAYMENT_METHODS: PaymentMethod[] = [
  'bkash',
  'nagad',
  'rocket',
  'upay',
  'card',
  'bank',
  'sslcommerz',
];

const PAYMENT_METHOD_KEYS: Record<PaymentMethod, TranslationKey> = {
  bkash: 'payMethodBkash',
  nagad: 'payMethodNagad',
  rocket: 'payMethodRocket',
  upay: 'payMethodUpay',
  card: 'payMethodCardBank',
  bank: 'payMethodBankAccount',
  sslcommerz: 'payMethodCardBank',
  card_bank: 'payMethodCardBank',
  ad_wallet: 'adPayMethodAdWallet',
};

const TARGET_TYPE_KEYS: Record<AdCampaign['targetType'], TranslationKey> = {
  post: 'adTargetPost',
  page: 'adTargetPage',
  group: 'adTargetGroup',
  product: 'adTargetProduct',
  custom: 'adTargetCustom',
};

const CTA_PRESET_KEYS: TranslationKey[] = [
  'viewDetailsBtn',
  'followPageBtn',
  'joinGroupBtn',
  'contactSellerBtn',
];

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

function useAdImpressionRef(
  ad: AdCampaign | null | undefined,
  onAdImpression?: (ad: AdCampaign) => void,
) {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const firedForAdIdRef = useRef<string | null>(null);
  const callbackRef = useRef(onAdImpression);
  callbackRef.current = onAdImpression;

  useEffect(() => {
    const isLive = ad?.status === 'approved' || ad?.status === 'active';
    if (!ad || !isLive || !callbackRef.current) return;
    if (firedForAdIdRef.current === ad.id) return;
    const el = targetRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!timer && firedForAdIdRef.current !== ad.id) {
            timer = setTimeout(() => {
              firedForAdIdRef.current = ad.id;
              callbackRef.current?.(ad);
            }, 1000);
          }
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0, 0.5, 1] },
    );

    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [ad?.id, ad?.status]);

  return targetRef;
}

export function SponsoredAdCard({
  ad,
  onAdClick,
  onOpenProfile,
  onAdImpression,
}: {
  ad: AdCampaign;
  onAdClick: (ad: AdCampaign) => void;
  onOpenProfile: (uid: string) => void;
  onAdImpression?: (ad: AdCampaign) => void;
}) {
  const { t } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);
  const impressionRef = useAdImpressionRef(ad, onAdImpression);

  useEffect(() => {
    setImgFailed(false);
  }, [ad.mediaUrl]);

  const safeMedia = ad.mediaUrl
    ? ad.mediaUrl.startsWith('data:')
      ? ad.mediaUrl
      : toSafeHttpUrl(ad.mediaUrl)
    : '';

  return (
    <div ref={impressionRef}>
    <article className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-blue-200/80 dark:border-[#1c2c42] p-4 sm:p-5 space-y-3.5">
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
              className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate block text-left"
            >
              {ad.advertiserName}
            </button>
            <div className="flex items-center gap-1.5 text-xs text-blue-700 dark:text-[#3b82f6] font-semibold">
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span>{t('sponsoredLabel')}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400 font-normal">
                {t(TARGET_TYPE_KEYS[ad.targetType])}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">{ad.title}</h3>
        {ad.description && (
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {ad.description}
          </p>
        )}
      </div>

      {safeMedia && ad.mediaType === 'image' && !imgFailed ? (
        <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-[#142338] border border-slate-200/70 dark:border-[#1c2c42]">
          <img
            src={safeMedia}
            alt={ad.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full max-h-[380px] object-cover"
          />
        </div>
      ) : ad.mediaType === 'video' && safeMedia ? (
        <div className="rounded-xl overflow-hidden bg-black border border-slate-200 dark:border-[#1c2c42]">
          <video
            src={safeMedia}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[380px]"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/70 dark:border-[#1c2c42] bg-gradient-to-br from-blue-50 to-slate-100 dark:from-[#122b4d]/60 dark:to-[#0a1424] p-5 flex items-center gap-3.5">
          <BondhumelaLogo className="w-11 h-11" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-blue-700 dark:text-[#60a5fa] truncate">
              {ad.advertiserName}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
              {ad.title}
            </p>
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100 dark:border-[#1c2c42] flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {ad.targetType === 'custom' && ad.targetUrl
            ? ad.targetUrl.replace(/^https?:\/\//i, '').slice(0, 40)
            : t('brandName')}
        </span>
        <button
          type="button"
          onClick={() => onAdClick(ad)}
          className="min-h-[40px] px-4 rounded-xl bg-[#1877f2] text-white text-xs sm:text-sm font-semibold hover:bg-[#166fe5] flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
        >
          <span>{ad.ctaLabel || t('viewDetailsBtn')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
    </div>
  );
}

export function SidebarSponsoredAdCard({
  ad,
  onAdClick,
  onOpenAdsManager,
  onAdImpression,
}: {
  ad?: AdCampaign | null;
  onAdClick: (ad: AdCampaign) => void;
  onOpenAdsManager: () => void;
  onAdImpression?: (ad: AdCampaign) => void;
}) {
  const { language, t } = useLanguage();
  const isBn = language === 'bn';
  const [imgFailed, setImgFailed] = useState(false);
  const impressionRef = useAdImpressionRef(ad, onAdImpression);

  useEffect(() => {
    setImgFailed(false);
  }, [ad?.mediaUrl]);

  const safeMedia = ad?.mediaUrl
    ? ad.mediaUrl.startsWith('data:')
      ? ad.mediaUrl
      : toSafeHttpUrl(ad.mediaUrl)
    : '';

  return (
    <div ref={impressionRef} className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          {isBn ? 'স্পন্সরড বিজ্ঞাপন' : 'Sponsored'}
        </h3>
        <Megaphone className="w-3.5 h-3.5 text-orange-400 shrink-0" />
      </div>

      {ad ? (
        <div className="space-y-2.5">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
            {ad.title}
          </p>

          <button
            type="button"
            onClick={() => onAdClick(ad)}
            className="w-full block text-left group rounded-xl overflow-hidden border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#0a1424]"
          >
            {safeMedia && ad.mediaType === 'image' && !imgFailed ? (
              <img
                src={safeMedia}
                alt={ad.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-40 object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-36 bg-gradient-to-br from-blue-50 via-slate-50 to-orange-50 dark:from-[#122b4d]/80 dark:via-[#0d1c30] dark:to-[#1a2234] flex flex-col items-center justify-center gap-2 p-4 text-center">
                <BondhumelaLogo className="w-11 h-11 shadow-sm" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 line-clamp-1">
                  {ad.advertiserName}
                </span>
                <span className="text-[11px] text-blue-600 dark:text-[#60a5fa] font-medium">
                  {ad.ctaLabel || t('viewDetailsBtn')}
                </span>
              </div>
            )}
          </button>

          {ad.description && (
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {ad.description}
            </p>
          )}

          <button
            type="button"
            onClick={() => onAdClick(ad)}
            className="w-full min-h-[36px] px-3 rounded-xl bg-[#1877f2]/10 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border border-blue-200/70 dark:border-[#224675] text-xs font-semibold hover:bg-[#1877f2] hover:text-white transition-colors flex items-center justify-center gap-1.5"
          >
            <span>{ad.ctaLabel || t('viewDetailsBtn')}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenAdsManager}
          className="w-full rounded-xl border border-dashed border-slate-300 dark:border-[#243652] bg-slate-50/70 dark:bg-[#0a1424]/70 p-5 flex flex-col items-center justify-center text-center gap-2 hover:border-blue-500/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-500 flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {isBn ? 'আপনার বিজ্ঞাপন দিন' : 'Promote on Bondhumela'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {isBn
              ? 'আপনার পেজ, পোস্ট বা পণ্য পৌঁছে দিন সবার কাছে।'
              : 'Reach real members with your page, post, or product.'}
          </p>
        </button>
      )}
    </div>
  );
}

interface AdsManagerViewProps {
  currentUser: UserProfile;
  myAds: AdCampaign[];
  myFundRequests?: AdFundRequest[];
  myPosts: Post[];
  myPages: Community[];
  myGroups: Community[];
  myProducts: MarketplaceItem[];
  adPackages: AdPackage[];
  adPackagesLoading: boolean;
  paymentConfig: PaymentConfig;
  adRevenueConfig?: AdRevenueConfig;
  loading: boolean;
  onCreateAd: (payload: AdCampaignFormPayload) => Promise<void>;
  onDeleteAd: (ad: AdCampaign) => Promise<void>;
  onCreateFundRequest?: (payload: {
    amount: number;
    paymentMethod: PaymentMethod;
    senderNumber: string;
    transactionId: string;
  }) => Promise<void>;
}

export function AdsManagerView({
  currentUser,
  myAds,
  myFundRequests = [],
  myPosts,
  myPages,
  myGroups,
  myProducts,
  adPackages,
  adPackagesLoading,
  paymentConfig,
  adRevenueConfig,
  loading,
  onCreateAd,
  onDeleteAd,
  onCreateFundRequest,
}: AdsManagerViewProps) {
  const { t, formatNumber, formatTime, language } = useLanguage();
  const isBn = language === 'bn';
  const [tab, setTab] = useState<'create' | 'list' | 'funds'>('create');
  const [targetType, setTargetType] = useState<AdCampaign['targetType']>('post');
  const [targetId, setTargetId] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ctaLabel, setCtaLabel] = useState(() => t(CTA_PRESET_KEYS[0]));
  const [mediaDataUrl, setMediaDataUrl] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');

  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [budgetStr, setBudgetStr] = useState('250');
  const [durationStr, setDurationStr] = useState('3');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');

  // Add Fund form state
  const [fundAmountStr, setFundAmountStr] = useState('500');
  const [fundMethod, setFundMethod] = useState<PaymentMethod>('bkash');
  const [fundSender, setFundSender] = useState('');
  const [fundTrxId, setFundTrxId] = useState('');
  const [fundSubmitting, setFundSubmitting] = useState(false);
  const [fundError, setFundError] = useState('');

  const [copiedKey, setCopiedKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const mediaFileRef = useRef<HTMLInputElement>(null);
  const adWalletBalance = Number(currentUser.adWalletBalance || 0);
  const hasFunds = adWalletBalance > 0;
  const autoPublishEnabled = adRevenueConfig?.autoPublishFundedAds ?? true;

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

  const resolvedBudget = selectedPackage
    ? selectedPackage.price
    : Number(String(budgetStr).replace(/[^\d.]/g, '')) || 0;
  const isBudgetOverBalance = hasFunds && resolvedBudget > adWalletBalance;
  const balanceShortfall = Math.max(0, Number((resolvedBudget - adWalletBalance).toFixed(2)));
  const remainingAfterLaunch = Math.max(0, Number((adWalletBalance - resolvedBudget).toFixed(2)));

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
        label: p.text ? p.text.slice(0, 60) : t('adTargetPost'),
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
        label: `${pr.title} (৳ ${formatNumber(pr.price)})`,
      }));
    }
    return [];
  }, [targetType, myPosts, myPages, myGroups, myProducts, formatNumber, t]);

  const getGatewayInfo = (method: PaymentMethod) => {
    switch (method) {
      case 'bkash':
        return {
          title: 'bKash',
          number: paymentConfig.bkashNumber,
          accountType: paymentConfig.bkashType || 'Personal / Merchant',
          isMobile: true,
        };
      case 'nagad':
        return {
          title: 'Nagad',
          number: paymentConfig.nagadNumber,
          accountType: paymentConfig.nagadType || 'Personal / Merchant',
          isMobile: true,
        };
      case 'rocket':
        return {
          title: 'Rocket',
          number: paymentConfig.rocketNumber,
          accountType: paymentConfig.rocketType || 'Personal / Merchant',
          isMobile: true,
        };
      case 'upay':
        return {
          title: 'Upay',
          number: paymentConfig.upayNumber,
          accountType: paymentConfig.upayType || 'Personal / Merchant',
          isMobile: true,
        };
      case 'card':
        return {
          title: isBn ? 'ডেবিট / ক্রেডিট কার্ড' : 'Debit / Credit Card',
          number: paymentConfig.bankDetails,
          accountType: isBn ? 'Visa / Mastercard / Amex' : 'Visa / Mastercard / Amex',
          isMobile: false,
        };
      case 'bank':
        return {
          title: isBn ? 'ব্যাংক ট্রান্সফার' : 'Bank Transfer',
          number: paymentConfig.bankDetails,
          accountType: isBn ? 'ব্যাংক অ্যাকাউন্ট' : 'Bank Account',
          isMobile: false,
        };
      case 'sslcommerz':
        return {
          title: 'SSLCommerz',
          number: paymentConfig.bankDetails,
          accountType: isBn ? 'অনলাইন পেমেন্ট গেটওয়ে' : 'Online Payment Gateway',
          isMobile: false,
        };
      case 'card_bank':
      default:
        return {
          title: PAYMENT_METHOD_LABELS[method] || 'Card / Bank',
          number: paymentConfig.bankDetails,
          accountType: t('payMethodBankAccount'),
          isMobile: false,
        };
    }
  };

  const selectedGatewayInfo = useMemo(
    () => getGatewayInfo(paymentMethod),
    [paymentMethod, paymentConfig, isBn, t],
  );
  const selectedFundGatewayInfo = useMemo(
    () => getGatewayInfo(fundMethod),
    [fundMethod, paymentConfig, isBn, t],
  );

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
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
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
    const cleanCta = (ctaLabel.trim() || t(CTA_PRESET_KEYS[0])).slice(0, LIMITS.AD_CTA_MAX);
    const isCustom = selectedPackageId === 'custom';
    if (!selectedPackage && !isCustom) {
      setFormError(t('errorGeneric'));
      return;
    }

    if (!hasFunds) {
      setFormError(t('adBalanceGateDesc'));
      return;
    }

    const budget = selectedPackage
      ? selectedPackage.price
      : Number(Number(budgetStr.replace(/[^\d.]/g, '')).toFixed(2));
    const durationDays = selectedPackage
      ? selectedPackage.durationDays
      : Math.round(Number(durationStr.replace(/[^\d]/g, '')));

    if (!cleanTitle) {
      setFormError(t('errorGeneric'));
      return;
    }

    let resolvedUrl = '';
    if (targetType === 'custom') {
      const safe = toSafeHttpUrl(targetUrl);
      if (!safe) {
        setFormError(t('errorGeneric'));
        return;
      }
      resolvedUrl = safe.slice(0, LIMITS.LINK_URL_MAX);
    } else if (targetUrl.trim()) {
      const safe = toSafeHttpUrl(targetUrl);
      if (!safe) {
        setFormError(t('errorGeneric'));
        return;
      }
      resolvedUrl = safe.slice(0, LIMITS.LINK_URL_MAX);
    }

    let resolvedMedia = mediaDataUrl;
    let resolvedMediaType: AdCampaign['mediaType'] = resolvedMedia ? 'image' : 'none';
    if (!resolvedMedia && mediaUrlInput.trim()) {
      const safe = toSafeHttpUrl(mediaUrlInput);
      if (!safe) {
        setFormError(t('errorGeneric'));
        return;
      }
      resolvedMedia = safe.slice(0, LIMITS.PHOTO_MAX);
      resolvedMediaType =
        mediaKind === 'video' || /\.(mp4|webm|mov)(\?.*)?$/i.test(safe) ? 'video' : 'image';
    }

    if (!Number.isFinite(budget) || budget <= 0 || budget > 10000000) {
      setFormError(t('errorGeneric'));
      return;
    }
    if (budget > adWalletBalance) {
      setFormError(
        t('adInsufficientBalanceErr', {
          amount: formatNumber(Number((budget - adWalletBalance).toFixed(2))),
        }),
      );
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
      setFormError(t('errorGeneric'));
      return;
    }

    const walletTrxId = `WLT_${Date.now().toString(36).toUpperCase()}_${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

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
        packageName: selectedPackage ? selectedPackage.name : t('customBudgetTitle'),
        budget,
        durationDays,
        paymentMethod: 'ad_wallet',
        senderNumber: 'AD_WALLET',
        transactionId: walletTrxId,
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
        autoPublishEnabled ? t('adWalletAutoPublishSuccess') : t('savedToast'),
      );
      setTab('list');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFundRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateFundRequest) return;
    setFundError('');
    setSuccessMsg('');

    const amt = Math.round(Number(fundAmountStr));
    const cleanSender = fundSender.trim().slice(0, 40);
    const cleanTrx = fundTrxId.trim().slice(0, LIMITS.TRX_ID_MAX);

    if (!Number.isFinite(amt) || amt < 50 || amt > 10000000) {
      setFundError(
        isBn
          ? 'অ্যাড ফান্ডের পরিমাণ কমপক্ষে ৳৫০ হতে হবে।'
          : 'Top-up amount must be at least ৳50.',
      );
      return;
    }
    if (cleanSender.length < 3) {
      setFundError(
        isBn
          ? 'প্রেরকের নম্বর বা অ্যাকাউন্ট তথ্য দিন।'
          : 'Please enter the sender number or account info.',
      );
      return;
    }
    if (cleanTrx.length < 3) {
      setFundError(
        isBn
          ? 'সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।'
          : 'Please enter a valid Transaction ID (TrxID).',
      );
      return;
    }

    setFundSubmitting(true);
    try {
      await onCreateFundRequest({
        amount: amt,
        paymentMethod: fundMethod,
        senderNumber: cleanSender,
        transactionId: cleanTrx,
      });
      setFundAmountStr('500');
      setFundSender('');
      setFundTrxId('');
      setSuccessMsg(
        isBn
          ? 'ফান্ড অ্যাড অনুরোধ জমা হয়েছে! অ্যাডমিন অনুমোদনের পর ব্যালেন্স যুক্ত হবে।'
          : 'Add Fund request submitted! Your balance will be credited after admin approval.',
      );
    } catch (err: unknown) {
      setFundError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setFundSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'অ্যাড সেন্টার ও অ্যাডস ম্যানেজার' : 'Ad Center & Ads Manager'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('adsManagerSubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                tab === 'create'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('newAdTab')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('funds')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                tab === 'funds'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isBn ? 'অ্যাড ফান্ড' : 'Add Fund'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums ${
                tab === 'list'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('myAdsTabCount', { count: formatNumber(myAds.length) })}
            </button>
          </div>
        </div>

        {/* Live Ad Wallet Balance Strip */}
        <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-blue-100 font-medium">
                {isBn ? 'আপনার অ্যাড ওয়ালেট ব্যালেন্স' : 'Your Ad Wallet Balance'}
              </p>
              <p className="text-xl font-bold tabular-nums">
                ৳ {formatNumber(Number(adWalletBalance.toFixed(2)))}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('funds')}
            className="min-h-[36px] px-4 rounded-xl bg-white text-blue-700 text-xs font-bold hover:bg-blue-50 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'ফান্ড যোগ করুন' : 'Add Fund'}</span>
          </button>
        </div>

        {successMsg && (
          <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3.5 py-2.5 text-xs text-blue-800 dark:text-blue-200 font-medium">
            {successMsg}
          </div>
        )}
      </div>

      {tab === 'funds' ? (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitFundRequest}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-600" />
                <span>
                  {isBn ? 'অ্যাড ওয়ালেটে টাকা যোগ করুন (Add Fund)' : 'Add Funds to Ad Wallet'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isBn
                  ? 'bKash, Nagad, Rocket, Upay, Card, Bank Transfer বা SSLCommerz দিয়ে টাকা পাঠিয়ে TrxID জমা দিন।'
                  : 'Send money via bKash, Nagad, Rocket, Upay, Card, Bank Transfer, or SSLCommerz and submit your TrxID.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[200, 500, 1000, 2500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFundAmountStr(String(preset))}
                  className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors tabular-nums ${
                    Number(fundAmountStr) === preset
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  ৳ {formatNumber(preset)}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {isBn ? 'টপ-আপ পরিমাণ (৳ BDT) *' : 'Top-up Amount (৳ BDT) *'}
              </label>
              <input
                type="number"
                min={50}
                max={10000000}
                value={fundAmountStr}
                onChange={(e) => setFundAmountStr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm font-bold text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                {isBn ? 'পেমেন্ট মাধ্যম নির্বাচন করুন *' : 'Select Payment Method *'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SELECTABLE_PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setFundMethod(method)}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold border transition-colors text-left ${
                      fundMethod === method
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
                    {selectedFundGatewayInfo.title}
                  </p>
                  <p className="text-[11px] text-blue-700 dark:text-blue-400">
                    {selectedFundGatewayInfo.accountType}
                  </p>
                </div>
                {selectedFundGatewayInfo.number && selectedFundGatewayInfo.isMobile && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyNumber(selectedFundGatewayInfo.number, `fund_${fundMethod}`)
                    }
                    className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    {copiedKey === `fund_${fundMethod}` ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('copiedLabel')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('copyNumberBtn')}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              {selectedFundGatewayInfo.number ? (
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 whitespace-pre-line select-all tabular-nums">
                  {selectedFundGatewayInfo.number}
                </p>
              ) : (
                <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                  {t('gatewayNotConfigured')}
                </p>
              )}
              {paymentConfig.instructions && (
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line pt-1">
                  {paymentConfig.instructions}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'প্রেরকের নম্বর / অ্যাকাউন্ট *' : 'Sender Number / Account *'}
                </label>
                <input
                  type="text"
                  value={fundSender}
                  onChange={(e) => setFundSender(e.target.value)}
                  maxLength={40}
                  placeholder="017XXXXXXXX"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {isBn ? 'ট্রানজেকশন আইডি (TrxID) *' : 'Transaction ID (TrxID) *'}
                </label>
                <input
                  type="text"
                  value={fundTrxId}
                  onChange={(e) => setFundTrxId(e.target.value)}
                  maxLength={LIMITS.TRX_ID_MAX}
                  placeholder="9A7BC12D34"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {fundError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{fundError}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={fundSubmitting || currentUser.isBlocked || !onCreateFundRequest}
                className="min-h-[44px] px-6 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {fundSubmitting
                  ? t('submittingLabel')
                  : isBn
                    ? 'ফান্ড অনুরোধ জমা দিন'
                    : 'Submit Top-Up Request'}
              </button>
            </div>
          </form>

          {/* Fund Top-Up History */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isBn
                ? `টপ-আপ ইতিহাস (${formatNumber(myFundRequests.length)}টি)`
                : `Fund Top-Up History (${formatNumber(myFundRequests.length)})`}
            </h3>
            {myFundRequests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                {isBn
                  ? 'এখনো কোনো ফান্ড টপ-আপ অনুরোধ জমা দেওয়া হয়নি।'
                  : 'No fund top-up requests submitted yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {myFundRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        ৳ {formatNumber(req.amount)} ·{' '}
                        <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                          {PAYMENT_METHOD_LABELS[req.paymentMethod] || req.paymentMethod}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {req.senderNumber} · TrxID: {req.transactionId}
                      </p>
                      {req.adminNote && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                          {isBn ? 'অ্যাডমিন নোট:' : 'Admin note:'} {req.adminNote}
                        </p>
                      )}
                    </div>
                    <div className="text-right space-y-1">
                      <span
                        className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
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
                      <p className="text-[10px] text-slate-400">{formatTime(req.createdAtMs)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : tab === 'create' ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {hasFunds ? (
                  <Megaphone className="w-4 h-4 text-blue-600" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                )}
                <span>{t('adStep1Title')}</span>
              </h2>
              {hasFunds ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  <Wallet className="w-3.5 h-3.5" />
                  <span>
                    {t('adAvailableBalanceLabel')}: ৳ {formatNumber(Number(adWalletBalance.toFixed(2)))}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  <Lock className="w-3 h-3" />
                  <span>{t('adBalanceGateLockedBadge')}</span>
                </span>
              )}
            </div>

            {!hasFunds && (
              <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                      {t('adBalanceGateTitle')}
                    </p>
                    <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
                      {t('adBalanceGateDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('funds')}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ফান্ড যোগ করুন' : 'Add Fund'}</span>
                </button>
              </div>
            )}

            <fieldset
              disabled={!hasFunds}
              className={`space-y-3 transition-opacity ${
                !hasFunds ? 'opacity-55 pointer-events-none select-none' : ''
              }`}
            >

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t('adTargetTypeQuestion')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(TARGET_TYPE_KEYS) as AdCampaign['targetType'][]).map((targetKey) => (
                  <button
                    key={targetKey}
                    type="button"
                    onClick={() => {
                      setTargetType(targetKey);
                      setTargetId('');
                    }}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      targetType === targetKey
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t(TARGET_TYPE_KEYS[targetKey])}
                  </button>
                ))}
              </div>
            </div>

            {targetType !== 'custom' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('adSelectTargetOptional')}
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="">{t('adChooseFromList', { count: formatNumber(selectableTargets.length) })}</option>
                  {selectableTargets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {targetType === 'custom' ? t('adCustomUrlLabel') : t('adOptionalUrlLabel')}
              </label>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                maxLength={LIMITS.LINK_URL_MAX}
                placeholder="https://example.com"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adTitleLabel')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={LIMITS.AD_TITLE_MAX}
                placeholder={t('adTitleLabel')}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adDescLabel')}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={LIMITS.AD_DESC_MAX}
                rows={3}
                placeholder={t('adDescLabel')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adCtaLabel')}
              </label>
              <select
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {CTA_PRESET_KEYS.map((key) => {
                  const label = t(key);
                  return (
                    <option key={key} value={label}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Media Image / Video */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t('adMediaOptionalLabel')}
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
                  className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t('uploadPhotoBtn')}</span>
                </button>
                {mediaDataUrl && (
                  <button
                    type="button"
                    onClick={() => setMediaDataUrl('')}
                    className="text-xs text-rose-600 dark:text-rose-400 font-medium hover:underline"
                  >
                    {t('removePhoto')}
                  </button>
                )}
              </div>
              {mediaDataUrl ? (
                <img
                  src={mediaDataUrl}
                  alt={t('adTitleLabel')}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-full max-h-48 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder={t('adMediaUrlPlaceholder')}
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <select
                    value={mediaKind}
                    onChange={(e) =>
                      setMediaKind(e.target.value === 'video' ? 'video' : 'image')
                    }
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="image">{t('adMediaTypeImage')}</option>
                    <option value="video">{t('adMediaTypeVideo')}</option>
                  </select>
                </div>
              )}
            </div>
            </fieldset>
          </div>

          {/* Section 2: Dynamic Pricing Packages */}
          <div
            className={`pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 transition-opacity ${
              !hasFunds ? 'opacity-55 pointer-events-none select-none' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Tag className="w-4 h-4 text-blue-600" />
                <span>{t('adStep2Title')}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-lg tabular-nums">
                  {t('adAvailableBalanceLabel')}: ৳ {formatNumber(Number(adWalletBalance.toFixed(2)))}
                </span>
                {selectedPackage && (
                  <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>{t('adPackageLockedBadge')}</span>
                  </span>
                )}
              </div>
            </div>

            {adPackagesLoading ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                {t('adPackagesLoading')}
              </p>
            ) : activePackages.length === 0 && !allowCustomBudget ? (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 text-xs text-amber-800 dark:text-amber-200">
                {t('adNoActivePackages')}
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
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-blue-300 dark:hover:border-blue-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{pkg.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {t('adDurationLabel')} {formatNumber(pkg.durationDays)} {t('daysUnit')} · {pkg.estimatedReach}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                            ৳ {formatNumber(pkg.price)}
                          </span>
                        </div>
                      </div>

                      {pkg.features.length > 0 && (
                        <ul className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-700">
                          {pkg.features.map((feat, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-1.5"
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
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                        : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                        <span>{t('customBudgetTitle')}</span>
                      </span>
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">{t('customBudgetBadge')}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {t('customBudgetDesc')}
                    </p>
                  </button>
                )}
              </div>
            )}

            {/* Locked or Custom Budget & Duration Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t('adBudgetInputLabel')}
                  </label>
                  {selectedPackageId === 'custom' && hasFunds && (
                    <button
                      type="button"
                      onClick={() => setBudgetStr(String(Number(adWalletBalance.toFixed(2))))}
                      className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {t('adUseMaxBalanceBtn')}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={1}
                  max={10000000}
                  step="0.01"
                  disabled={!hasFunds}
                  readOnly={Boolean(selectedPackage)}
                  value={budgetStr}
                  onChange={(e) => setBudgetStr(e.target.value)}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm tabular-nums ${
                    selectedPackage
                      ? 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('adDurationInputLabel')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  disabled={!hasFunds}
                  readOnly={Boolean(selectedPackage)}
                  value={durationStr}
                  onChange={(e) => setDurationStr(e.target.value)}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 text-sm tabular-nums ${
                    selectedPackage
                      ? 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Ad Wallet Instant Launch Summary */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-600" />
                <span>{t('adWalletLaunchTitle')}</span>
              </h2>
              {autoPublishEnabled && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Check className="w-3 h-3" />
                  <span>{t('adAutoPublishBadge')}</span>
                </span>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">{t('adSelectedPackageLabel')}</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {selectedPackage ? selectedPackage.name : t('customBudgetTitle')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">{t('adAvailableBalanceLabel')}</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  ৳ {formatNumber(Number(adWalletBalance.toFixed(2)))}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">{t('adDeductedAmountLabel')}</span>
                <span className={`font-bold ${isBudgetOverBalance ? 'text-rose-600 dark:text-rose-400' : 'text-blue-700 dark:text-blue-400'}`}>
                  ৳ {formatNumber(Number(resolvedBudget.toFixed(2)))}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">{t('adRemainingWalletLabel')}</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  ৳ {formatNumber(remainingAfterLaunch)}
                </span>
              </div>
            </div>

            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
                autoPublishEnabled
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
              }`}
            >
              {autoPublishEnabled ? t('adAutoPublishEnabledNote') : t('adAutoPublishManualNote')}
            </div>

            {isBudgetOverBalance && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {t('adInsufficientBalanceErr', { amount: formatNumber(balanceShortfall) })}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('funds')}
                  className="min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ফান্ড যোগ করুন' : 'Add Fund'}</span>
                </button>
              </div>
            )}
          </div>

          {formError && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{formError}</p>}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {!hasFunds && (
              <button
                type="button"
                onClick={() => setTab('funds')}
                className="min-h-[46px] px-5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <Wallet className="w-4 h-4" />
                <span>{isBn ? 'ফান্ড যোগ করুন' : 'Add Fund'}</span>
              </button>
            )}
            <button
              type="submit"
              disabled={
                submitting ||
                currentUser.isBlocked ||
                !hasFunds ||
                resolvedBudget <= 0 ||
                isBudgetOverBalance
              }
              className="min-h-[46px] px-6 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting
                ? t('submittingLabel')
                : autoPublishEnabled
                  ? t('adLaunchNowBtn')
                  : t('adSubmitForReviewBtn')}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('adListLoading')}
            </div>
          ) : myAds.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2">
              <Megaphone className="w-8 h-8 text-blue-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t('adListEmpty')}
              </p>
              <button
                type="button"
                onClick={() => setTab('create')}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 mt-1"
              >
                {t('adCreateFirstBtn')}
              </button>
            </div>
          ) : (
            myAds.map((ad) => (
              <article
                key={ad.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className={
                          ad.status === 'active' || ad.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ad.status === 'low_balance'
                              ? 'text-rose-600 dark:text-rose-400'
                              : ad.status === 'paused'
                                ? 'text-orange-600 dark:text-orange-400'
                                : ad.status === 'rejected'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {ad.status === 'active'
                          ? t('adStatusActive')
                          : ad.status === 'approved'
                            ? t('adStatusRunning')
                            : ad.status === 'low_balance'
                              ? t('adStatusLowBalance')
                              : ad.status === 'paused'
                                ? t('statusPaused')
                                : ad.status === 'rejected'
                                  ? t('rejected')
                                  : t('adStatusPendingVerify')}
                      </span>
                      {ad.autoPublished && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {t('adAutoPublishBadge')}
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{t(TARGET_TYPE_KEYS[ad.targetType])}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{formatTime(ad.createdAtMs)}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">{ad.title}</h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ad.status === 'low_balance' && (
                      <button
                        type="button"
                        onClick={() => setTab('funds')}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isBn ? 'ফান্ড যোগ করুন' : 'Add Fund'}</span>
                      </button>
                    )}
                    {ad.status !== 'approved' && ad.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => onDeleteAd(ad)}
                        aria-label={t('delete')}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs bg-slate-50 dark:bg-slate-800 rounded-xl p-3 tabular-nums">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('adBudgetInputLabel').replace(' *', '')}</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {ad.packageName ? `${ad.packageName} · ` : ''}৳ {formatNumber(ad.budget)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('adImpressionsLabel')}</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {formatNumber(Number(ad.impressions || 0))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('clicksLabel')}</span>
                    <span className="font-bold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      {formatNumber(ad.clicks)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('adBudgetUsedLabel')}</span>
                    <span className="font-bold text-amber-700 dark:text-amber-300">
                      ৳ {Number(ad.budgetUsed || 0).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('adRemainingBudgetLabel')}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      ৳ {Math.max(0, ad.budget - Number(ad.budgetUsed || 0)).toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t('adDurationLabel').replace(':', '')}</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {formatNumber(ad.durationDays)} {t('daysUnit')}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t('paymentMethodTitle')}:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {t(PAYMENT_METHOD_KEYS[ad.paymentMethod] || 'payMethodCardBank')}
                  </strong>
                  {ad.paymentMethod === 'ad_wallet' ? (
                    <>
                      {' '}· Ref: <strong className="text-slate-800 dark:text-slate-200 font-mono">{ad.transactionId}</strong>
                      {ad.source === 'wallet_auto_publish' && (
                        <> · <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{t('adWalletSourceBadge')}</span></>
                      )}
                    </>
                  ) : (
                    <>
                      {' '}· {t('senderNumberLabel')}: <strong className="text-slate-800 dark:text-slate-200">{ad.senderNumber}</strong> ·{' '}
                      TrxID: <strong className="text-slate-800 dark:text-slate-200">{ad.transactionId}</strong>
                    </>
                  )}
                </p>

                {ad.adminNote && (
                  <p className="text-xs text-slate-700 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                    {t('adminNoteLabel')} {ad.adminNote}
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
