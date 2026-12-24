import { useCallback, useEffect, useState } from 'react';

/**
 * Central Yandex Advertising Network (RTB / AdFox) block configuration.
 * Change each format's block ID here (or live in Admin Panel -> Ads Management).
 */
export const ADS_CONFIG = {
  banner: 'R-M-20733280-8',
  native: 'R-M-20733280-8',
  interstitial: 'R-M-20733280-8',
  rewarded: 'R-M-20733280-8',
  appOpen: 'R-M-20733280-8',
  feed: 'R-M-20733280-8',
} as const;

export type YandexAdFormatKey = keyof typeof ADS_CONFIG;

export const YANDEX_AD_FORMATS: YandexAdFormatKey[] = [
  'banner',
  'native',
  'interstitial',
  'rewarded',
  'appOpen',
  'feed',
];

export interface YandexAdFormatMeta {
  key: YandexAdFormatKey;
  label: string;
  description: string;
}

export const YANDEX_AD_FORMAT_META: YandexAdFormatMeta[] = [
  {
    key: 'banner',
    label: 'Banner Ads',
    description: 'Top feed banner, desktop sidebar banner, and mobile sticky bottom banner (auto-refresh).',
  },
  {
    key: 'native',
    label: 'Native Ads',
    description: 'Post-style Sponsored cards inserted inside the home feed after every N posts.',
  },
  {
    key: 'feed',
    label: 'Feed Ads',
    description: 'In-feed ad units inside the post feed and expanded post comments section.',
  },
  {
    key: 'interstitial',
    label: 'Interstitial Ads',
    description: 'Full-screen ad on section navigation with a 5-second close timer and cooldown.',
  },
  {
    key: 'rewarded',
    label: 'Rewarded Ads',
    description: 'Full-screen 15-second video/ad modal granting coins from Profile / Wallet.',
  },
  {
    key: 'appOpen',
    label: 'App Open Ads',
    description: 'Full-screen ad shown once per session on first app open with a 5-second close button.',
  },
];

export interface YandexAdsSettings {
  enabled: Record<YandexAdFormatKey, boolean>;
  blockIds: Record<YandexAdFormatKey, string>;
  interstitialIntervalMinutes: number;
  rewardedCoins: number;
  nativeIntervalPosts: number;
  feedIntervalPosts: number;
  bannerRefreshSeconds: number;
  updatedAtMs: number;
}

export interface YandexAdFormatStats {
  impressions: number;
  clicks: number;
}

export type YandexAdsStats = Record<YandexAdFormatKey, YandexAdFormatStats>;

declare global {
  interface Window {
    yaContextCb?: Array<() => void>;
    Ya?: {
      Context?: {
        AdvManager?: {
          render: (params: {
            blockId: string;
            renderTo: string;
            type?: string;
            platform?: string;
            async?: boolean;
            onRender?: (data?: unknown) => void;
            onError?: (data?: unknown) => void;
            onClose?: () => void;
          }) => void;
        };
      };
    };
  }
}

const SETTINGS_STORAGE_KEY = 'bm_yandex_ads_settings_v1';
const STATS_STORAGE_KEY = 'bm_yandex_ads_stats_v1';
const INTERSTITIAL_LAST_SHOWN_KEY = 'bm_yandex_interstitial_last_shown_v1';
const APP_OPEN_SHOWN_SESSION_KEY = 'bm_yandex_app_open_shown';
const COINS_STORAGE_PREFIX = 'bm_yandex_reward_coins_v1_';
const UPDATE_EVENT = 'bm:yandex-ads-updated';

export function createDefaultYandexAdsSettings(): YandexAdsSettings {
  return {
    enabled: {
      banner: true,
      native: true,
      interstitial: true,
      rewarded: true,
      appOpen: true,
      feed: true,
    },
    blockIds: {
      banner: ADS_CONFIG.banner,
      native: ADS_CONFIG.native,
      interstitial: ADS_CONFIG.interstitial,
      rewarded: ADS_CONFIG.rewarded,
      appOpen: ADS_CONFIG.appOpen,
      feed: ADS_CONFIG.feed,
    },
    interstitialIntervalMinutes: 3,
    rewardedCoins: 10,
    nativeIntervalPosts: 5,
    feedIntervalPosts: 6,
    bannerRefreshSeconds: 30,
    updatedAtMs: 0,
  };
}

export function createEmptyYandexAdsStats(): YandexAdsStats {
  return {
    banner: { impressions: 0, clicks: 0 },
    native: { impressions: 0, clicks: 0 },
    interstitial: { impressions: 0, clicks: 0 },
    rewarded: { impressions: 0, clicks: 0 },
    appOpen: { impressions: 0, clicks: 0 },
    feed: { impressions: 0, clicks: 0 },
  };
}

function clampPositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function emitUpdate(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

export function loadYandexAdsSettings(): YandexAdsSettings {
  const defaults = createDefaultYandexAdsSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<YandexAdsSettings>;
    const nextEnabled = { ...defaults.enabled };
    const nextBlockIds = { ...defaults.blockIds };

    for (const key of YANDEX_AD_FORMATS) {
      if (parsed.enabled && typeof parsed.enabled[key] === 'boolean') {
        nextEnabled[key] = parsed.enabled[key];
      }
      if (parsed.blockIds && typeof parsed.blockIds[key] === 'string' && parsed.blockIds[key].trim()) {
        nextBlockIds[key] = parsed.blockIds[key].trim();
      }
    }

    return {
      enabled: nextEnabled,
      blockIds: nextBlockIds,
      interstitialIntervalMinutes: clampPositiveInt(parsed.interstitialIntervalMinutes, 3, 1, 120),
      rewardedCoins: clampPositiveInt(parsed.rewardedCoins, 10, 1, 1000),
      nativeIntervalPosts: clampPositiveInt(parsed.nativeIntervalPosts, 5, 1, 50),
      feedIntervalPosts: clampPositiveInt(parsed.feedIntervalPosts, 6, 1, 50),
      bannerRefreshSeconds: clampPositiveInt(parsed.bannerRefreshSeconds, 30, 15, 300),
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
    };
  } catch {
    return defaults;
  }
}

export function saveYandexAdsSettings(next: YandexAdsSettings): YandexAdsSettings {
  const normalized: YandexAdsSettings = {
    enabled: { ...next.enabled },
    blockIds: {
      banner: next.blockIds.banner.trim() || ADS_CONFIG.banner,
      native: next.blockIds.native.trim() || ADS_CONFIG.native,
      interstitial: next.blockIds.interstitial.trim() || ADS_CONFIG.interstitial,
      rewarded: next.blockIds.rewarded.trim() || ADS_CONFIG.rewarded,
      appOpen: next.blockIds.appOpen.trim() || ADS_CONFIG.appOpen,
      feed: next.blockIds.feed.trim() || ADS_CONFIG.feed,
    },
    interstitialIntervalMinutes: clampPositiveInt(next.interstitialIntervalMinutes, 3, 1, 120),
    rewardedCoins: clampPositiveInt(next.rewardedCoins, 10, 1, 1000),
    nativeIntervalPosts: clampPositiveInt(next.nativeIntervalPosts, 5, 1, 50),
    feedIntervalPosts: clampPositiveInt(next.feedIntervalPosts, 6, 1, 50),
    bannerRefreshSeconds: clampPositiveInt(next.bannerRefreshSeconds, 30, 15, 300),
    updatedAtMs: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors gracefully
    }
    emitUpdate();
  }

  return normalized;
}

export function resetYandexAdsSettings(): YandexAdsSettings {
  return saveYandexAdsSettings(createDefaultYandexAdsSettings());
}

export function loadYandexAdsStats(): YandexAdsStats {
  const empty = createEmptyYandexAdsStats();
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<YandexAdsStats>;
    for (const key of YANDEX_AD_FORMATS) {
      const entry = parsed[key];
      if (entry && typeof entry === 'object') {
        empty[key] = {
          impressions: Math.max(0, Number(entry.impressions) || 0),
          clicks: Math.max(0, Number(entry.clicks) || 0),
        };
      }
    }
    return empty;
  } catch {
    return empty;
  }
}

function saveYandexAdsStats(stats: YandexAdsStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
  emitUpdate();
}

export function recordYandexAdImpression(format: YandexAdFormatKey): void {
  const stats = loadYandexAdsStats();
  stats[format] = {
    ...stats[format],
    impressions: stats[format].impressions + 1,
  };
  saveYandexAdsStats(stats);
}

export function recordYandexAdClick(format: YandexAdFormatKey): void {
  const stats = loadYandexAdsStats();
  stats[format] = {
    ...stats[format],
    clicks: stats[format].clicks + 1,
  };
  saveYandexAdsStats(stats);
}

export function resetYandexAdsStats(): YandexAdsStats {
  const empty = createEmptyYandexAdsStats();
  saveYandexAdsStats(empty);
  return empty;
}

export function getLastInterstitialShownMs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Number(window.localStorage.getItem(INTERSTITIAL_LAST_SHOWN_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

export function markInterstitialShown(nowMs = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTERSTITIAL_LAST_SHOWN_KEY, String(nowMs));
  } catch {
    // Ignore storage errors
  }
}

export function hasAppOpenShownInSession(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.sessionStorage.getItem(APP_OPEN_SHOWN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAppOpenShownInSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(APP_OPEN_SHOWN_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function loadYandexCoins(uid?: string | null): number {
  if (typeof window === 'undefined' || !uid) return 0;
  try {
    const raw = window.localStorage.getItem(`${COINS_STORAGE_PREFIX}${uid}`);
    return Math.max(0, Number(raw || 0) || 0);
  } catch {
    return 0;
  }
}

export function addYandexCoins(uid: string | null | undefined, amount: number): number {
  if (typeof window === 'undefined' || !uid || !Number.isFinite(amount) || amount <= 0) {
    return loadYandexCoins(uid);
  }
  const next = loadYandexCoins(uid) + Math.round(amount);
  try {
    window.localStorage.setItem(`${COINS_STORAGE_PREFIX}${uid}`, String(next));
  } catch {
    // Ignore storage errors
  }
  emitUpdate();
  return next;
}

/**
 * React hook returning live Yandex Ads settings and local stats.
 * Automatically stays synced when updated from the Admin Panel or another tab.
 */
export function useYandexAds() {
  const [settings, setSettings] = useState<YandexAdsSettings>(() => loadYandexAdsSettings());
  const [stats, setStats] = useState<YandexAdsStats>(() => loadYandexAdsStats());

  const sync = useCallback(() => {
    setSettings(loadYandexAdsSettings());
    setStats(loadYandexAdsStats());
  }, []);

  useEffect(() => {
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [sync]);

  const updateSettings = useCallback((next: YandexAdsSettings) => {
    setSettings(saveYandexAdsSettings(next));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(resetYandexAdsSettings());
  }, []);

  const resetStats = useCallback(() => {
    setStats(resetYandexAdsStats());
  }, []);

  return {
    settings,
    stats,
    updateSettings,
    resetSettings,
    resetStats,
  };
}
