import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Gift, Megaphone, Play, Sparkles, X } from 'lucide-react';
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

export type AdFillStatus = 'filled' | 'blocked' | 'no_fill' | 'fallback';

export interface AdPlacementDiagnostic {
  status: AdFillStatus;
  networkName: string;
  networkKey?: AdNetworkKey | 'house';
  reason?: string;
  updatedAtMs: number;
}

const DIAG_STORAGE_KEY = 'bm_ads_fill_diag_v1';
export const AD_FILL_DIAG_EVENT = 'bm:ad-fill-diag';
const FILL_TIMEOUT_MS = 2500;

export function readAdFillDiagnostics(): Partial<Record<AdPlacementKey, AdPlacementDiagnostic>> {
  try {
    const raw = window.localStorage.getItem(DIAG_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<AdPlacementKey, AdPlacementDiagnostic>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function clearAdFillDiagnostics(): void {
  try {
    window.localStorage.removeItem(DIAG_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(AD_FILL_DIAG_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function recordAdFillDiagnostic(
  placement: AdPlacementKey,
  diag: Omit<AdPlacementDiagnostic, 'updatedAtMs'>,
): void {
  const entry: AdPlacementDiagnostic = { ...diag, updatedAtMs: Date.now() };
  try {
    const prev = readAdFillDiagnostics();
    prev[placement] = entry;
    window.localStorage.setItem(DIAG_STORAGE_KEY, JSON.stringify(prev));
    window.dispatchEvent(new CustomEvent(AD_FILL_DIAG_EVENT, { detail: { placement, entry } }));
  } catch {
    // ignore storage errors
  }
}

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

    const rawCode = fmt.codeOrUrl.trim();
    const safeUrl = toSafeHttpUrl(rawCode);
    const safeClick = toSafeHttpUrl(fmt.clickUrl);

    // Video slots must use a dedicated video URL or direct promo creative;
    // never force display-only banner/script tags into Sponsored Video slots.
    if (format === 'video') {
      const isDedicatedVideo =
        (fmt.renderType === 'video_url' && Boolean(safeUrl)) ||
        (fmt.renderType === 'direct_url' && Boolean(safeUrl || safeClick));
      if (!isDedicatedVideo) continue;
    } else if (format === 'banner') {
      const hasCreative = Boolean(rawCode || safeClick);
      if (!hasCreative) continue;
    }

    results.push({ network: net, formatConfig: fmt });
    if (!rule.fallbackToNextOnError) break;
  }
  return results;
}

function buildSandboxedAdSrcDoc(snippet: string): string {
  // Runs strictly inside an isolated sandboxed iframe (no allow-same-origin).
  // Reports rendered height/content back to the parent so empty/blocked slots
  // fall back automatically instead of showing a blank box.
  const monitorScript = `<script>(function(){var sent=false;function measure(){var b=document.body;if(!b)return;var h=Math.max(b.scrollHeight||0,b.offsetHeight||0);var hasMedia=!!b.querySelector('img,iframe,video,canvas,svg,a[href]');var hasText=(b.innerText||'').trim().length>2;var filled=(h>12&&(hasMedia||hasText));if(filled&&!sent){sent=true;try{parent.postMessage({type:'bm-ad-slot-status',filled:true,height:h},'*');}catch(e){}}else if(h>0&&!filled){try{parent.postMessage({type:'bm-ad-slot-status',filled:false,height:h},'*');}catch(e){}}}setTimeout(measure,400);setTimeout(measure,1200);setTimeout(measure,2200);if(typeof MutationObserver!=='undefined'){try{new MutationObserver(measure).observe(document.documentElement,{childList:true,subtree:true,attributes:true});}catch(e){}}window.addEventListener('error',function(){try{parent.postMessage({type:'bm-ad-slot-status',filled:false,blocked:true,height:0},'*');}catch(e){}},true);})();</script>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;color:#94a3b8;}</style></head><body>${snippet}${monitorScript}</body></html>`;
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

export interface AdSlotProps {
  config: AdsControlConfig;
  placement: AdPlacementKey;
  targetType?: 'profile' | 'page' | 'viewer' | 'platform';
  targetId?: string;
  contentId?: string;
  compact?: boolean;
  hideOnNoFill?: boolean;
  onTrackEvent?: (payload: NetworkAdEventPayload) => void;
}

interface SandboxedFrameHostProps {
  renderType: 'iframe' | 'script';
  src?: string;
  srcDoc?: string;
  title: string;
  heightClass: string;
  onFilled: (height: number) => void;
  onEmptyOrBlocked: (status: 'blocked' | 'no_fill', reason: string) => void;
}

/**
 * Mounts third-party iframe/script tags cleanly via useEffect (no document.write in render).
 * Automatically detects empty, blocked, or timed-out creatives (2.5s) and triggers fallback.
 */
function SandboxedFrameHost({
  renderType,
  src,
  srcDoc,
  title,
  heightClass,
  onFilled,
  onEmptyOrBlocked,
}: SandboxedFrameHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [filled, setFilled] = useState(false);
  const [frameHeight, setFrameHeight] = useState<number | null>(null);
  const onFilledRef = useRef(onFilled);
  const onFailRef = useRef(onEmptyOrBlocked);
  onFilledRef.current = onFilled;
  onFailRef.current = onEmptyOrBlocked;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    let settled = false;
    let loadObserved = false;

    const iframe = document.createElement('iframe');
    iframe.title = title;
    iframe.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    iframe.setAttribute('loading', 'eager');
    iframe.className = `w-full rounded-lg border-0 bg-transparent transition-opacity duration-200 ${heightClass}`;
    iframe.style.opacity = '0';

    if (renderType === 'iframe' && src) {
      iframe.src = src;
    } else if (renderType === 'script' && srcDoc) {
      iframe.srcdoc = srcDoc;
    } else {
      onFailRef.current('no_fill', 'missing_creative');
      return;
    }

    const markFilled = (height: number) => {
      if (settled) return;
      settled = true;
      iframe.style.opacity = '1';
      if (height > 12) {
        setFrameHeight(Math.min(360, Math.max(60, Math.round(height))));
      }
      setFilled(true);
      onFilledRef.current(height);
    };

    const markFailed = (status: 'blocked' | 'no_fill', reason: string) => {
      if (settled) return;
      settled = true;
      onFailRef.current(status, reason);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as {
        type?: string;
        filled?: boolean;
        blocked?: boolean;
        height?: number;
      } | null;
      if (!data || data.type !== 'bm-ad-slot-status') return;
      if (data.blocked) {
        markFailed('blocked', 'script_error');
      } else if (data.filled) {
        markFilled(Number(data.height || 0));
      }
    };

    const onLoad = () => {
      loadObserved = true;
      // For cross-origin iframe URLs we cannot inspect DOM; verify the frame
      // actually has non-zero layout dimensions before considering it filled.
      if (renderType === 'iframe') {
        const rect = iframe.getBoundingClientRect();
        if (rect.height > 10 && rect.width > 10) {
          markFilled(rect.height);
        } else {
          markFailed('no_fill', 'zero_height_iframe');
        }
      }
    };

    const onError = () => {
      markFailed('blocked', 'iframe_error');
    };

    window.addEventListener('message', onMessage);
    iframe.addEventListener('load', onLoad);
    iframe.addEventListener('error', onError);
    container.appendChild(iframe);

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        const rect = iframe.getBoundingClientRect();
        if (renderType === 'iframe' && loadObserved && rect.height > 10) {
          markFilled(rect.height);
        } else {
          markFailed(loadObserved ? 'no_fill' : 'blocked', 'timeout_2500ms');
        }
      }
    }, FILL_TIMEOUT_MS);

    return () => {
      settled = true;
      window.clearTimeout(timeoutId);
      window.removeEventListener('message', onMessage);
      iframe.removeEventListener('load', onLoad);
      iframe.removeEventListener('error', onError);
      if (container.contains(iframe)) {
        container.removeChild(iframe);
      }
    };
  }, [renderType, src, srcDoc, title, heightClass]);

  return (
    <div
      ref={containerRef}
      style={frameHeight ? { minHeight: `${frameHeight}px` } : undefined}
      className={`w-full overflow-hidden rounded-lg bg-transparent ${
        filled ? '' : 'max-h-24 opacity-90'
      }`}
    />
  );
}

export function AdSlot({
  config,
  placement,
  targetType = 'platform',
  targetId = '',
  contentId = '',
  compact = false,
  hideOnNoFill = false,
  onTrackEvent,
}: AdSlotProps) {
  const { t } = useLanguage();
  const candidates = useMemo(() => resolveEligibleNetworks(config, placement), [config, placement]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [skipRemaining, setSkipRemaining] = useState(0);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const [fillConfirmed, setFillConfirmed] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const impressedRef = useRef<string>('');
  const onTrackRef = useRef(onTrackEvent);
  onTrackRef.current = onTrackEvent;

  const format = config.placements[placement]?.format || 'banner';
  const placementEnabled = Boolean(config.placements[placement]?.enabled);

  useEffect(() => {
    setCandidateIdx(0);
    setVideoSkipped(false);
    setFillConfirmed(false);
  }, [placement, config.updatedAtMs]);

  const active = candidates[candidateIdx] || null;
  const isHouseFallback = !active && placementEnabled;

  // Record fallback diagnostic when no eligible network fills
  useEffect(() => {
    if (!placementEnabled) return;
    if (isHouseFallback) {
      recordAdFillDiagnostic(placement, {
        status: 'fallback',
        networkName: 'House Card',
        networkKey: 'house',
        reason: candidates.length === 0 ? 'no_eligible_creative' : 'all_networks_failed',
      });
    }
  }, [placementEnabled, isHouseFallback, placement, candidates.length]);

  useEffect(() => {
    if (format !== 'video' || (!active && !isHouseFallback)) {
      setSkipRemaining(0);
      return;
    }
    const skipSec = Math.max(0, Math.round(active?.formatConfig.skipAfterSeconds ?? 5));
    setSkipRemaining(skipSec);
    if (skipSec <= 0) return;
    const timer = window.setInterval(() => {
      setSkipRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active?.network.key, active?.formatConfig.skipAfterSeconds, format, isHouseFallback]);

  // Qualified impression tracking (50% visible for 1 second, only when filled)
  useEffect(() => {
    if (!active || !fillConfirmed || videoSkipped || !onTrackRef.current) return;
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
  }, [active, fillConfirmed, format, placement, targetType, targetId, contentId, videoSkipped]);

  if (!placementEnabled || videoSkipped) return null;

  // Fallback House / Sponsored card (dark-navy compatible, never a blank white rectangle)
  if (!active) {
    if (hideOnNoFill) return null;
    return (
      <div
        className={`rounded-xl border border-slate-200/80 dark:border-[#1c2c42] bg-slate-50/90 dark:bg-[#0e1a2b] ${
          compact ? 'p-2.5' : 'p-3'
        } space-y-2`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>
              {format === 'video' ? t('sponsoredVideoLabel') : t('sponsoredLabel')}
            </span>
          </div>
          {format === 'video' && (
            <button
              type="button"
              disabled={skipRemaining > 0}
              onClick={() => setVideoSkipped(true)}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-60 tabular-nums"
            >
              {skipRemaining > 0
                ? `${t('rewardedSkipBtn')} (${skipRemaining}s)`
                : t('rewardedSkipBtn')}
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              {format === 'video' ? (
                <Play className="w-4 h-4" />
              ) : (
                <Megaphone className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {format === 'video' ? t('adHouseVideoTitle') : t('adHouseFallbackTitle')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {format === 'video' ? t('adHouseVideoDesc') : t('adHouseFallbackDesc')}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { network, formatConfig } = active;
  const safeClickUrl = toSafeHttpUrl(formatConfig.clickUrl);
  const rawCode = formatConfig.codeOrUrl.trim();
  const safeMediaUrl = toSafeHttpUrl(rawCode);

  const handleFallback = (status: 'blocked' | 'no_fill' = 'no_fill', reason = 'creative_error') => {
    recordAdFillDiagnostic(placement, {
      status,
      networkName: network.name,
      networkKey: network.key,
      reason,
    });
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
    setFillConfirmed(false);
    setCandidateIdx((i) => (i + 1 < candidates.length ? i + 1 : candidates.length));
  };

  const handleFilled = () => {
    setFillConfirmed(true);
    recordAdFillDiagnostic(placement, {
      status: 'filled',
      networkName: network.name,
      networkKey: network.key,
    });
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
    <AdSlotErrorBoundary
      key={`${placement}-${network.key}-${candidateIdx}`}
      onError={() => handleFallback('blocked', 'render_boundary')}
    >
      <div
        ref={slotRef}
        className={`rounded-xl border border-slate-200/80 dark:border-[#1c2c42] bg-slate-50/90 dark:bg-[#0e1a2b] overflow-hidden ${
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
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-60 tabular-nums"
            >
              {skipRemaining > 0
                ? `${t('rewardedSkipBtn')} (${skipRemaining}s)`
                : t('rewardedSkipBtn')}
            </button>
          )}
        </div>

        {formatConfig.renderType === 'iframe' && safeMediaUrl && format === 'banner' ? (
          <SandboxedFrameHost
            renderType="iframe"
            src={safeMediaUrl}
            title={formatConfig.title || network.name}
            heightClass="h-24 sm:h-28"
            onFilled={handleFilled}
            onEmptyOrBlocked={handleFallback}
          />
        ) : formatConfig.renderType === 'script' && rawCode && format === 'banner' ? (
          <SandboxedFrameHost
            renderType="script"
            srcDoc={buildSandboxedAdSrcDoc(rawCode)}
            title={formatConfig.title || network.name}
            heightClass="h-24 sm:h-28"
            onFilled={handleFilled}
            onEmptyOrBlocked={handleFallback}
          />
        ) : formatConfig.renderType === 'video_url' && safeMediaUrl ? (
          <video
            src={safeMediaUrl}
            controls
            muted
            playsInline
            preload="metadata"
            onLoadedData={handleFilled}
            onError={() => handleFallback('no_fill', 'video_error')}
            className="w-full max-h-60 rounded-lg bg-[#050b14] object-contain"
          />
        ) : (
          <DirectPromoCard
            title={formatConfig.title || network.name}
            subtitle={`${t('brandName')} · ${network.name}`}
            imageUrl={safeMediaUrl}
            clickUrl={safeClickUrl}
            ctaLabel={formatConfig.ctaLabel || t('viewDetailsBtn')}
            isVideo={format === 'video'}
            onReady={handleFilled}
            onImageError={() => handleFallback('no_fill', 'image_error')}
            onClick={handleClick}
          />
        )}
      </div>
    </AdSlotErrorBoundary>
  );
}

interface DirectPromoCardProps {
  title: string;
  subtitle: string;
  imageUrl: string | null;
  clickUrl: string | null;
  ctaLabel: string;
  isVideo: boolean;
  onReady: () => void;
  onImageError: () => void;
  onClick: () => void;
}

function DirectPromoCard({
  title,
  subtitle,
  imageUrl,
  clickUrl,
  ctaLabel,
  isVideo,
  onReady,
  onImageError,
  onClick,
}: DirectPromoCardProps) {
  useEffect(() => {
    if (!imageUrl) onReady();
  }, [imageUrl, onReady]);

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            onLoad={onReady}
            onError={onImageError}
            className="w-14 h-14 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            {isVideo ? <Play className="w-4 h-4" /> : <Megaphone className="w-4 h-4" />}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{title}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
        </div>
      </div>
      {clickUrl && (
        <a
          href={clickUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          className="min-h-[34px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span>{ctaLabel}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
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

  const handleFallback = (status: 'blocked' | 'no_fill' = 'no_fill', reason = 'rewarded_error') => {
    recordAdFillDiagnostic('rewardedModal', {
      status,
      networkName: network.name,
      networkKey: network.key,
      reason,
    });
    onFallbackError?.(network);
    if (idx + 1 < candidates.length) {
      setIdx((prev) => prev + 1);
      setElapsed(0);
    }
  };

  const handleFilled = () => {
    recordAdFillDiagnostic('rewardedModal', {
      status: 'filled',
      networkName: network.name,
      networkKey: network.key,
    });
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
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] overflow-hidden shadow-2xl">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#1c2c42] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-4 h-4 text-emerald-500 shrink-0" />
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
            <span>
              {canSkip || completed
                ? t('rewardedSkipBtn')
                : `${Math.max(0, skipAfterSec - elapsed)}s`}
            </span>
          </button>
        </div>

        <AdSlotErrorBoundary
          key={`rewarded-${network.key}-${idx}`}
          onError={() => handleFallback('blocked', 'render_boundary')}
        >
          <div className="p-4 space-y-3">
            {formatConfig.renderType === 'video_url' && safeMediaUrl ? (
              <video
                src={safeMediaUrl}
                autoPlay
                muted
                playsInline
                controls
                onLoadedData={handleFilled}
                onError={() => handleFallback('no_fill', 'video_error')}
                className="w-full h-56 rounded-xl bg-[#050b14] object-contain"
              />
            ) : formatConfig.renderType === 'iframe' && safeMediaUrl ? (
              <SandboxedFrameHost
                renderType="iframe"
                src={safeMediaUrl}
                title={formatConfig.title || network.name}
                heightClass="h-56"
                onFilled={handleFilled}
                onEmptyOrBlocked={handleFallback}
              />
            ) : formatConfig.renderType === 'script' && rawCode ? (
              <SandboxedFrameHost
                renderType="script"
                srcDoc={buildSandboxedAdSrcDoc(rawCode)}
                title={formatConfig.title || network.name}
                heightClass="h-56"
                onFilled={handleFilled}
                onEmptyOrBlocked={handleFallback}
              />
            ) : (
              <div className="h-48 rounded-xl bg-gradient-to-br from-blue-600/15 via-emerald-500/10 to-slate-100 dark:to-[#0a1423] border border-slate-200 dark:border-[#1c2c42] flex flex-col items-center justify-center p-5 text-center gap-2">
                <Gift className="w-9 h-9 text-emerald-500" />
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
