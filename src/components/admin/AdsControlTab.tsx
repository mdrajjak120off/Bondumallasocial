import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  DollarSign,
  Film,
  Gift,
  Layers,
  LayoutTemplate,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AdFormatConfig,
  AdFormatType,
  AdNetworkEvent,
  AdNetworkKey,
  AdNetworkSlot,
  AdPlacementKey,
  AdRenderType,
  AdsControlConfig,
  DEFAULT_ADS_CONTROL_CONFIG,
} from '../../types/social';
import { useLanguage } from '../../lib/i18n';
import {
  AD_FILL_DIAG_EVENT,
  AdFillStatus,
  AdPlacementDiagnostic,
  clearAdFillDiagnostics,
  readAdFillDiagnostics,
} from '../AdSlot';

interface AdsControlTabProps {
  config: AdsControlConfig;
  recentEvents?: AdNetworkEvent[];
  onSaveConfig: (next: Omit<AdsControlConfig, 'updatedAtMs'>) => Promise<void>;
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

type SubTab = 'networks' | 'placements' | 'post-rules' | 'rates';

const NETWORK_KEYS: AdNetworkKey[] = ['networkA', 'networkB', 'networkC'];
const PLACEMENT_META: Record<
  AdPlacementKey,
  { label: string; desc: string; format: AdFormatType }
> = {
  feedBanner: {
    label: 'Feed Banner (feedBanner)',
    desc: 'Banner slot shown inside eligible monetized posts and feed breaks.',
    format: 'banner',
  },
  sidebarBanner: {
    label: 'Sidebar Banner (sidebarBanner)',
    desc: 'Banner slot shown in the desktop right sidebar fallback card.',
    format: 'banner',
  },
  postVideo: {
    label: 'Post Video (postVideo)',
    desc: 'Video ad slot shown on every Nth eligible monetized post.',
    format: 'video',
  },
  shortsVideo: {
    label: 'Shorts Video (shortsVideo)',
    desc: 'Video ad placement inside monetized Shorts / Reels.',
    format: 'video',
  },
  rewardedModal: {
    label: 'Rewarded Modal (rewardedModal)',
    desc: 'Full-view rewarded video ad awarding configured completion credits.',
    format: 'rewarded',
  },
};

function cloneDraft(config: AdsControlConfig): Omit<AdsControlConfig, 'updatedAtMs'> {
  return {
    networks: {
      networkA: {
        ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA,
        ...config.networks.networkA,
        banner: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.banner,
          ...config.networks.networkA?.banner,
        },
        video: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.video,
          ...config.networks.networkA?.video,
        },
        rewarded: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkA.rewarded,
          ...config.networks.networkA?.rewarded,
        },
      },
      networkB: {
        ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB,
        ...config.networks.networkB,
        banner: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.banner,
          ...config.networks.networkB?.banner,
        },
        video: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.video,
          ...config.networks.networkB?.video,
        },
        rewarded: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkB.rewarded,
          ...config.networks.networkB?.rewarded,
        },
      },
      networkC: {
        ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC,
        ...config.networks.networkC,
        banner: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.banner,
          ...config.networks.networkC?.banner,
        },
        video: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.video,
          ...config.networks.networkC?.video,
        },
        rewarded: {
          ...DEFAULT_ADS_CONTROL_CONFIG.networks.networkC.rewarded,
          ...config.networks.networkC?.rewarded,
        },
      },
    },
    placements: {
      feedBanner: {
        ...DEFAULT_ADS_CONTROL_CONFIG.placements.feedBanner,
        ...config.placements?.feedBanner,
      },
      sidebarBanner: {
        ...DEFAULT_ADS_CONTROL_CONFIG.placements.sidebarBanner,
        ...config.placements?.sidebarBanner,
      },
      postVideo: {
        ...DEFAULT_ADS_CONTROL_CONFIG.placements.postVideo,
        ...config.placements?.postVideo,
      },
      shortsVideo: {
        ...DEFAULT_ADS_CONTROL_CONFIG.placements.shortsVideo,
        ...config.placements?.shortsVideo,
      },
      rewardedModal: {
        ...DEFAULT_ADS_CONTROL_CONFIG.placements.rewardedModal,
        ...config.placements?.rewardedModal,
      },
    },
    monetizedPostRules: {
      ...DEFAULT_ADS_CONTROL_CONFIG.monetizedPostRules,
      ...config.monetizedPostRules,
    },
    ratesAndRewards: {
      ...DEFAULT_ADS_CONTROL_CONFIG.ratesAndRewards,
      ...config.ratesAndRewards,
    },
  };
}

export function AdsControlTab({
  config,
  recentEvents = [],
  onSaveConfig,
  onStatusMessage,
  onErrorMessage,
}: AdsControlTabProps) {
  const { t, formatNumber, formatTime } = useLanguage();
  const [subTab, setSubTab] = useState<SubTab>('networks');
  const [selectedNet, setSelectedNet] = useState<AdNetworkKey>('networkA');
  const [draft, setDraft] = useState<Omit<AdsControlConfig, 'updatedAtMs'>>(() =>
    cloneDraft(config),
  );
  const [saving, setSaving] = useState(false);
  const [fillDiags, setFillDiags] = useState<
    Partial<Record<AdPlacementKey, AdPlacementDiagnostic>>
  >(() => readAdFillDiagnostics());

  useEffect(() => {
    setDraft(cloneDraft(config));
  }, [config]);

  useEffect(() => {
    const syncDiags = () => setFillDiags(readAdFillDiagnostics());
    window.addEventListener(AD_FILL_DIAG_EVENT, syncDiags);
    window.addEventListener('storage', syncDiags);
    return () => {
      window.removeEventListener(AD_FILL_DIAG_EVENT, syncDiags);
      window.removeEventListener('storage', syncDiags);
    };
  }, []);

  const renderFillBadge = (diag?: AdPlacementDiagnostic) => {
    const status: AdFillStatus | 'pending' = diag?.status || 'pending';
    const cls =
      status === 'filled'
        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
        : status === 'fallback'
          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
          : status === 'no_fill'
            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
            : status === 'blocked'
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400';
    const label =
      status === 'filled'
        ? t('adFillFilled')
        : status === 'fallback'
          ? t('adFillFallback')
          : status === 'no_fill'
            ? t('adFillNoFill')
            : status === 'blocked'
              ? t('adFillBlocked')
              : t('adFillPending');
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold font-mono ${cls}`}
        title={diag?.reason ? `${diag.networkName} (${diag.reason})` : diag?.networkName || ''}
      >
        <span>{label}</span>
        {diag?.networkName && <span className="font-sans font-semibold opacity-80">· {diag.networkName}</span>}
      </span>
    );
  };

  const updateNetwork = (
    key: AdNetworkKey,
    patch: Partial<Omit<AdNetworkSlot, 'banner' | 'video' | 'rewarded'>>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      networks: {
        ...prev.networks,
        [key]: { ...prev.networks[key], ...patch },
      },
    }));
  };

  const updateFormat = (
    key: AdNetworkKey,
    format: AdFormatType,
    patch: Partial<AdFormatConfig>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      networks: {
        ...prev.networks,
        [key]: {
          ...prev.networks[key],
          [format]: { ...prev.networks[key][format], ...patch },
        },
      },
    }));
  };

  const movePlacementChain = (
    placement: AdPlacementKey,
    idx: number,
    direction: -1 | 1,
  ) => {
    setDraft((prev) => {
      const chain = [...prev.placements[placement].fallbackChain];
      const nextIdx = idx + direction;
      if (nextIdx < 0 || nextIdx >= chain.length) return prev;
      const tmp = chain[idx];
      chain[idx] = chain[nextIdx];
      chain[nextIdx] = tmp;
      return {
        ...prev,
        placements: {
          ...prev.placements,
          [placement]: {
            ...prev.placements[placement],
            fallbackChain: chain,
          },
        },
      };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const sanitized: Omit<AdsControlConfig, 'updatedAtMs'> = {
        ...draft,
        monetizedPostRules: {
          ...draft.monetizedPostRules,
          videoAdEveryNPosts: Math.max(
            1,
            Math.min(20, Math.round(Number(draft.monetizedPostRules.videoAdEveryNPosts) || 3)),
          ),
          maxAdsPerFeedSession: Math.max(
            1,
            Math.min(100, Math.round(Number(draft.monetizedPostRules.maxAdsPerFeedSession) || 12)),
          ),
          maxBannerAdsPerUserPerHour: Math.max(
            1,
            Math.min(
              200,
              Math.round(Number(draft.monetizedPostRules.maxBannerAdsPerUserPerHour) || 20),
            ),
          ),
          maxVideoAdsPerUserPerHour: Math.max(
            1,
            Math.min(
              100,
              Math.round(Number(draft.monetizedPostRules.maxVideoAdsPerUserPerHour) || 10),
            ),
          ),
        },
        ratesAndRewards: {
          bannerViewRate: Math.max(
            0,
            Math.min(50, Number(draft.ratesAndRewards.bannerViewRate) || 0),
          ),
          videoViewRate: Math.max(
            0,
            Math.min(50, Number(draft.ratesAndRewards.videoViewRate) || 0),
          ),
          rewardedViewCredit: Math.max(
            0,
            Math.min(10, Number(draft.ratesAndRewards.rewardedViewCredit) || 0),
          ),
          dedupCooldownSeconds: Math.max(
            5,
            Math.min(86400, Math.round(Number(draft.ratesAndRewards.dedupCooldownSeconds) || 60)),
          ),
          rewardedCooldownSeconds: Math.max(
            10,
            Math.min(
              86400,
              Math.round(Number(draft.ratesAndRewards.rewardedCooldownSeconds) || 120),
            ),
          ),
          maxRewardedPerDay: Math.max(
            0,
            Math.min(50, Math.round(Number(draft.ratesAndRewards.maxRewardedPerDay) || 5)),
          ),
        },
      };
      await onSaveConfig(sanitized);
      onStatusMessage(t('adsControlSavedToast'));
    } catch {
      onErrorMessage(t('adsControlSaveError'));
    } finally {
      setSaving(false);
    }
  };

  const activeNet = draft.networks[selectedNet];

  const renderFormatEditor = (format: AdFormatType, title: string, icon: React.ReactNode) => {
    const fmt = activeNet[format];
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            {icon}
            <h5 className="text-xs font-bold">{title}</h5>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={fmt.enabled}
              onChange={(e) => updateFormat(selectedNet, format, { enabled: e.target.checked })}
              className="w-4 h-4 accent-emerald-600"
            />
            <span>
              {fmt.enabled ? t('adsControlNetworkEnabled') : t('adsControlNetworkDisabled')}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t('adsControlRenderTypeLabel')}
            </label>
            <select
              value={fmt.renderType}
              onChange={(e) =>
                updateFormat(selectedNet, format, {
                  renderType: e.target.value as AdRenderType,
                })
              }
              className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="iframe">Iframe URL (Sandboxed)</option>
              <option value="script">Script / HTML Tag (Sandboxed srcDoc)</option>
              <option value="video_url">Direct Video URL (MP4 / WebM)</option>
              <option value="direct_url">Direct Banner Image / Link</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t('adsControlClickUrlLabel')}
            </label>
            <input
              type="url"
              value={fmt.clickUrl}
              onChange={(e) => updateFormat(selectedNet, format, { clickUrl: e.target.value })}
              placeholder="https://example.com"
              className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            {t('adsControlCodeOrUrlLabel')}
          </label>
          <textarea
            rows={fmt.renderType === 'script' ? 3 : 2}
            value={fmt.codeOrUrl}
            onChange={(e) => updateFormat(selectedNet, format, { codeOrUrl: e.target.value })}
            placeholder={
              fmt.renderType === 'script'
                ? '<script src="https://..."></script>'
                : fmt.renderType === 'iframe'
                  ? 'https://ad-network.example/banner'
                  : fmt.renderType === 'video_url'
                    ? 'https://cdn.example.com/ad-video.mp4'
                    : 'https://cdn.example.com/banner.jpg'
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Creative Title
            </label>
            <input
              type="text"
              maxLength={80}
              value={fmt.title}
              onChange={(e) => updateFormat(selectedNet, format, { title: e.target.value })}
              className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              CTA Button Text
            </label>
            <input
              type="text"
              maxLength={30}
              value={fmt.ctaLabel}
              onChange={(e) => updateFormat(selectedNet, format, { ctaLabel: e.target.value })}
              className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          {format === 'video' && (
            <div className="sm:col-span-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
              {t('adVideoOnlyNotice')}
            </div>
          )}
          {(format === 'video' || format === 'rewarded') && (
            <>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t('adsControlSkipAfterLabel')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={fmt.skipAfterSeconds}
                  onChange={(e) =>
                    updateFormat(selectedNet, format, {
                      skipAfterSeconds: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t('adsControlCompletionSecLabel')}
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={fmt.completionSeconds}
                  onChange={(e) =>
                    updateFormat(selectedNet, format, {
                      completionSeconds: Math.max(5, Math.min(120, Number(e.target.value) || 15)),
                    })
                  }
                  className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600" />
              <span>{t('adsControlTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
              {t('adsControlDesc')}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1.5 shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? t('submittingLabel') : t('adsControlSaveBtn')}</span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(
            [
              { id: 'networks', label: t('adsControlSubNetworks'), icon: Radio },
              { id: 'placements', label: t('adsControlSubPlacements'), icon: Layers },
              { id: 'post-rules', label: t('adsControlSubPostRules'), icon: SlidersHorizontal },
              { id: 'rates', label: t('adsControlSubRates'), icon: DollarSign },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  subTab === item.id
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab 1: Networks */}
      {subTab === 'networks' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {NETWORK_KEYS.map((key) => {
              const net = draft.networks[key];
              const isSelected = selectedNet === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedNet(key)}
                  className={`text-left rounded-xl border p-3.5 space-y-1.5 transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {key}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        net.enabled
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {net.enabled ? t('adsControlNetworkEnabled') : t('adsControlNetworkDisabled')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{net.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {t('adsControlPriorityLabel')}: #{formatNumber(net.priority)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Network Name ({selectedNet})
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={activeNet.name}
                  onChange={(e) => updateNetwork(selectedNet, { name: e.target.value })}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('adsControlPriorityLabel')} (1–3)
                </label>
                <select
                  value={activeNet.priority}
                  onChange={(e) =>
                    updateNetwork(selectedNet, { priority: Number(e.target.value) || 1 })
                  }
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value={1}>1 (Primary)</option>
                  <option value={2}>2 (Secondary Fallback)</option>
                  <option value={3}>3 (Tertiary Fallback)</option>
                </select>
              </div>
              <label className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {activeNet.enabled
                    ? t('adsControlNetworkEnabled')
                    : t('adsControlNetworkDisabled')}
                </span>
                <input
                  type="checkbox"
                  checked={activeNet.enabled}
                  onChange={(e) => updateNetwork(selectedNet, { enabled: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>

            <div className="space-y-3">
              {renderFormatEditor(
                'banner',
                t('adsControlBannerFormat'),
                <LayoutTemplate className="w-4 h-4 text-blue-600" />,
              )}
              {renderFormatEditor(
                'video',
                t('adsControlVideoFormat'),
                <Film className="w-4 h-4 text-indigo-600" />,
              )}
              {renderFormatEditor(
                'rewarded',
                t('adsControlRewardedFormat'),
                <Gift className="w-4 h-4 text-emerald-600" />,
              )}
            </div>

            <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800 px-3.5 py-2.5 flex items-start gap-2 text-xs text-blue-800 dark:text-blue-200">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                All iframe URLs and script snippets are isolated in sandboxed iframes without
                same-origin privileges so third-party creatives cannot access user sessions or break
                the feed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Placements */}
      {subTab === 'placements' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
          {/* Last Fill Status Diagnostics Summary */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0e1a2b] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('adFillStatusLabel')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFillDiags(readAdFillDiagnostics())}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t('adDiagRefreshBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAdFillDiagnostics();
                    setFillDiags({});
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t('adDiagClearBtn')}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {(['feedBanner', 'sidebarBanner', 'postVideo', 'rewardedModal'] as AdPlacementKey[]).map(
                (pKey) => (
                  <div
                    key={pKey}
                    className="rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 flex flex-col gap-1"
                  >
                    <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                      {pKey}
                    </span>
                    <div>{renderFillBadge(fillDiags[pKey])}</div>
                  </div>
                ),
              )}
            </div>
          </div>

          {(Object.keys(PLACEMENT_META) as AdPlacementKey[]).map((placementKey) => {
            const meta = PLACEMENT_META[placementKey];
            const rule = draft.placements[placementKey];
            const diag = fillDiags[placementKey];
            return (
              <div
                key={placementKey}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {meta.label}
                      </h4>
                      {renderFillBadge(diag)}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {meta.desc}
                      {diag?.updatedAtMs ? ` · ${formatTime(diag.updatedAtMs)}` : ''}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          placements: {
                            ...prev.placements,
                            [placementKey]: { ...rule, enabled: e.target.checked },
                          },
                        }))
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span>
                      {rule.enabled
                        ? t('adsControlNetworkEnabled')
                        : t('adsControlNetworkDisabled')}
                    </span>
                  </label>
                </div>

                <div className="space-y-1.5">
                  {rule.fallbackChain.map((netKey, idx) => {
                    const net = draft.networks[netKey];
                    return (
                      <div
                        key={netKey}
                        className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {net.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">({netKey})</span>
                          {!net.enabled && (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              (Disabled)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePlacementChain(placementKey, idx, -1)}
                            aria-label={t('adsControlMoveUp')}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === rule.fallbackChain.length - 1}
                            onClick={() => movePlacementChain(placementKey, idx, 1)}
                            aria-label={t('adsControlMoveDown')}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rule.fallbackToNextOnError}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        placements: {
                          ...prev.placements,
                          [placementKey]: { ...rule, fallbackToNextOnError: e.target.checked },
                        },
                      }))
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>{t('adsControlFallbackOnError')}</span>
                </label>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 3: Monetized Post Rules */}
      {subTab === 'post-rules' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 cursor-pointer">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('adsControlBannerOnMonetized')}
              </span>
              <input
                type="checkbox"
                checked={draft.monetizedPostRules.bannerEnabledOnMonetizedPosts}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      bannerEnabledOnMonetizedPosts: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 cursor-pointer">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('adsControlVideoOnMonetized')}
              </span>
              <input
                type="checkbox"
                checked={draft.monetizedPostRules.videoEnabledOnMonetizedPosts}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      videoEnabledOnMonetizedPosts: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 cursor-pointer">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('adsControlRequireMediaLabel')}
              </span>
              <input
                type="checkbox"
                checked={draft.monetizedPostRules.requireMediaForVideoAd}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      requireMediaForVideoAd: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-blue-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlVideoEveryNLabel')}
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.monetizedPostRules.videoAdEveryNPosts}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      videoAdEveryNPosts: Number(e.target.value) || 1,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlMaxSessionLabel')}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={draft.monetizedPostRules.maxAdsPerFeedSession}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      maxAdsPerFeedSession: Number(e.target.value) || 1,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlMaxBannerHourLabel')}
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={draft.monetizedPostRules.maxBannerAdsPerUserPerHour}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      maxBannerAdsPerUserPerHour: Number(e.target.value) || 1,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlMaxVideoHourLabel')}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={draft.monetizedPostRules.maxVideoAdsPerUserPerHour}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monetizedPostRules: {
                      ...prev.monetizedPostRules,
                      maxVideoAdsPerUserPerHour: Number(e.target.value) || 1,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            These rules apply strictly to posts authored by users or pages with{' '}
            <code className="font-mono text-blue-600 dark:text-blue-400">
              monetizationStatus === &apos;approved&apos;
            </code>
            . Non-monetized accounts keep standard feed/sidebar placements only.
          </p>
        </div>
      )}

      {/* Sub-tab 4: Rates & Rewards */}
      {subTab === 'rates' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlBannerRateLabel')}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={50}
                value={draft.ratesAndRewards.bannerViewRate}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      bannerViewRate: Number(e.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlVideoRateLabel')}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={50}
                value={draft.ratesAndRewards.videoViewRate}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      videoViewRate: Number(e.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlRewardCreditLabel')}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={draft.ratesAndRewards.rewardedViewCredit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      rewardedViewCredit: Number(e.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlDedupCooldownLabel')}
              </label>
              <input
                type="number"
                min={5}
                max={86400}
                value={draft.ratesAndRewards.dedupCooldownSeconds}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      dedupCooldownSeconds: Number(e.target.value) || 60,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlRewardCooldownLabel')}
              </label>
              <input
                type="number"
                min={10}
                max={86400}
                value={draft.ratesAndRewards.rewardedCooldownSeconds}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      rewardedCooldownSeconds: Number(e.target.value) || 120,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('adsControlMaxRewardDayLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={draft.ratesAndRewards.maxRewardedPerDay}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    ratesAndRewards: {
                      ...prev.ratesAndRewards,
                      maxRewardedPerDay: Number(e.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('adsControlRecentEventsTitle')} ({formatNumber(recentEvents.length)})
            </h4>
            {recentEvents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No network ad events recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentEvents.slice(0, 20).map((ev) => (
                  <div
                    key={ev.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {ev.eventType} · {ev.adFormat}{' '}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          via {ev.networkName} ({ev.placement})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">
                        target: {ev.targetType}/{ev.targetId || 'platform'} · content:{' '}
                        {ev.contentId || '—'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 block">
                        ৳ {Number(ev.creditAmount || 0).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-400">{formatTime(ev.createdAtMs)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
