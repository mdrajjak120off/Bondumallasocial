import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Calendar,
  Download,
  Globe,
  HardDrive,
  HeartHandshake,
  Loader2,
  Megaphone,
  MessageCircle,
  Navigation,
  Save,
  Send,
  Shield,
  ShieldAlert,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, tsToMs } from '../../lib/firebase';
import {
  DEFAULT_BANNER_CONFIG,
  DEFAULT_GENERAL_CONFIG,
  DEFAULT_MESSENGER_CONFIG,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SECURITY_CONFIG,
  DEFAULT_STORAGE_CONFIG,
} from '../../lib/featureSeed';
import { useLanguage } from '../../lib/i18n';
import {
  AdCampaign,
  BroadcastItem,
  Community,
  FundraiserItem,
  MarketplaceItem,
  MessengerControlsConfig,
  Post,
  RolePermissionItem,
  RolePermissionsConfig,
  SecurityCenterConfig,
  ShortVideo,
  SiteBannerConfig,
  SiteFeature,
  SiteGeneralConfig,
  SocialEvent,
  StorageMediaConfig,
  UserProfile,
} from '../../types/social';

/* -------------------------------------------------------------------------- */
/* 1. Menu & Navigation Builder                                               */
/* -------------------------------------------------------------------------- */
export function MenuNavBuilderTab({
  features,
  onStatusMessage,
  onErrorMessage,
}: {
  features: SiteFeature[];
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [busy, setBusy] = useState(false);

  const navItems = useMemo(
    () =>
      features
        .filter((f) => f.category === 'main_navigation')
        .sort((a, b) => a.order - b.order),
    [features],
  );

  const saveNavUpdate = async (item: SiteFeature, patch: Partial<SiteFeature>) => {
    setBusy(true);
    try {
      const merged = { ...item, ...patch };
      await setDoc(doc(db, 'siteFeatures', item.id), {
        name: merged.name,
        nameBn: merged.nameBn || '',
        description: merged.description || '',
        icon: merged.icon || 'Compass',
        category: 'main_navigation',
        status: merged.status,
        visibility: merged.visibility,
        countryCode: merged.countryCode || '',
        order: merged.order,
        parentId: merged.parentId || '',
        routePath: merged.routePath || '',
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'নেভিগেশন মেনু আপডেট হয়েছে।' : 'Navigation menu updated live.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to update nav item.');
    } finally {
      setBusy(false);
    }
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= navItems.length) return;
    setBusy(true);
    try {
      const next = [...navItems];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      const batch = writeBatch(db);
      next.forEach((it, i) => {
        batch.set(doc(db, 'siteFeatures', it.id), {
          name: it.name,
          nameBn: it.nameBn || '',
          description: it.description || '',
          icon: it.icon || 'Compass',
          category: 'main_navigation',
          status: it.status,
          visibility: it.visibility,
          countryCode: it.countryCode || '',
          order: i + 1,
          parentId: it.parentId || '',
          routePath: it.routePath || '',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      onStatusMessage(isBn ? 'মেনু ক্রম সংরক্ষিত হয়েছে।' : 'Navigation order saved.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to reorder navigation.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-blue-600" />
          <span>{isBn ? 'মেনু ও নেভিগেশন বিল্ডার' : 'Menu & Navigation Builder'}</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {isBn
            ? 'টপ বার ও সাইডবার আইটেমের নাম পরিবর্তন, চালু/বন্ধ এবং ক্রম সাজান।'
            : 'Rename, toggle, or reorder top bar & sidebar navigation entries live.'}
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {navItems.map((item, idx) => (
          <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold w-6 text-center text-slate-400">{idx + 1}</span>
              <input
                type="text"
                defaultValue={item.name}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val && val !== item.name) saveNavUpdate(item, { name: val });
                }}
                className="min-h-[36px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 w-40"
              />
              <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                {item.routePath || '/'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={item.status}
                disabled={busy}
                onChange={(e) =>
                  saveNavUpdate(item, { status: e.target.value as SiteFeature['status'] })
                }
                className="min-h-[34px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="enabled">{isBn ? 'চালু' : 'Visible'}</option>
                <option value="hidden">{isBn ? 'লুকানো' : 'Hidden'}</option>
                <option value="disabled">{isBn ? 'বন্ধ' : 'Disabled'}</option>
                <option value="coming_soon">{isBn ? 'শীঘ্রই' : 'Coming Soon'}</option>
              </select>
              <button
                type="button"
                disabled={busy || idx === 0}
                onClick={() => moveItem(idx, -1)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={busy || idx === navItems.length - 1}
                onClick={() => moveItem(idx, 1)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 disabled:opacity-40"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Events & Fundraisers Management                                         */
/* -------------------------------------------------------------------------- */
export function EventsFundraisersAdminTab({
  events,
  fundraisers,
  onDeleteEvent,
  onDeleteFundraiser,
}: {
  events: SocialEvent[];
  fundraisers: FundraiserItem[];
  onDeleteEvent?: (ev: SocialEvent) => Promise<void>;
  onDeleteFundraiser?: (item: FundraiserItem) => Promise<void>;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [subTab, setSubTab] = useState<'events' | 'fundraisers'>('events');
  const [busyId, setBusyId] = useState<string | null>(null);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('events')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'events'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {isBn ? 'ইভেন্ট' : 'Events'} ({events.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fundraisers')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'fundraisers'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>
              {isBn ? 'ফান্ডরেইজার ও রক্তদান' : 'Fundraisers & Aid'} ({fundraisers.length})
            </span>
          </button>
        </div>
      </div>

      {subTab === 'events' ? (
        events.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            {isBn ? 'কোনো ইভেন্ট পাওয়া যায়নি।' : 'No events created yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {events.map((ev) => (
              <div key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-slate-100">{ev.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {ev.creatorName} · {ev.category} · {ev.visibility} · {ev.goingIds.length} going
                  </p>
                </div>
                {onDeleteEvent && (
                  <button
                    type="button"
                    disabled={busyId === ev.id}
                    onClick={async () => {
                      setBusyId(ev.id);
                      try {
                        await onDeleteEvent(ev);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'মুছুন' : 'Delete'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : fundraisers.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">
          {isBn ? 'কোনো ফান্ডরেইজার নেই।' : 'No fundraisers created yet.'}
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {fundraisers.map((f) => (
            <div key={f.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-slate-100">{f.title}</p>
                <p className="text-slate-500 dark:text-slate-400">
                  {f.creatorName} · {f.category} · ৳{f.raisedAmount} / ৳{f.targetAmount} ({f.supportersCount}{' '}
                  supporters)
                </p>
              </div>
              {onDeleteFundraiser && (
                <button
                  type="button"
                  disabled={busyId === f.id}
                  onClick={async () => {
                    setBusyId(f.id);
                    try {
                      await onDeleteFundraiser(f);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isBn ? 'মুছুন' : 'Delete'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Messenger Controls                                                      */
/* -------------------------------------------------------------------------- */
export function MessengerControlsTab({
  onStatusMessage,
  onErrorMessage,
}: {
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [config, setConfig] = useState<MessengerControlsConfig>(DEFAULT_MESSENGER_CONFIG);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'messenger'))
      .then((snap) => {
        if (snap.exists()) {
          setConfig({ ...DEFAULT_MESSENGER_CONFIG, ...snap.data(), updatedAtMs: tsToMs(snap.data().updatedAt) });
        }
      })
      .catch(() => {});
  }, []);

  const toggles: { key: keyof MessengerControlsConfig; label: string; desc: string }[] = [
    { key: 'voiceCallsEnabled', label: 'Voice Calls', desc: 'Allow audio calling inside chats' },
    { key: 'videoCallsEnabled', label: 'Video Calls', desc: 'Allow video calling inside chats' },
    { key: 'groupChatsEnabled', label: 'Group Chats', desc: 'Allow multi-user chat threads' },
    { key: 'voiceMessagesEnabled', label: 'Voice Messages', desc: 'Allow sending recorded voice notes' },
    { key: 'fileAttachmentsEnabled', label: 'File Attachments', desc: 'Allow images & files in chat' },
    { key: 'disappearingMessagesEnabled', label: 'Disappearing Messages', desc: 'Enable auto-expiring timers' },
    { key: 'vanishModeEnabled', label: 'Vanish Mode', desc: 'Enable ephemeral chat sessions' },
    { key: 'e2eEncryptionLabel', label: 'E2E Encryption Notice', desc: 'Display encrypted chat indicator' },
    { key: 'messageRequestsEnabled', label: 'Message Requests', desc: 'Filter messages from non-friends' },
    { key: 'pollsEnabled', label: 'Chat Polls', desc: 'Allow quick polls inside conversations' },
    { key: 'locationSharingEnabled', label: 'Location Sharing', desc: 'Allow location pins inside chats' },
  ];

  const handleSave = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'messenger'), {
        ...config,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'মেসেঞ্জার কন্ট্রোল সংরক্ষিত হয়েছে।' : 'Messenger controls saved live.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save Messenger controls.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-violet-600" />
            <span>{isBn ? 'মেসেঞ্জার কন্ট্রোলস' : 'Messenger Controls'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Toggle messaging features and attachment limits platform-wide.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSave}
          className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isBn ? 'সংরক্ষণ' : 'Save Controls'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {toggles.map((t) => (
          <label
            key={t.key}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{t.label}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config[t.key])}
              onChange={(e) => setConfig((prev) => ({ ...prev, [t.key]: e.target.checked }))}
              className="w-4 h-4 rounded text-blue-600"
            />
          </label>
        ))}
      </div>

      <div className="max-w-xs text-xs">
        <label className="font-semibold text-slate-700 dark:text-slate-300">
          Max Attachment Size (MB)
        </label>
        <input
          type="number"
          min={1}
          max={100}
          value={config.maxAttachmentMb}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, maxAttachmentMb: Math.max(1, Number(e.target.value) || 1) }))
          }
          className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Broadcast & Global Site Banner                                          */
/* -------------------------------------------------------------------------- */
export function BroadcastBannerTab({
  currentUser,
  onStatusMessage,
  onErrorMessage,
}: {
  currentUser: UserProfile;
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [banner, setBanner] = useState<SiteBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<BroadcastItem['audience']>('all');
  const [channel, setChannel] = useState<BroadcastItem['channel']>('both');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'banner'))
      .then((snap) => {
        if (snap.exists()) {
          setBanner({ ...DEFAULT_BANNER_CONFIG, ...snap.data(), updatedAtMs: tsToMs(snap.data().updatedAt) });
        }
      })
      .catch(() => {});

    const q = query(collection(db, 'broadcasts'), orderBy('createdAt', 'desc'), limit(25));
    return onSnapshot(q, (snap) => {
      setBroadcasts(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            message: String(data.message || ''),
            audience: (data.audience as BroadcastItem['audience']) || 'all',
            channel: (data.channel as BroadcastItem['channel']) || 'both',
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || ''),
            createdAtMs: tsToMs(data.createdAt),
          };
        }),
      );
    });
  }, []);

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'banner'), {
        ...banner,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'সাইট ব্যানার আপডেট হয়েছে।' : 'Site-wide banner updated live.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save banner.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setBusy(true);
    try {
      const id = `bc_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'broadcasts', id), {
        title: title.trim().slice(0, 140),
        message: message.trim().slice(0, 1200),
        audience,
        channel,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        createdAt: serverTimestamp(),
      });
      if (channel === 'banner' || channel === 'both') {
        await setDoc(doc(db, 'siteConfig', 'banner'), {
          enabled: true,
          title: title.trim().slice(0, 120),
          message: message.trim().slice(0, 400),
          type: 'info',
          ctaLabel: '',
          ctaUrl: '',
          dismissible: true,
          updatedAt: serverTimestamp(),
        });
      }
      setTitle('');
      setMessage('');
      onStatusMessage(isBn ? 'ব্রডকাস্ট পাঠানো হয়েছে।' : 'Broadcast published successfully.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to send broadcast.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Site Banner */}
      <form
        onSubmit={handleSaveBanner}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-500" />
            <span>{isBn ? 'গ্লোবাল অ্যানাউন্সমেন্ট ব্যানার' : 'Global Announcement Banner'}</span>
          </h3>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => setBanner((b) => ({ ...b, enabled: e.target.checked }))}
              className="w-4 h-4 rounded text-blue-600"
            />
            <span>{banner.enabled ? (isBn ? 'চালু' : 'Active') : isBn ? 'বন্ধ' : 'Off'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            value={banner.title}
            onChange={(e) => setBanner((b) => ({ ...b, title: e.target.value }))}
            placeholder="Banner title"
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
          <select
            value={banner.type}
            onChange={(e) =>
              setBanner((b) => ({ ...b, type: e.target.value as SiteBannerConfig['type'] }))
            }
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          >
            <option value="info">Info (Blue)</option>
            <option value="success">Success (Green)</option>
            <option value="warning">Warning (Amber)</option>
            <option value="urgent">Urgent (Red)</option>
          </select>
          <textarea
            rows={2}
            value={banner.message}
            onChange={(e) => setBanner((b) => ({ ...b, message: e.target.value }))}
            placeholder="Banner message shown at top of the website..."
            className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
          />
          <input
            type="text"
            value={banner.ctaLabel || ''}
            onChange={(e) => setBanner((b) => ({ ...b, ctaLabel: e.target.value }))}
            placeholder="Optional button label (e.g., Learn More)"
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
          <input
            type="text"
            value={banner.ctaUrl || ''}
            onChange={(e) => setBanner((b) => ({ ...b, ctaUrl: e.target.value }))}
            placeholder="Optional link (/events or https://...)"
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isBn ? 'ব্যানার সংরক্ষণ' : 'Save Banner'}</span>
        </button>
      </form>

      {/* Broadcast Composer */}
      <form
        onSubmit={handleSendBroadcast}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
      >
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-600" />
          <span>{isBn ? 'ব্রডকাস্ট নোটিফিকেশন পাঠান' : 'Send Broadcast Campaign'}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Broadcast headline"
            className="sm:col-span-2 min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your announcement message..."
            className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
          />
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as BroadcastItem['audience'])}
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          >
            <option value="all">All Users</option>
            <option value="verified">Verified Only</option>
            <option value="creators">Creators Only</option>
            <option value="admins">Admins Only</option>
          </select>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as BroadcastItem['channel'])}
            className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          >
            <option value="both">Notification + Top Banner</option>
            <option value="notification">Broadcast Log Only</option>
            <option value="banner">Top Banner Only</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-[38px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isBn ? 'ব্রডকাস্ট পাঠান' : 'Send Broadcast'}</span>
        </button>
      </form>

      {/* History */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
          {isBn ? 'পূর্ববর্তী ব্রডকাস্ট' : 'Broadcast History'} ({broadcasts.length})
        </h4>
        {broadcasts.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No broadcasts sent yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {broadcasts.map((bc) => (
              <div key={bc.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{bc.title}</p>
                  <p className="text-slate-600 dark:text-slate-300">{bc.message}</p>
                  <p className="text-[11px] text-slate-400">
                    {bc.audience} · {bc.channel} · {bc.authorName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDoc(doc(db, 'broadcasts', bc.id)).catch(() => {})}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Roles & Permissions Matrix                                              */
/* -------------------------------------------------------------------------- */
export function RolesPermissionsTab({
  onStatusMessage,
  onErrorMessage,
}: {
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [config, setConfig] = useState<RolePermissionsConfig>(DEFAULT_ROLE_PERMISSIONS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'rolePermissions'))
      .then((snap) => {
        if (snap.exists() && Array.isArray(snap.data().roles)) {
          setConfig({ roles: snap.data().roles as RolePermissionItem[], updatedAtMs: tsToMs(snap.data().updatedAt) });
        }
      })
      .catch(() => {});
  }, []);

  const cols: { key: keyof Omit<RolePermissionItem, 'role'>; label: string }[] = [
    { key: 'canManageFeatures', label: 'Features' },
    { key: 'canModerateContent', label: 'Moderate' },
    { key: 'canManageUsers', label: 'Users' },
    { key: 'canApproveMonetization', label: 'Monetization' },
    { key: 'canSendBroadcasts', label: 'Broadcast' },
    { key: 'canManageAds', label: 'Ads' },
    { key: 'canViewAnalytics', label: 'Analytics' },
  ];

  const handleToggle = (roleIdx: number, key: keyof Omit<RolePermissionItem, 'role'>) => {
    setConfig((prev) => ({
      ...prev,
      roles: prev.roles.map((r, i) => (i === roleIdx ? { ...r, [key]: !r[key] } : r)),
    }));
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'rolePermissions'), {
        roles: config.roles,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'রোল পারমিশন সংরক্ষিত হয়েছে।' : 'Role permissions saved.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save roles.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4 overflow-x-auto">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-600" />
          <span>{isBn ? 'রোল ও পারমিশন ম্যাট্রিক্স' : 'Roles & Permissions Matrix'}</span>
        </h3>
        <button
          type="button"
          disabled={busy}
          onClick={handleSave}
          className="min-h-[36px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isBn ? 'সংরক্ষণ' : 'Save Matrix'}</span>
        </button>
      </div>
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <th className="text-left py-2 pr-3">Role</th>
            {cols.map((c) => (
              <th key={c.key} className="py-2 px-2 text-center whitespace-nowrap">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {config.roles.map((r, idx) => (
            <tr key={r.role}>
              <td className="py-2.5 pr-3 font-bold uppercase text-slate-900 dark:text-slate-100">
                {r.role}
              </td>
              {cols.map((c) => (
                <td key={c.key} className="py-2.5 px-2 text-center">
                  <input
                    type="checkbox"
                    disabled={r.role === 'admin'}
                    checked={Boolean(r[c.key])}
                    onChange={() => handleToggle(idx, c.key)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Site Settings (Maintenance Mode, Registration, SEO, Branding)           */
/* -------------------------------------------------------------------------- */
export function SiteSettingsTab({
  onStatusMessage,
  onErrorMessage,
}: {
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [config, setConfig] = useState<SiteGeneralConfig>(DEFAULT_GENERAL_CONFIG);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'general'))
      .then((snap) => {
        if (snap.exists()) {
          setConfig({ ...DEFAULT_GENERAL_CONFIG, ...snap.data(), updatedAtMs: tsToMs(snap.data().updatedAt) });
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'general'), {
        ...config,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'সাইট সেটিংস সংরক্ষিত হয়েছে।' : 'Site settings updated live.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-blue-600" />
          <span>{isBn ? 'সাইট সেটিংস ও মেইনটেন্যান্স মোড' : 'Site Settings & Maintenance Mode'}</span>
        </h3>
        <button
          type="submit"
          disabled={busy}
          className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isBn ? 'সংরক্ষণ' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-semibold">Site Name</label>
          <input
            type="text"
            value={config.siteName}
            onChange={(e) => setConfig((c) => ({ ...c, siteName: e.target.value }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Default Language</label>
          <select
            value={config.defaultLanguage}
            onChange={(e) =>
              setConfig((c) => ({ ...c, defaultLanguage: e.target.value === 'bn' ? 'bn' : 'en' }))
            }
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          >
            <option value="en">English (Global Default)</option>
            <option value="bn">Bengali (বাংলা)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="font-semibold">Tagline</label>
          <input
            type="text"
            value={config.tagline}
            onChange={(e) => setConfig((c) => ({ ...c, tagline: e.target.value }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Custom Logo URL (optional)</label>
          <input
            type="text"
            value={config.logoUrl}
            onChange={(e) => setConfig((c) => ({ ...c, logoUrl: e.target.value }))}
            placeholder="https://..."
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Minimum Age Limit</label>
          <input
            type="number"
            min={10}
            max={25}
            value={config.minAgeLimit}
            onChange={(e) => setConfig((c) => ({ ...c, minAgeLimit: Number(e.target.value) || 13 }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">SEO Title</label>
          <input
            type="text"
            value={config.seoTitle}
            onChange={(e) => setConfig((c) => ({ ...c, seoTitle: e.target.value }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">SEO Description</label>
          <input
            type="text"
            value={config.seoDescription}
            onChange={(e) => setConfig((c) => ({ ...c, seoDescription: e.target.value }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <label className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 p-3 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300">Maintenance Mode</p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400">
              Pause site access for non-admin users immediately.
            </p>
          </div>
          <input
            type="checkbox"
            checked={config.maintenanceMode}
            onChange={(e) => setConfig((c) => ({ ...c, maintenanceMode: e.target.checked }))}
            className="w-4 h-4 rounded text-amber-600"
          />
        </label>
        <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              New User Registration
            </p>
            <p className="text-[11px] text-slate-500">Allow new accounts to sign up.</p>
          </div>
          <input
            type="checkbox"
            checked={config.registrationEnabled}
            onChange={(e) => setConfig((c) => ({ ...c, registrationEnabled: e.target.checked }))}
            className="w-4 h-4 rounded text-blue-600"
          />
        </label>
      </div>

      {config.maintenanceMode && (
        <div className="text-xs">
          <label className="font-semibold">Maintenance Message</label>
          <textarea
            rows={2}
            value={config.maintenanceMessage}
            onChange={(e) => setConfig((c) => ({ ...c, maintenanceMessage: e.target.value }))}
            className="mt-1 w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
          />
        </div>
      )}
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Language Manager                                                        */
/* -------------------------------------------------------------------------- */
export function LanguageManagerTab({
  onStatusMessage,
  onErrorMessage,
}: {
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language, setLanguage } = useLanguage();
  const isBn = language === 'bn';
  const [entries, setEntries] = useState<{ key: string; en: string; bn: string }[]>([
    { key: 'brand_name', en: 'Bondhumela', bn: 'বন্ধুমেলা' },
    { key: 'feed_title', en: 'Home Feed', bn: 'হোম ফিড' },
    { key: 'shorts_title', en: 'Shorts', bn: 'শর্টস' },
    { key: 'marketplace_title', en: 'Marketplace', bn: 'মার্কেটপ্লেস' },
  ]);
  const [newKey, setNewKey] = useState('');
  const [newEn, setNewEn] = useState('');
  const [newBn, setNewBn] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'translations'))
      .then((snap) => {
        if (snap.exists() && Array.isArray(snap.data().entries)) {
          setEntries(snap.data().entries as { key: string; en: string; bn: string }[]);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'translations'), {
        entries,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'অনুবাদ সংরক্ষিত হয়েছে।' : 'Translations saved to Firestore.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save translations.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-600" />
          <span>{isBn ? 'ভাষা ও অনুবাদ ম্যানেজার' : 'Language Manager (EN / BN)'}</span>
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(isBn ? 'en' : 'bn')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
          >
            {isBn ? 'Switch to English' : 'বাংলায় দেখুন'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
          >
            {isBn ? 'সংরক্ষণ' : 'Save'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
        <input
          type="text"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder="key_name"
          className="min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
        />
        <input
          type="text"
          value={newEn}
          onChange={(e) => setNewEn(e.target.value)}
          placeholder="English label"
          className="min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
        />
        <input
          type="text"
          value={newBn}
          onChange={(e) => setNewBn(e.target.value)}
          placeholder="বাংলা টেক্সট"
          className="min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
        />
        <button
          type="button"
          onClick={() => {
            if (!newKey.trim()) return;
            setEntries((prev) => [...prev, { key: newKey.trim(), en: newEn.trim(), bn: newBn.trim() }]);
            setNewKey('');
            setNewEn('');
            setNewBn('');
          }}
          className="min-h-[36px] rounded-xl bg-indigo-600 text-white font-semibold"
        >
          + Add String
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {entries.map((entry, idx) => (
          <div key={`${entry.key}-${idx}`} className="py-2 grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
            <span className="font-mono text-slate-500 sm:col-span-2 truncate">{entry.key}</span>
            <input
              type="text"
              value={entry.en}
              onChange={(e) =>
                setEntries((prev) =>
                  prev.map((it, i) => (i === idx ? { ...it, en: e.target.value } : it)),
                )
              }
              className="sm:col-span-2 min-h-[32px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={entry.bn}
              onChange={(e) =>
                setEntries((prev) =>
                  prev.map((it, i) => (i === idx ? { ...it, bn: e.target.value } : it)),
                )
              }
              className="sm:col-span-2 min-h-[32px] px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="button"
              onClick={() => setEntries((prev) => prev.filter((_, i) => i !== idx))}
              className="text-rose-500 hover:underline justify-self-end"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Storage & Media Settings                                                */
/* -------------------------------------------------------------------------- */
export function StorageMediaTab({
  posts,
  shorts,
  onStatusMessage,
  onErrorMessage,
}: {
  posts: Post[];
  shorts: ShortVideo[];
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [config, setConfig] = useState<StorageMediaConfig>(DEFAULT_STORAGE_CONFIG);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'storage'))
      .then((snap) => {
        if (snap.exists()) {
          setConfig({ ...DEFAULT_STORAGE_CONFIG, ...snap.data(), updatedAtMs: tsToMs(snap.data().updatedAt) });
        }
      })
      .catch(() => {});
  }, []);

  const postsWithMedia = posts.filter((p) => Boolean(p.photoUrl)).length;

  const handleSave = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteConfig', 'storage'), {
        ...config,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'স্টোরেজ সেটিংস সংরক্ষিত হয়েছে।' : 'Storage limits saved.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save storage config.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-indigo-600" />
          <span>{isBn ? 'স্টোরেজ ও মিডিয়া কন্ট্রোল' : 'Storage & Media Controls'}</span>
        </h3>
        <button
          type="button"
          disabled={busy}
          onClick={handleSave}
          className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
        >
          Save Limits
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-slate-500">Posts with Media</p>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{postsWithMedia}</p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-slate-500">Shorts Videos</p>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{shorts.length}</p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-slate-500">Max Image MB</p>
          <p className="text-lg font-bold text-blue-600">{config.maxImageSizeMb} MB</p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-slate-500">Max Video MB</p>
          <p className="text-lg font-bold text-indigo-600">{config.maxVideoSizeMb} MB</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="font-semibold">Max Image Size (MB)</label>
          <input
            type="number"
            min={1}
            max={25}
            value={config.maxImageSizeMb}
            onChange={(e) => setConfig((c) => ({ ...c, maxImageSizeMb: Number(e.target.value) || 5 }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Max Video Size (MB)</label>
          <input
            type="number"
            min={5}
            max={500}
            value={config.maxVideoSizeMb}
            onChange={(e) => setConfig((c) => ({ ...c, maxVideoSizeMb: Number(e.target.value) || 50 }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Max Short Duration (sec)</label>
          <input
            type="number"
            min={15}
            max={300}
            value={config.maxShortDurationSec}
            onChange={(e) =>
              setConfig((c) => ({ ...c, maxShortDurationSec: Number(e.target.value) || 90 }))
            }
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold">
        <input
          type="checkbox"
          checked={config.compressionEnabled}
          onChange={(e) => setConfig((c) => ({ ...c, compressionEnabled: e.target.checked }))}
          className="w-4 h-4 rounded text-blue-600"
        />
        <span>Enable automatic client-side image compression before upload</span>
      </label>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Security Center & Full JSON Backup                                      */
/* -------------------------------------------------------------------------- */
export function SecurityCenterTab({
  features,
  users,
  posts,
  pages,
  groups,
  onStatusMessage,
  onErrorMessage,
}: {
  features: SiteFeature[];
  users: UserProfile[];
  posts: Post[];
  pages: Community[];
  groups: Community[];
  onStatusMessage: (m: string) => void;
  onErrorMessage: (m: string) => void;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [config, setConfig] = useState<SecurityCenterConfig>(DEFAULT_SECURITY_CONFIG);
  const [ipsText, setIpsText] = useState('');
  const [wordsText, setWordsText] = useState('spam, scam');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'siteConfig', 'security'))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SecurityCenterConfig>;
          setConfig({ ...DEFAULT_SECURITY_CONFIG, ...data, updatedAtMs: tsToMs(snap.data().updatedAt) });
          setIpsText((data.blockedIps || []).join('\n'));
          setWordsText((data.bannedWords || []).join(', '));
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setBusy(true);
    try {
      const blockedIps = ipsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const bannedWords = wordsText
        .split(/[\n,]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      await setDoc(doc(db, 'siteConfig', 'security'), {
        ...config,
        blockedIps,
        bannedWords,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(isBn ? 'নিরাপত্তা সেটিংস সংরক্ষিত হয়েছে।' : 'Security rules saved.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to save security rules.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      counts: {
        features: features.length,
        users: users.length,
        posts: posts.length,
        pages: pages.length,
        groups: groups.length,
      },
      features,
      securityConfig: config,
      users: users.map((u) => ({
        uid: u.uid,
        displayName: u.displayName,
        role: u.role,
        isVerified: u.isVerified,
        badgeType: u.badgeType,
        followersCount: u.followersCount,
        isBlocked: u.isBlocked,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bondhumela-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusMessage(isBn ? 'JSON ব্যাকআপ ডাউনলোড হয়েছে।' : 'Platform JSON backup downloaded.');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Shield className="w-4 h-4 text-rose-600" />
          <span>{isBn ? 'সিকিউরিটি সেন্টার ও ব্যাকআপ' : 'Security Center & Backup'}</span>
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
          >
            Save Rules
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-semibold">Blocked IP Addresses (one per line)</label>
          <textarea
            rows={4}
            value={ipsText}
            onChange={(e) => setIpsText(e.target.value)}
            placeholder="203.0.113.10"
            className="mt-1 w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 font-mono"
          />
        </div>
        <div>
          <label className="font-semibold">Banned / Spam Words (comma separated)</label>
          <textarea
            rows={4}
            value={wordsText}
            onChange={(e) => setWordsText(e.target.value)}
            className="mt-1 w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Max Posts / Hour</label>
          <input
            type="number"
            value={config.maxPostsPerHour}
            onChange={(e) => setConfig((c) => ({ ...c, maxPostsPerHour: Number(e.target.value) || 20 }))}
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
        <div>
          <label className="font-semibold">Max Reports Before Auto-Flag</label>
          <input
            type="number"
            value={config.maxReportsBeforeAutoFlag}
            onChange={(e) =>
              setConfig((c) => ({ ...c, maxReportsBeforeAutoFlag: Number(e.target.value) || 5 }))
            }
            className="mt-1 w-full min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={config.requireEmailVerification}
            onChange={(e) => setConfig((c) => ({ ...c, requireEmailVerification: e.target.checked }))}
            className="w-4 h-4 rounded text-blue-600"
          />
          <span>Require email verification</span>
        </label>
        <label className="flex items-center gap-2 font-semibold">
          <input
            type="checkbox"
            checked={config.autoBlockSuspiciousLinks}
            onChange={(e) => setConfig((c) => ({ ...c, autoBlockSuspiciousLinks: e.target.checked }))}
            className="w-4 h-4 rounded text-blue-600"
          />
          <span>Auto-flag suspicious phishing links</span>
        </label>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          IP blocks and rate limits are persisted centrally in Firestore (`siteConfig/security`). Enforce
          them at your edge/CDN layer if moving to high-scale production.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Visual Analytics Tab                                                   */
/* -------------------------------------------------------------------------- */
export function AnalyticsTab({
  users,
  posts,
  shorts,
  pages,
  groups,
  marketplaceItems,
  ads,
  events,
  fundraisers,
}: {
  users: UserProfile[];
  posts: Post[];
  shorts: ShortVideo[];
  pages: Community[];
  groups: Community[];
  marketplaceItems: MarketplaceItem[];
  ads: AdCampaign[];
  events: SocialEvent[];
  fundraisers: FundraiserItem[];
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const contentBreakdown = [
    { label: 'Posts', value: posts.length, color: 'bg-blue-500' },
    { label: 'Shorts', value: shorts.length, color: 'bg-rose-500' },
    { label: 'Pages', value: pages.length, color: 'bg-amber-500' },
    { label: 'Groups', value: groups.length, color: 'bg-emerald-500' },
    { label: 'Marketplace', value: marketplaceItems.length, color: 'bg-violet-500' },
    { label: 'Events', value: events.length, color: 'bg-cyan-500' },
    { label: 'Fundraisers', value: fundraisers.length, color: 'bg-pink-500' },
    { label: 'Ads', value: ads.length, color: 'bg-indigo-500' },
  ];
  const maxVal = Math.max(1, ...contentBreakdown.map((b) => b.value));

  const topPosts = [...posts]
    .map((p) => ({
      ...p,
      score:
        (p.likeCount || 0) +
        (p.loveCount || 0) +
        (p.hahaCount || 0) +
        (p.wowCount || 0) +
        (p.commentCount || 0) * 2,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const badgeBreakdown = {
    blue: users.filter((u) => u.isVerified && (!u.badgeType || u.badgeType === 'blue')).length,
    creator: users.filter((u) => u.badgeType === 'creator').length,
    short_creator: users.filter((u) => u.badgeType === 'short_creator').length,
    gaming: users.filter((u) => u.badgeType === 'gaming').length,
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-blue-600" />
          <span>{isBn ? 'প্ল্যাটফর্ম অ্যানালিটিক্স ও কনটেন্ট বিভাজন' : 'Platform Analytics & Content Breakdown'}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            {contentBreakdown.map((item) => (
              <div key={item.label} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                  <span className="tabular-nums text-slate-900 dark:text-slate-100">{item.value}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all`}
                    style={{ width: `${Math.max(4, Math.round((item.value / maxVal) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
              {isBn ? 'ভেরিফাইড ব্যাজ পরিসংখ্যান' : 'Verified Badge Distribution'}
            </h4>
            <div className="grid grid-cols-2 gap-2.5 tabular-nums text-xs">
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3">
                <p className="text-blue-700 dark:text-blue-300">Blue Verified</p>
                <p className="text-xl font-bold text-blue-800 dark:text-blue-200">{badgeBreakdown.blue}</p>
              </div>
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3">
                <p className="text-rose-700 dark:text-rose-300">Creator Badge</p>
                <p className="text-xl font-bold text-rose-800 dark:text-rose-200">{badgeBreakdown.creator}</p>
              </div>
              <div className="rounded-xl bg-violet-50 dark:bg-violet-950/40 p-3">
                <p className="text-violet-700 dark:text-violet-300">Short Creator</p>
                <p className="text-xl font-bold text-violet-800 dark:text-violet-200">
                  {badgeBreakdown.short_creator}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3">
                <p className="text-emerald-700 dark:text-emerald-300">Gaming Badge</p>
                <p className="text-xl font-bold text-emerald-800 dark:text-emerald-200">
                  {badgeBreakdown.gaming}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
          {isBn ? 'শীর্ষ এনগেজড পোস্টসমূহ' : 'Top Engaging Posts'}
        </h4>
        {topPosts.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No posts yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {topPosts.map((p, i) => (
              <div key={p.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    #{i + 1} · {p.authorName}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 truncate">{p.text || '(Media post)'}</p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold tabular-nums">
                  {p.score} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
