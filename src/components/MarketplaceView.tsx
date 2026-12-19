import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  LIMITS,
  MARKETPLACE_CATEGORIES,
  MarketplaceCategory,
  MarketplaceItem,
  UserProfile,
} from '../types/social';
import {
  compressImageToDataUrl,
  toSafeHttpUrl,
} from '../lib/bangla';
import { TranslationKey, useLanguage } from '../lib/i18n';
import { UserAvatar } from './Avatar';

export interface MarketplaceFormPayload {
  title: string;
  price: number;
  category: MarketplaceCategory;
  condition: 'new' | 'used';
  location: string;
  description: string;
  contactPhone: string;
  images: string[];
}

interface MarketplaceViewProps {
  items: MarketplaceItem[];
  loading: boolean;
  currentUser: UserProfile;
  isAdmin: boolean;
  onCreateItem: (payload: MarketplaceFormPayload) => Promise<void>;
  onUpdateItem: (item: MarketplaceItem, payload: MarketplaceFormPayload) => Promise<void>;
  onToggleSold: (item: MarketplaceItem) => Promise<void>;
  onDeleteItem: (item: MarketplaceItem) => Promise<void>;
  onMessageSeller: (sellerId: string) => void;
  onOpenProfile: (uid: string) => void;
}

const MKT_CATEGORY_KEY_MAP: Record<string, TranslationKey> = {
  'সব': 'all',
  'ইলেকট্রনিক্স': 'mktCatElectronics',
  'মোবাইল': 'mktCatMobile',
  'ফ্যাশন': 'mktCatFashion',
  'হোম অ্যান্ড লিভিং': 'mktCatHome',
  'গাড়ি ও বাইক': 'mktCatVehicles',
  'প্রপার্টি': 'mktCatProperty',
  'বই': 'mktCatBooks',
  'সার্ভিস': 'mktCatServices',
  'অন্যান্য': 'catOther',
};

export function MarketplaceView({
  items,
  loading,
  currentUser,
  isAdmin,
  onCreateItem,
  onUpdateItem,
  onToggleSold,
  onDeleteItem,
  onMessageSeller,
  onOpenProfile,
}: MarketplaceViewProps) {
  const { t, formatNumber, formatTime } = useLanguage();
  const formatBdt = (price: number) =>
    `৳ ${formatNumber(Math.max(0, Math.round(price)))}`;
  const getCatLabel = (cat: string) =>
    MKT_CATEGORY_KEY_MAP[cat] ? t(MKT_CATEGORY_KEY_MAP[cat]) : cat;
  const [selectedCategory, setSelectedCategory] = useState<'সব' | MarketplaceCategory>('সব');
  const [searchText, setSearchText] = useState('');
  const [detailItem, setDetailItem] = useState<MarketplaceItem | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Create / Edit modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [title, setTitle] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [category, setCategory] = useState<MarketplaceCategory>(MARKETPLACE_CATEGORIES[0]);
  const [condition, setCondition] = useState<'new' | 'used'>('new');
  const [location, setLocation] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.isApproved && item.sellerId !== currentUser.uid && !isAdmin) {
        return false;
      }
      if (selectedCategory !== 'সব' && item.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.location} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, searchText, currentUser.uid, isAdmin]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setPriceStr('');
    setCategory(MARKETPLACE_CATEGORIES[0]);
    setCondition('new');
    setLocation(currentUser.city || '');
    setContactPhone('');
    setDescription('');
    setImages([]);
    setImageUrlInput('');
    setFormError('');
    setModalMode('create');
  };

  const openEditModal = (item: MarketplaceItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setPriceStr(String(item.price));
    setCategory(item.category);
    setCondition(item.condition);
    setLocation(item.location);
    setContactPhone(item.contactPhone);
    setDescription(item.description);
    setImages(item.images || []);
    setImageUrlInput('');
    setFormError('');
    setModalMode('edit');
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (images.length >= 4) {
      setFormError(t('errorGeneric'));
      return;
    }
    setFormError('');
    try {
      const compressed = await compressImageToDataUrl(file, 720, 0.6);
      setImages((prev) => [...prev.slice(0, 3), compressed]);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (images.length >= 4) {
      setFormError(t('errorGeneric'));
      return;
    }
    const safe = toSafeHttpUrl(imageUrlInput);
    if (!safe) {
      setFormError(t('errorGeneric'));
      return;
    }
    setFormError('');
    setImages((prev) => [...prev.slice(0, 3), safe.slice(0, LIMITS.PHOTO_MAX)]);
    setImageUrlInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, LIMITS.PRODUCT_TITLE_MAX);
    const parsedPrice = Number(priceStr.replace(/[^\d.]/g, ''));
    const cleanLocation = location.trim().slice(0, LIMITS.PRODUCT_LOCATION_MAX);
    const cleanPhone = contactPhone.trim().slice(0, LIMITS.PRODUCT_PHONE_MAX);
    const cleanDesc = description.trim().slice(0, LIMITS.PRODUCT_DESC_MAX);

    if (!cleanTitle || !Number.isFinite(parsedPrice) || parsedPrice < 0 || !cleanLocation || !cleanPhone) {
      setFormError(t('errorGeneric'));
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const payload: MarketplaceFormPayload = {
        title: cleanTitle,
        price: Math.round(parsedPrice),
        category,
        condition,
        location: cleanLocation,
        description: cleanDesc,
        contactPhone: cleanPhone,
        images: images.slice(0, 4),
      };
      if (modalMode === 'edit' && editingItem) {
        await onUpdateItem(editingItem, payload);
        if (detailItem?.id === editingItem.id) {
          setDetailItem({ ...editingItem, ...payload });
        }
      } else {
        await onCreateItem(payload);
      }
      setModalMode(null);
      setEditingItem(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">{t('marketplaceTitle')}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('marketplaceSubtitle')}
            </p>
          </div>
          {!currentUser.isBlocked && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t('sellItemBtn')}</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t('marketplaceSearchPlaceholder')}
            className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['সব', ...MARKETPLACE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {getCatLabel(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {t('marketplaceLoading')}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2">
          <ShoppingBag className="w-9 h-9 text-blue-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('noProductsYet')}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('marketplaceEmptyHint')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleItems.map((item) => {
            const firstImg = item.images?.[0] || '';
            const safeImg = firstImg
              ? firstImg.startsWith('data:')
                ? firstImg
                : toSafeHttpUrl(firstImg)
              : '';
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setDetailItem(item);
                    setActiveImageIdx(0);
                  }}
                  className="text-left group block flex-1"
                >
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                    {safeImg ? (
                      <img
                        src={safeImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
                        <ShoppingBag className="w-8 h-8" />
                        <span className="text-xs">{t('noPhotoLabel')}</span>
                      </div>
                    )}
                    {item.status === 'sold' && (
                      <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center">
                        <span className="text-sm font-bold text-white tracking-wide">
                          {t('soldBadge')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-blue-700 dark:text-blue-400 truncate">
                        {getCatLabel(item.category)} · {item.condition === 'new' ? t('conditionNew') : t('conditionUsed')}
                      </span>
                      {item.isFeatured && (
                        <span className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5 shrink-0">
                          <Sparkles className="w-3 h-3" />
                          {t('featuredLabel')}
                        </span>
                      )}
                    </div>

                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatBdt(item.price)}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                      {item.title}
                    </h3>

                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>

                    {!item.isApproved && (
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 pt-0.5">
                        {t('pendingApprovalLabel')}
                      </p>
                    )}
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {getCatLabel(detailItem.category)} · {detailItem.condition === 'new' ? t('conditionNew') : t('conditionUsed')}
                </p>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{detailItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label={t('close')}
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4">
              {/* Image Gallery */}
              {detailItem.images.length > 0 ? (
                <div className="space-y-2">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
                    <img
                      src={detailItem.images[activeImageIdx] || detailItem.images[0]}
                      alt={detailItem.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {detailItem.images.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto">
                      {detailItem.images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          className={`w-16 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                            activeImageIdx === idx ? 'border-blue-600' : 'border-transparent'
                          }`}
                        >
                          <img
                            src={img}
                            alt={`#${idx + 1}`}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-40 rounded-2xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400">
                  <ShoppingBag className="w-9 h-9" />
                  <span className="text-xs mt-1">{t('noPhotoLabel')}</span>
                </div>
              )}

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatBdt(detailItem.price)}
                </p>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {detailItem.status === 'sold' ? t('soldBadge') : t('availableForSale')} ·{' '}
                  {formatTime(detailItem.createdAtMs)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">{detailItem.location}</span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 flex items-center gap-2 text-slate-700 dark:text-slate-200 tabular-nums">
                  <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">{detailItem.contactPhone}</span>
                </div>
              </div>

              {detailItem.description && (
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    {t('detailedDescription')}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {detailItem.description}
                  </p>
                </div>
              )}

              {/* Seller Info */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDetailItem(null);
                    onOpenProfile(detailItem.sellerId);
                  }}
                  className="flex items-center gap-2.5 text-left min-w-0 hover:text-blue-700 dark:hover:text-blue-400"
                >
                  <UserAvatar
                    name={detailItem.sellerName}
                    photoUrl={detailItem.sellerPhoto}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {detailItem.sellerName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t('viewSellerProfile')}</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 flex flex-wrap items-center gap-2">
              {detailItem.sellerId !== currentUser.uid && (
                <button
                  type="button"
                  onClick={() => {
                    setDetailItem(null);
                    onMessageSeller(detailItem.sellerId);
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t('contactSellerBtn')}</span>
                </button>
              )}

              {detailItem.sellerId === currentUser.uid && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailItem;
                      setDetailItem(null);
                      openEditModal(target);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs sm:text-sm font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>{t('edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onToggleSold(detailItem);
                      setDetailItem((prev) =>
                        prev
                          ? { ...prev, status: prev.status === 'sold' ? 'active' : 'sold' }
                          : null,
                      );
                    }}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {detailItem.status === 'sold' ? t('reactivateListingBtn') : t('markSoldBtn')}
                    </span>
                  </button>
                </>
              )}

              {(detailItem.sellerId === currentUser.uid || isAdmin) && (
                <button
                  type="button"
                  onClick={async () => {
                    const target = detailItem;
                    setDetailItem(null);
                    await onDeleteItem(target);
                  }}
                  aria-label={t('delete')}
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {modalMode === 'edit' ? t('editProductModalTitle') : t('addProductModalTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label={t('close')}
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('productTitleLabel')}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={LIMITS.PRODUCT_TITLE_MAX}
                  placeholder={t('productTitleLabel')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('productPriceLabel')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={priceStr}
                    onChange={(e) => setPriceStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t('productConditionLabel')}</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value === 'used' ? 'used' : 'new')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="new">{t('conditionNew')}</option>
                    <option value="used">{t('conditionUsed')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">{t('productCategoryLabel')}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MarketplaceCategory)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {MARKETPLACE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {getCatLabel(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('productLocationLabel')}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    maxLength={LIMITS.PRODUCT_LOCATION_MAX}
                    placeholder={t('locationLabel')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('productPhoneLabel')}
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  maxLength={LIMITS.PRODUCT_PHONE_MAX}
                  placeholder="017XXXXXXXX"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('detailedDescription')}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={LIMITS.PRODUCT_DESC_MAX}
                  rows={3}
                  placeholder={t('detailedDescription')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* Images (up to 4) */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t('productImagesLabel')}
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={images.length >= 4}
                    onClick={() => fileRef.current?.click()}
                    className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{t('uploadPhotoBtn')}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder={t('productImageUrlPlaceholder')}
                    className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={!imageUrlInput.trim() || images.length >= 4}
                    onClick={handleAddImageUrl}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                  >
                    {t('addBtn')}
                  </button>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {images.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                      >
                        <img
                          src={img}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={t('removePhoto')}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {formError && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{formError}</p>}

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
                    ? t('update')
                    : t('publishListingBtn')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
