import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  Copy,
  Database,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { FEATURE_CATEGORIES, seedDefaultFeatures } from '../../lib/featureSeed';
import { useLanguage } from '../../lib/i18n';
import {
  FeatureCategoryId,
  FeatureStatus,
  FeatureVisibility,
  SiteFeature,
} from '../../types/social';

interface FeatureManagerTabProps {
  features: SiteFeature[];
  isSeeded: boolean;
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

const STATUS_META: Record<
  FeatureStatus,
  { label: string; labelBn: string; pill: string; dot: string }
> = {
  enabled: {
    label: 'Enabled',
    labelBn: 'চালু',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    dot: 'bg-emerald-500',
  },
  disabled: {
    label: 'Disabled',
    labelBn: 'বন্ধ',
    pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    dot: 'bg-rose-500',
  },
  hidden: {
    label: 'Hidden',
    labelBn: 'লুকানো',
    pill: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
  coming_soon: {
    label: 'Coming Soon',
    labelBn: 'শীঘ্রই আসছে',
    pill: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    dot: 'bg-amber-500',
  },
};

const VISIBILITY_LABELS: Record<FeatureVisibility, { en: string; bn: string }> = {
  all: { en: 'All users', bn: 'সকল ব্যবহারকারী' },
  verified_only: { en: 'Verified only', bn: 'শুধু ভেরিফাইড' },
  admin_only: { en: 'Admin only', bn: 'শুধু অ্যাডমিন' },
  specific_country: { en: 'Specific country', bn: 'নির্দিষ্ট দেশ' },
};

const EMPTY_FORM: Omit<SiteFeature, 'updatedAtMs'> = {
  id: '',
  name: '',
  nameBn: '',
  description: '',
  icon: 'Sliders',
  category: 'main_navigation',
  status: 'enabled',
  visibility: 'all',
  countryCode: '',
  order: 1,
  parentId: '',
  routePath: '',
};

export function FeatureManagerTab({
  features,
  isSeeded,
  onStatusMessage,
  onErrorMessage,
}: FeatureManagerTabProps) {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [selectedCategory, setSelectedCategory] = useState<'all' | FeatureCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeatureStatus>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | FeatureVisibility>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<SiteFeature, 'updatedAtMs'>>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<SiteFeature | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of features) {
      counts[f.category] = (counts[f.category] || 0) + 1;
    }
    return counts;
  }, [features]);

  const filteredFeatures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return features
      .filter((f) => {
        if (selectedCategory !== 'all' && f.category !== selectedCategory) return false;
        if (statusFilter !== 'all' && f.status !== statusFilter) return false;
        if (visibilityFilter !== 'all' && f.visibility !== visibilityFilter) return false;
        if (q) {
          const hay = `${f.id} ${f.name} ${f.nameBn || ''} ${f.description} ${f.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.category === b.category) return a.order - b.order;
        return a.category.localeCompare(b.category);
      });
  }, [features, searchQuery, selectedCategory, statusFilter, visibilityFilter]);

  const navPreviewItems = useMemo(
    () =>
      features
        .filter((f) => f.category === 'main_navigation' && f.status === 'enabled')
        .sort((a, b) => a.order - b.order),
    [features],
  );

  const enabledCount = useMemo(
    () => features.filter((f) => f.status === 'enabled').length,
    [features],
  );
  const disabledCount = useMemo(
    () => features.filter((f) => f.status === 'disabled').length,
    [features],
  );
  const hiddenCount = useMemo(
    () => features.filter((f) => f.status === 'hidden').length,
    [features],
  );
  const comingSoonCount = useMemo(
    () => features.filter((f) => f.status === 'coming_soon').length,
    [features],
  );

  const handleSeedAll = async () => {
    setBusy(true);
    try {
      const count = await seedDefaultFeatures(db);
      onStatusMessage(
        isBn
          ? `সফলভাবে ১৯টি ক্যাটাগরির ${count}টি ফিচার Firestore-এ সিড করা হয়েছে।`
          : `Seeded ${count} features across all 19 categories into Firestore.`,
      );
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to seed features.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStatus = async (feat: SiteFeature, nextStatus: FeatureStatus) => {
    setBusy(true);
    try {
      await setDoc(
        doc(db, 'siteFeatures', feat.id),
        {
          name: feat.name,
          nameBn: feat.nameBn || '',
          description: feat.description || '',
          icon: feat.icon || 'Sliders',
          category: feat.category,
          status: nextStatus,
          visibility: feat.visibility,
          countryCode: feat.countryCode || '',
          order: feat.order,
          parentId: feat.parentId || '',
          routePath: feat.routePath || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      onStatusMessage(
        isBn
          ? `"${feat.name}" → ${STATUS_META[nextStatus].labelBn} হিসেবে আপডেট হয়েছে।`
          : `"${feat.name}" updated to ${STATUS_META[nextStatus].label}.`,
      );
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Could not update feature status.');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkAction = async (action: FeatureStatus | 'delete') => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      for (const id of selectedIds) {
        const feat = features.find((f) => f.id === id);
        if (!feat) continue;
        if (action === 'delete') {
          batch.delete(doc(db, 'siteFeatures', id));
        } else {
          batch.set(doc(db, 'siteFeatures', id), {
            name: feat.name,
            nameBn: feat.nameBn || '',
            description: feat.description || '',
            icon: feat.icon || 'Sliders',
            category: feat.category,
            status: action,
            visibility: feat.visibility,
            countryCode: feat.countryCode || '',
            order: feat.order,
            parentId: feat.parentId || '',
            routePath: feat.routePath || '',
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      onStatusMessage(
        isBn
          ? `${selectedIds.length}টি ফিচারে বাল্ক অ্যাকশন সম্পন্ন হয়েছে।`
          : `Applied "${action}" to ${selectedIds.length} selected feature(s).`,
      );
      setSelectedIds([]);
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Bulk action failed.');
    } finally {
      setBusy(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    const cat = selectedCategory === 'all' ? 'main_navigation' : selectedCategory;
    const nextOrder =
      features.filter((f) => f.category === cat).reduce((max, f) => Math.max(max, f.order), 0) + 1;
    setForm({
      ...EMPTY_FORM,
      category: cat,
      order: nextOrder,
    });
    setModalOpen(true);
  };

  const openEditModal = (feat: SiteFeature) => {
    setEditingId(feat.id);
    setForm({
      id: feat.id,
      name: feat.name,
      nameBn: feat.nameBn || '',
      description: feat.description || '',
      icon: feat.icon || 'Sliders',
      category: feat.category,
      status: feat.status,
      visibility: feat.visibility,
      countryCode: feat.countryCode || '',
      order: feat.order,
      parentId: feat.parentId || '',
      routePath: feat.routePath || '',
    });
    setModalOpen(true);
  };

  const handleDuplicate = async (feat: SiteFeature) => {
    const newId = `${feat.id}_copy_${Date.now().toString(36).slice(-4)}`;
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteFeatures', newId), {
        name: `${feat.name} (Copy)`.slice(0, 100),
        nameBn: feat.nameBn ? `${feat.nameBn} (কপি)` : '',
        description: feat.description || '',
        icon: feat.icon || 'Sliders',
        category: feat.category,
        status: 'hidden',
        visibility: feat.visibility,
        countryCode: feat.countryCode || '',
        order: feat.order + 1,
        parentId: feat.parentId || '',
        routePath: feat.routePath || '',
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(
        isBn ? `"${feat.name}" ডুপ্লিকেট করা হয়েছে।` : `Duplicated "${feat.name}" as ${newId}.`,
      );
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Could not duplicate feature.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      onErrorMessage(isBn ? 'ফিচারের নাম দিন।' : 'Feature name is required.');
      return;
    }
    const rawId = editingId
      ? editingId
      : (form.id.trim() || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')).slice(0, 80);
    if (!rawId) {
      onErrorMessage(isBn ? 'সঠিক ফিচার আইডি দিন।' : 'Valid feature ID is required.');
      return;
    }

    setBusy(true);
    try {
      await setDoc(doc(db, 'siteFeatures', rawId), {
        name: cleanName.slice(0, 100),
        nameBn: (form.nameBn || '').trim().slice(0, 120),
        description: (form.description || '').trim().slice(0, 400),
        icon: (form.icon || 'Sliders').trim().slice(0, 50),
        category: form.category,
        status: form.status,
        visibility: form.visibility,
        countryCode: (form.countryCode || '').trim().toUpperCase().slice(0, 10),
        order: Math.max(0, Math.min(10000, Number(form.order) || 0)),
        parentId: (form.parentId || '').trim().slice(0, 128),
        routePath: (form.routePath || '').trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      setModalOpen(false);
      onStatusMessage(
        editingId
          ? isBn
            ? `"${cleanName}" আপডেট হয়েছে।`
            : `Updated feature "${cleanName}".`
          : isBn
            ? `নতুন ফিচার "${cleanName}" যুক্ত হয়েছে।`
            : `Created feature "${cleanName}".`,
      );
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save feature.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'siteFeatures', deleteTarget.id));
      onStatusMessage(
        isBn
          ? `"${deleteTarget.name}" মুছে ফেলা হয়েছে।`
          : `Deleted feature "${deleteTarget.name}".`,
      );
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to delete feature.');
    } finally {
      setBusy(false);
    }
  };

  const persistReorder = async (ordered: SiteFeature[]) => {
    setBusy(true);
    try {
      const batch = writeBatch(db);
      ordered.forEach((f, idx) => {
        batch.set(doc(db, 'siteFeatures', f.id), {
          name: f.name,
          nameBn: f.nameBn || '',
          description: f.description || '',
          icon: f.icon || 'Sliders',
          category: f.category,
          status: f.status,
          visibility: f.visibility,
          countryCode: f.countryCode || '',
          order: idx + 1,
          parentId: f.parentId || '',
          routePath: f.routePath || '',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      onStatusMessage(isBn ? 'ফিচারের ক্রম আপডেট হয়েছে।' : 'Feature order saved live.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Could not save order.');
    } finally {
      setBusy(false);
    }
  };

  const handleDropOn = async (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const dragItem = filteredFeatures.find((f) => f.id === dragId);
    const targetItem = filteredFeatures.find((f) => f.id === targetId);
    setDragId(null);
    setDragOverId(null);
    if (!dragItem || !targetItem || dragItem.category !== targetItem.category) {
      onErrorMessage(
        isBn
          ? 'ক্রম পরিবর্তনের জন্য একই ক্যাটাগরির ভেতরে ড্র্যাগ করুন।'
          : 'Drag features within the same category to reorder.',
      );
      return;
    }
    const catList = features
      .filter((f) => f.category === dragItem.category)
      .sort((a, b) => a.order - b.order);
    const fromIdx = catList.findIndex((f) => f.id === dragId);
    const toIdx = catList.findIndex((f) => f.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...catList];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await persistReorder(next);
  };

  const handleMoveStep = async (feat: SiteFeature, direction: -1 | 1) => {
    const catList = features
      .filter((f) => f.category === feat.category)
      .sort((a, b) => a.order - b.order);
    const idx = catList.findIndex((f) => f.id === feat.id);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= catList.length) return;
    const next = [...catList];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    await persistReorder(next);
  };

  const toggleSelectAllVisible = () => {
    if (selectedIds.length === filteredFeatures.length && filteredFeatures.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredFeatures.map((f) => f.id));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Seed Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>
                {isBn ? 'ডায়নামিক ফিচার ও অপশন ম্যানেজার' : 'Dynamic Feature & Option Manager'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isBn
                ? 'সব ১৯টি ক্যাটাগরির প্রতিটি ফিচার চালু/বন্ধ/লুকানো/নাম পরিবর্তন/ক্রম সাজান — সাথে সাথে মূল সাইটে আপডেট হবে।'
                : 'Enable, disable, hide, rename, reorder, or create options across all 19 categories — changes sync live to the app.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{isBn ? 'প্রিভিউ' : 'Live Preview'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedAll}
              className="min-h-[38px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              <span>
                {isSeeded
                  ? isBn
                    ? '১৯ ক্যাটাগরি রিসেট / সিড'
                    : 'Re-seed 19 Categories'
                  : isBn
                    ? '১৯ ক্যাটাগরি সিড করুন'
                    : 'Seed 19 Default Categories'}
              </span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ফিচার' : 'Add Feature'}</span>
            </button>
          </div>
        </div>

        {!isSeeded && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
            <span>
              {isBn
                ? 'বর্তমানে ডিফল্ট টেমপ্লেট দেখানো হচ্ছে। Firestore-এ সংরক্ষণ করতে "১৯ ক্যাটাগরি সিড করুন" বাটনে ক্লিক করুন।'
                : 'Showing default 19-category preview. Click "Seed 19 Default Categories" to persist all options to Firestore for live editing.'}
            </span>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 tabular-nums">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
            <p className="text-[11px] text-slate-500">{isBn ? 'মোট ফিচার' : 'Total'}</p>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">{features.length}</p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 px-3 py-2">
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{isBn ? 'চালু' : 'Enabled'}</p>
            <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">{enabledCount}</p>
          </div>
          <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/35 px-3 py-2">
            <p className="text-[11px] text-rose-700 dark:text-rose-400">{isBn ? 'বন্ধ' : 'Disabled'}</p>
            <p className="text-base font-bold text-rose-700 dark:text-rose-300">{disabledCount}</p>
          </div>
          <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2">
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{isBn ? 'লুকানো' : 'Hidden'}</p>
            <p className="text-base font-bold text-slate-700 dark:text-slate-200">{hiddenCount}</p>
          </div>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/35 px-3 py-2">
            <p className="text-[11px] text-amber-700 dark:text-amber-400">{isBn ? 'শীঘ্রই' : 'Coming Soon'}</p>
            <p className="text-base font-bold text-amber-700 dark:text-amber-300">{comingSoonCount}</p>
          </div>
        </div>

        {/* Live Main Navigation Preview */}
        {showPreview && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {isBn ? 'লাইভ প্রিভিউ — প্রধান নেভিগেশন' : 'Live Preview — Active Main Navigation'}
            </p>
            <div className="flex flex-wrap gap-2">
              {navPreviewItems.length === 0 ? (
                <span className="text-xs text-slate-400">No active navigation items.</span>
              ) : (
                navPreviewItems.map((item) => (
                  <span
                    key={item.id}
                    className="px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-200 text-xs font-semibold"
                  >
                    {isBn && item.nameBn ? item.nameBn : item.name}
                  </span>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Category Filter Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {isBn ? 'সব' : 'All'} ({features.length})
          </button>
          {FEATURE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {isBn ? cat.labelBn : cat.label} ({categoryCounts[cat.id] || 0})
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'ফিচার খুঁজুন (নাম, আইডি, বর্ণনা)...' : 'Search features by name, ID, or description...'}
              className="w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | FeatureStatus)}
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">{isBn ? 'সব স্ট্যাটাস' : 'All statuses'}</option>
            <option value="enabled">{isBn ? 'চালু' : 'Enabled'}</option>
            <option value="disabled">{isBn ? 'বন্ধ' : 'Disabled'}</option>
            <option value="hidden">{isBn ? 'লুকানো' : 'Hidden'}</option>
            <option value="coming_soon">{isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}</option>
          </select>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as 'all' | FeatureVisibility)}
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">{isBn ? 'সব ভিজিবিলিটি' : 'All visibility'}</option>
            <option value="all">{isBn ? 'সকল ব্যবহারকারী' : 'All users'}</option>
            <option value="verified_only">{isBn ? 'শুধু ভেরিফাইড' : 'Verified only'}</option>
            <option value="admin_only">{isBn ? 'শুধু অ্যাডমিন' : 'Admin only'}</option>
            <option value="specific_country">{isBn ? 'নির্দিষ্ট দেশ' : 'Specific country'}</option>
          </select>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-blue-800 dark:text-blue-200">
              {selectedIds.length} {isBn ? 'টি নির্বাচিত' : 'selected'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBulkAction('enabled')}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
              >
                {isBn ? 'সব চালু' : 'Enable'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBulkAction('disabled')}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
              >
                {isBn ? 'সব বন্ধ' : 'Disable'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBulkAction('hidden')}
                className="px-2.5 py-1 rounded-lg bg-slate-600 text-white text-[11px] font-semibold"
              >
                {isBn ? 'লুকান' : 'Hide'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBulkAction('coming_soon')}
                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold"
              >
                {isBn ? 'শীঘ্রই' : 'Coming Soon'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBulkAction('delete')}
                className="px-2.5 py-1 rounded-lg bg-rose-800 text-white text-[11px] font-semibold"
              >
                {isBn ? 'মুছুন' : 'Delete'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Features Table / Drag-Drop List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={toggleSelectAllVisible}
            className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"
          >
            <CheckSquare className="w-4 h-4" />
            <span>
              {selectedIds.length === filteredFeatures.length && filteredFeatures.length > 0
                ? isBn
                  ? 'নির্বাচন বাতিল'
                  : 'Deselect All'
                : isBn
                  ? 'সব নির্বাচন করুন'
                  : 'Select All'}{' '}
              ({filteredFeatures.length})
            </span>
          </button>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isBn ? 'একই ক্যাটাগরিতে ড্র্যাগ করে সাজান' : 'Drag handle to reorder within category'}
          </span>
        </div>

        {filteredFeatures.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
            {isBn ? 'কোনো ফিচার পাওয়া যায়নি।' : 'No matching features found.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredFeatures.map((feat) => {
              const checked = selectedIds.includes(feat.id);
              const meta = STATUS_META[feat.status];
              const catMeta = FEATURE_CATEGORIES.find((c) => c.id === feat.category);
              const isOver = dragOverId === feat.id;

              return (
                <div
                  key={feat.id}
                  draggable
                  onDragStart={() => setDragId(feat.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverId(feat.id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={() => handleDropOn(feat.id)}
                  className={`px-3 sm:px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 transition-colors ${
                    isOver
                      ? 'bg-blue-50 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-1 cursor-grab text-slate-400 hover:text-slate-600 shrink-0">
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(feat.id)
                            ? prev.filter((id) => id !== feat.id)
                            : [...prev, feat.id],
                        )
                      }
                      className="mt-1.5 rounded border-slate-300 text-blue-600 shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {isBn && feat.nameBn ? feat.nameBn : feat.name}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {feat.id}
                        </span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${meta.pill}`}>
                          {isBn ? meta.labelBn : meta.label}
                        </span>
                        {catMeta && selectedCategory === 'all' && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                            {isBn ? catMeta.labelBn : catMeta.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {feat.description || '—'} ·{' '}
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          {isBn
                            ? VISIBILITY_LABELS[feat.visibility].bn
                            : VISIBILITY_LABELS[feat.visibility].en}
                          {feat.visibility === 'specific_country' && feat.countryCode
                            ? ` (${feat.countryCode})`
                            : ''}
                        </span>
                        {feat.routePath ? ` · ${feat.routePath}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-8 lg:pl-0">
                    <select
                      value={feat.status}
                      disabled={busy}
                      onChange={(e) => handleQuickStatus(feat, e.target.value as FeatureStatus)}
                      className="min-h-[32px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value="enabled">{isBn ? 'চালু' : 'Enabled'}</option>
                      <option value="disabled">{isBn ? 'বন্ধ' : 'Disabled'}</option>
                      <option value="hidden">{isBn ? 'লুকানো' : 'Hidden'}</option>
                      <option value="coming_soon">{isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}</option>
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleMoveStep(feat, -1)}
                      title="Move up"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleMoveStep(feat, 1)}
                      title="Move down"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(feat)}
                      title="Edit"
                      className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDuplicate(feat)}
                      title="Duplicate"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(feat)}
                      title="Delete"
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingId
                  ? isBn
                    ? 'ফিচার সম্পাদনা করুন'
                    : 'Edit Feature'
                  : isBn
                    ? 'নতুন ফিচার যুক্ত করুন'
                    : 'Add New Feature'}
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Feature ID</label>
                <input
                  type="text"
                  disabled={Boolean(editingId)}
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  placeholder="auto_generated_from_name"
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 disabled:opacity-60"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Category</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value as FeatureCategoryId }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                >
                  {FEATURE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isBn ? c.labelBn : c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">
                  Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">
                  Name (Bengali)
                </label>
                <input
                  type="text"
                  value={form.nameBn || ''}
                  onChange={(e) => setForm((f) => ({ ...f, nameBn: e.target.value }))}
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-600 dark:text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value as FeatureStatus }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                >
                  <option value="enabled">Enabled</option>
                  <option value="disabled">Disabled</option>
                  <option value="hidden">Hidden</option>
                  <option value="coming_soon">Coming Soon</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Visibility</label>
                <select
                  value={form.visibility}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, visibility: e.target.value as FeatureVisibility }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                >
                  <option value="all">All users</option>
                  <option value="verified_only">Verified only</option>
                  <option value="admin_only">Admin only</option>
                  <option value="specific_country">Specific country</option>
                </select>
              </div>
              {form.visibility === 'specific_country' && (
                <div>
                  <label className="font-semibold text-slate-600 dark:text-slate-300">
                    Country Code
                  </label>
                  <input
                    type="text"
                    value={form.countryCode || ''}
                    onChange={(e) => setForm((f) => ({ ...f, countryCode: e.target.value }))}
                    placeholder="BD, US, IN"
                    className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                  />
                </div>
              )}
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Icon Key</label>
                <input
                  type="text"
                  value={form.icon}
                  onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                  placeholder="Home, Bell, Star..."
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">Order</label>
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-300">
                  Route Path (optional)
                </label>
                <input
                  type="text"
                  value={form.routePath || ''}
                  onChange={(e) => setForm((f) => ({ ...f, routePath: e.target.value }))}
                  placeholder="/watch, /events..."
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-600 dark:text-slate-300">
                  Parent Feature ID (for sub-options)
                </label>
                <input
                  type="text"
                  value={form.parentId || ''}
                  onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
                  placeholder="Optional parent feature ID"
                  className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{isBn ? 'সংরক্ষণ করুন' : 'Save Feature'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'ফিচার মুছে ফেলবেন?' : 'Delete feature?'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isBn
                ? `"${deleteTarget.name}" স্থায়ীভাবে মুছে যাবে। আপনি চাইলে এর পরিবর্তে Hidden বা Disabled করতে পারেন।`
                : `This will permanently delete "${deleteTarget.name}" (${deleteTarget.id}). You can hide or disable it instead if you want to bring it back later.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[36px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmDelete}
                className="min-h-[36px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {isBn ? 'মুছে ফেলুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
