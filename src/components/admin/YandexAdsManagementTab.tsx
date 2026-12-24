import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, RotateCcw, Save, Sliders } from 'lucide-react';
import {
  ADS_CONFIG,
  createDefaultYandexAdsSettings,
  useYandexAds,
  YANDEX_AD_FORMAT_META,
  YandexAdFormatKey,
  YandexAdsSettings,
} from '../../config/yandexAdsConfig';

interface YandexAdsManagementTabProps {
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

/**
 * Admin Panel "Ads Management" section for Yandex Advertising Network (RTB / AdFox).
 * Persists all settings and local stats to localStorage and pushes live updates
 * across the app without code changes or reloads.
 */
export function YandexAdsManagementTab({
  onStatusMessage,
  onErrorMessage,
}: YandexAdsManagementTabProps) {
  const { settings, stats, updateSettings, resetSettings, resetStats } = useYandexAds();
  const [draft, setDraft] = useState<YandexAdsSettings>(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const totalImpressions = YANDEX_AD_FORMAT_META.reduce(
    (sum, item) => sum + (stats[item.key]?.impressions || 0),
    0,
  );
  const totalClicks = YANDEX_AD_FORMAT_META.reduce(
    (sum, item) => sum + (stats[item.key]?.clicks || 0),
    0,
  );
  const enabledCount = YANDEX_AD_FORMAT_META.filter((item) => draft.enabled[item.key]).length;

  const handleToggleFormat = (key: YandexAdFormatKey) => {
    setDraft((prev) => ({
      ...prev,
      enabled: {
        ...prev.enabled,
        [key]: !prev.enabled[key],
      },
    }));
  };

  const handleBlockIdChange = (key: YandexAdFormatKey, value: string) => {
    setDraft((prev) => ({
      ...prev,
      blockIds: {
        ...prev.blockIds,
        [key]: value,
      },
    }));
  };

  const handleSave = () => {
    try {
      updateSettings(draft);
      onStatusMessage('Yandex Ads Management settings saved and applied live.');
    } catch {
      onErrorMessage('Failed to save Yandex Ads settings.');
    }
  };

  const handleResetDefaults = () => {
    try {
      resetSettings();
      setDraft(createDefaultYandexAdsSettings());
      onStatusMessage(`Yandex Ads settings reset to defaults (${ADS_CONFIG.banner}).`);
    } catch {
      onErrorMessage('Failed to reset Yandex Ads settings.');
    }
  };

  const handleResetStats = () => {
    try {
      resetStats();
      onStatusMessage('Local Yandex ad impressions and clicks reset.');
    } catch {
      onErrorMessage('Failed to reset ad stats.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & actions */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Ads Management (Yandex RTB / AdFox)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control all 6 Yandex ad formats live, update block IDs, tune frequency and rewards,
            and inspect local impressions &amp; clicks. Ads are automatically hidden from admin users.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] hover:bg-slate-100 dark:hover:bg-[#1a2d47] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Formats</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {enabledCount} / {YANDEX_AD_FORMAT_META.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Local Impressions
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {totalImpressions.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Local Clicks</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalClicks.toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetStats}
            className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap"
          >
            Reset stats
          </button>
        </div>
      </div>

      {/* Frequency, interval, and reward settings */}
      <section className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Pacing &amp; Rewards
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Interstitial Cooldown (min)
            </span>
            <input
              type="number"
              min={1}
              max={120}
              value={draft.interstitialIntervalMinutes}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  interstitialIntervalMinutes: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-sm text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Rewarded Ad Coins
            </span>
            <input
              type="number"
              min={1}
              max={1000}
              value={draft.rewardedCoins}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  rewardedCoins: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-sm text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Posts Between Native Ads
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={draft.nativeIntervalPosts}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  nativeIntervalPosts: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-sm text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Posts Between Feed Ads
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={draft.feedIntervalPosts}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  feedIntervalPosts: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-sm text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Banner Auto-Refresh (sec)
            </span>
            <input
              type="number"
              min={15}
              max={300}
              value={draft.bannerRefreshSeconds}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  bannerRefreshSeconds: Math.max(15, Number(e.target.value) || 30),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-sm text-slate-900 dark:text-slate-100 tabular-nums"
            />
          </label>
        </div>
      </section>

      {/* Per-format cards (ON/OFF, Block ID, local stats) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {YANDEX_AD_FORMAT_META.map((format) => {
          const isOn = draft.enabled[format.key];
          const formatStats = stats[format.key] || { impressions: 0, clicks: 0 };

          return (
            <div
              key={format.key}
              className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {format.label}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {format.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${format.label}`}
                  onClick={() => handleToggleFormat(format.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    isOn ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isOn ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Yandex Block ID ({format.key})
                </span>
                <input
                  type="text"
                  value={draft.blockIds[format.key]}
                  onChange={(e) => handleBlockIdChange(format.key, e.target.value)}
                  placeholder={ADS_CONFIG[format.key]}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[#1c2c42] bg-slate-50 dark:bg-[#142338] text-xs font-mono text-slate-900 dark:text-slate-100"
                />
              </label>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1c2c42] text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Stats (local):</span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-slate-700 dark:text-slate-200 font-semibold">
                    {formatStats.impressions.toLocaleString()} views
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {formatStats.clicks.toLocaleString()} clicks
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
