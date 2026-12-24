import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Gift, Megaphone, Play, X } from 'lucide-react';
import {
  AdFormatConfig,
  AdFormatType,
  AdNetworkKey,
  AdNetworkSlot,
  AdPlacementKey,
  AdsControlConfig,
} from '../types/social';
import { toSafeHttpUrl } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';

interface AdSlotErrorBoundaryProps {
  children: React.ReactNode;
  onError: () => void;
}

class AdSlotErrorBoundary extends React.Component<
  AdSlotErrorBoundaryProps,
  { hasError: boolean }
> {
  constructor(props: AdSlotErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function resolveEligibleNetworks(
  config: AdsControlConfig,
  placement: AdPlacementKey,
): { network: AdNetworkSlot; formatConfig: AdFormatConfig }[] {
  const rule = config.placements[placement];
  if (!rule || !rule.enabled) return [];
  const format: AdFormatType = rule.format;
  const chain: AdNetworkKey[] =
    Array.isArray(rule.fallbackChain) && rule.fallbackChain.length > 0
      ? rule.fallbackChain
      : ['networkA', 'networkB', 'networkC'];

  const results: { network: AdNetworkSlot; formatConfig: AdFormatConfig }[] = [];
  for (const key of chain) {
    const net = config.networks[key];
    if (!net || !net.enabled) continue;
    const fmt = net[format];
    if (!fmt || !fmt.enabled) continue;
    const hasCreative = Boolean(fmt.codeOrUrl.trim() || toSafeHttpUrl(fmt.clickUrl));
    if (!hasCreative && format !== 'rewarded') continue;
    results.push({ network: net, formatConfig: fmt });
    if (!rule.fallbackToNextOnError) break;
  }
  return results;
}

function buildSandboxedAdSrcDoc(snippet: string): string {
  // Isolated in sandboxed iframe without allow-same-origin.
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;}</style></head><body>${snippet}</body></html>`;
}

export interface NetworkAdEventPayload {
  eventType: 'impression' | 'click' | 'reward_completed' | 'fallback_error';
  adFormat: AdFormatType;
  placement: AdPlacementKey;
  networkKey: AdNetworkKey;
  networkName: string;
  targetType: 'profile' | 'page' | 'viewer' | 'platform';
  targetId: string;
  contentId: string;
  creditAmount?: number;
}

interface NetworkAdSlotProps {
  config: AdsControlConfig;
  placement: AdPlacementKey;
  targetType?: 'profile' | 'page' | 'viewer' | 'platform';
  targetId?: string;
  contentId?: string;
  compact?: boolean;
  onTrackEvent?: (payload: NetworkAdEventPayload) => void;
}

export function NetworkAdSlot({
  config,
  placement,
  targetType = 'platform',
  targetId = '',
  contentId = '',
  compact = false,
  onTrackEvent,
}: NetworkAdSlotProps) {
  const { t } = useLanguage();
  const candidates = useMemo(() => resolveEligibleNetworks(config, placement), [config, placement]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [skipRemaining, setSkipRemaining] = useState(0);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const impressedRef = useRef<string>('');
  const onTrackRef = useRef(onTrackEvent);
  onTrackRef.current = onTrackEvent;

  useEffect(() => {
    setCandidateIdx(0);
    setVideoSkipped(false);
  }, [placement, config.updatedAtMs]);

  const active = candidates[candidateIdx] || null;
  const format = config.placements[placement]?.format || 'banner';

  useEffect(() => {
    if (!active || format !== 'video') {
      setSkipRemaining(0);
      return;
    }
    const skipSec = Math.max(0, Math.round(active.formatConfig.skipAfterSeconds || 0));
    setSkipRemaining(skipSec);
    if (skipSec <= 0) return;
    const timer = window.setInterval(() => {
      setSkipRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active?.network.key, active?.formatConfig.skipAfterSeconds, format]);

  // Qualified impression tracking (50% visible for 1 second)
  useEffect(() => {
    if (!active || videoSkipped || !onTrackRef.current) return;
    const el = slotRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const sig = `${placement}_${active.network.key}_${contentId}`;
    if (impressedRef.current === sig) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!timer && impressedRef.current !== sig) {
            timer = setTimeout(() => {
              impressedRef.current = sig;
              onTrackRef.current?.({
                eventType: 'impression',
                adFormat: format,
                placement,
                networkKey: active.network.key,
                networkName: active.network.name,
                targetType,
                targetId,
                contentId,
              });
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
  }, [active, format, placement, targetType, targetId, contentId, videoSkipped]);

  if (!active || videoSkipped) return null;

  const { network, formatConfig } = active;
  const safeClickUrl = toSafeHttpUrl(formatConfig.clickUrl);
  const rawCode = formatConfig.codeOrUrl.trim();
  const safeMediaUrl = toSafeHttpUrl(rawCode);

  const handleFallback = () => {
    onTrackRef.current?.({
      eventType: 'fallback_error',
      adFormat: format,
      placement,
      networkKey: network.key,
      networkName: network.name,
      targetType,
      targetId,
      contentId,
    });
    if (candidateIdx + 1 < candidates.length) {
      setCandidateIdx((i) => i + 1);
    } else {
      setCandidateIdx(candidates.length);
    }
  };

  const handleClick = () => {
    onTrackRef.current?.({
      eventType: 'click',
      adFormat: format,
      placement,
      networkKey: network.key,
      networkName: network.name,
      targetType,
      targetId,
      contentId,
    });
  };

  return (
    <AdSlotErrorBoundary key={`${placement}-${network.key}-${candidateIdx}`} onError={handleFallback}>
      <div
        ref={slotRef}
        className={`rounded-xl border border-slate-200/90 dark:border-[#1c2c42] bg-slate-50/80 dark:bg-[#0b1728] overflow-hidden ${
          compact ? 'p-2.5' : 'p-3'
        } space-y-2`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
            <Megaphone className="w-3 h-3 shrink-0" />
            <span>
              {format === 'video' ? t('sponsoredVideoLabel') : t('sponsoredLabel')} · {network.name}
            </span>
          </div>
          {format === 'video' && (
            <button
              type="button"
              disabled={skipRemaining > 0}
              onClick={() => setVideoSkipped(true)}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-60 tabular-nums"
            >
              {skipRemaining > 0 ? `${t('rewardedSkipBtn')} (${skipRemaining}s)` : t('rewardedSkipBtn')}
            </button>
          )}
        </div>

        {formatConfig.renderType === 'iframe' && safeMediaUrl ? (
          <iframe
            src={safeMediaUrl}
            title={formatConfig.title || network.name}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={handleFallback}
            className={`w-full rounded-lg border-0 bg-white dark:bg-slate-900 ${
              format === 'video' ? 'h-48 sm:h-56' : 'h-24 sm:h-28'
            }`}
          />
        ) : formatConfig.renderType === 'script' && rawCode ? (
          <iframe
            srcDoc={buildSandboxedAdSrcDoc(rawCode)}
            title={formatConfig.title || network.name}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={handleFallback}
            className={`w-full rounded-lg border-0 bg-transparent ${
              format === 'video' ? 'h-48 sm:h-56' : 'h-24 sm:h-28'
            }`}
          />
        ) : formatConfig.renderType === 'video_url' && safeMediaUrl ? (
          <video
            src={safeMediaUrl}
            controls
            muted
            playsInline
            preload="metadata"
            onError={handleFallback}
            className="w-full max-h-60 rounded-lg bg-black object-contain"
          />
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {safeMediaUrl ? (
                <img
                  src={safeMediaUrl}
                  alt={formatConfig.title || network.name}
                  referrerPolicy="no-referrer"
                  onError={handleFallback}
                  className="w-14 h-14 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {formatConfig.title || network.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t('brandName')} · {network.name}
                </p>
              </div>
            </div>
            {safeClickUrl && (
              <a
                href={safeClickUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleClick}
                className="min-h-[34px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span>{formatConfig.ctaLabel || t('viewDetailsBtn')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>
    </AdSlotErrorBoundary>
  );
}

interface RewardedAdModalProps {
  open: boolean;
  config: AdsControlConfig;
  onClose: () => void;
  onComplete: (network: AdNetworkSlot, creditAmount: number) => Promise<void>;
  onFallbackError?: (network: AdNetworkSlot) => void;
}

export function RewardedAdModal({
  open,
  config,
  onClose,
  onComplete,
  onFallbackError,
}: RewardedAdModalProps) {
  const { t, formatNumber } = useLanguage();
  const candidates = useMemo(
    () => resolveEligibleNetworks(config, 'rewardedModal'),
    [config],
  );
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [claiming, setClaiming] = useState(false);

  const active = candidates[idx] || null;
  const completionSec = Math.max(
    5,
    Math.round(active?.formatConfig.completionSeconds || 15),
  );
  const skipAfterSec = Math.max(
    0,
    Math.round(active?.formatConfig.skipAfterSeconds || 5),
  );
  const rewardCredit = Math.max(0, Number(config.ratesAndRewards.rewardedViewCredit || 0));

  useEffect(() => {
    if (!open) {
      setIdx(0);
      setElapsed(0);
      setClaiming(false);
      return;
    }
    setElapsed(0);
    const timer = window.setInterval(() => {
      setElapsed((prev) => (prev >= completionSec ? completionSec : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, idx, completionSec]);

  if (!open || !active) return null;

  const { network, formatConfig } = active;
  const safeMediaUrl = toSafeHttpUrl(formatConfig.codeOrUrl.trim());
  const rawCode = formatConfig.codeOrUrl.trim();
  const remaining = Math.max(0, completionSec - elapsed);
  const canSkip = elapsed >= skipAfterSec;
  const completed = elapsed >= completionSec;
  const pct = Math.min(100, Math.round((elapsed / completionSec) * 100));

  const handleFallback = () => {
    onFallbackError?.(network);
    if (idx + 1 < candidates.length) {
      setIdx((prev) => prev + 1);
      setElapsed(0);
    }
  };

  const handleClaim = async () => {
    if (!completed || claiming) return;
    setClaiming(true);
    try {
      await onComplete(network, rewardCredit);
      onClose();
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {t('rewardedModalTitle')} · {network.name}
            </h3>
          </div>
          <button
            type="button"
            disabled={!canSkip && !completed}
            onClick={onClose}
            aria-label={t('rewardedSkipBtn')}
            className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-40 flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>{canSkip || completed ? t('rewardedSkipBtn') : `${Math.max(0, skipAfterSec - elapsed)}s`}</span>
          </button>
        </div>

        <AdSlotErrorBoundary key={`rewarded-${network.key}-${idx}`} onError={handleFallback}>
          <div className="p-4 space-y-3">
            {formatConfig.renderType === 'video_url' && safeMediaUrl ? (
              <video
                src={safeMediaUrl}
                autoPlay
                muted
                playsInline
                controls
                onError={handleFallback}
                className="w-full h-56 rounded-xl bg-black object-contain"
              />
            ) : formatConfig.renderType === 'iframe' && safeMediaUrl ? (
              <iframe
                src={safeMediaUrl}
                title={formatConfig.title || network.name}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                onError={handleFallback}
                className="w-full h-56 rounded-xl border-0 bg-slate-50 dark:bg-slate-800"
              />
            ) : formatConfig.renderType === 'script' && rawCode ? (
              <iframe
                srcDoc={buildSandboxedAdSrcDoc(rawCode)}
                title={formatConfig.title || network.name}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                onError={handleFallback}
                className="w-full h-56 rounded-xl border-0 bg-transparent"
              />
            ) : (
              <div className="h-48 rounded-xl bg-gradient-to-br from-blue-600/15 via-emerald-500/10 to-slate-100 dark:to-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center p-5 text-center gap-2">
                <Gift className="w-9 h-9 text-emerald-600" />
                <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatConfig.title || network.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Watch to earn ৳ {formatNumber(Number(rewardCredit.toFixed(2)))}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                <span>
                  {completed ? 'Ready to claim!' : `Reward unlocks in ${remaining}s`}
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  +৳ {formatNumber(Number(rewardCredit.toFixed(2)))}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!completed || claiming}
              onClick={handleClaim}
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50"
            >
              {claiming
                ? t('submittingLabel')
                : completed
                  ? t('rewardedClaimBtn')
                  : `${t('rewardedClaimBtn')} (${remaining}s)`}
            </button>
          </div>
        </AdSlotErrorBoundary>
      </div>
    </div>
  );
}
