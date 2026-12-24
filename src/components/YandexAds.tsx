import React, { useEffect, useId, useRef, useState } from 'react';
import { Coins, Gift, Megaphone, X } from 'lucide-react';
import {
  getLastInterstitialShownMs,
  hasAppOpenShownInSession,
  markAppOpenShownInSession,
  markInterstitialShown,
  recordYandexAdClick,
  recordYandexAdImpression,
  useYandexAds,
  YandexAdFormatKey,
} from '../config/yandexAdsConfig';

type FillStatus = 'idle' | 'loading' | 'filled' | 'empty';

/**
 * Check whether Yandex RTB injected visible ad markup/iframe into a container.
 */
function hasRenderedAdContent(el: HTMLElement | null): boolean {
  if (!el) return false;
  if (el.querySelector('iframe, img, ins, [id^="yandex_rtb"], yatag')) {
    return true;
  }
  return el.childElementCount > 0 && el.offsetHeight > 8;
}

interface YandexRtbUnitProps {
  format: YandexAdFormatKey;
  blockId: string;
  renderTo: string;
  /** Minimum height reserved while loading to prevent layout shift (CLS). */
  minHeightClass?: string;
  /** Auto-refresh interval in seconds (used by Banner Ads). */
  refreshSeconds?: number;
  /** Whether to defer loading until near the viewport via IntersectionObserver. */
  lazy?: boolean;
  /** Extra classes applied to the inner container div. */
  className?: string;
  /** Callback when fill status changes (lets parent hide card/bar on no-fill). */
  onStatusChange?: (status: FillStatus) => void;
}

/**
 * Low-level safe renderer for Yandex RTB / AdFox units.
 * Uses window.yaContextCb.push(() => Ya.Context.AdvManager.render(...)) cleanly,
 * lazy-loads near the viewport, tracks local impressions/clicks, and reports
 * empty/blocked fills so parents can hide containers with zero white boxes.
 */
export function YandexRtbUnit({
  format,
  blockId,
  renderTo,
  minHeightClass = 'min-h-[90px]',
  refreshSeconds = 0,
  lazy = true,
  className = '',
  onStatusChange,
}: YandexRtbUnitProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(!lazy);
  const [refreshTick, setRefreshTick] = useState(0);
  const [status, setStatus] = useState<FillStatus>('idle');
  const impressionRecordedRef = useRef<string>('');
  const clickRecordedRef = useRef<number>(0);

  const updateStatus = (next: FillStatus) => {
    setStatus(next);
    onStatusChange?.(next);
  };

  // Lazy load: only initialize the ad unit when near the viewport.
  useEffect(() => {
    if (!lazy || inView) return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [lazy, inView]);

  // Optional auto-refresh (e.g. 30s for Banner Ads).
  useEffect(() => {
    if (!inView || !refreshSeconds || refreshSeconds < 15) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRefreshTick((prev) => prev + 1);
      }
    }, refreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [inView, refreshSeconds]);

  // Mount and render the Yandex RTB block safely.
  useEffect(() => {
    if (!inView || !blockId.trim()) return;
    const container = slotRef.current;
    if (!container) return;

    let cancelled = false;
    // Clear previous DOM before re-rendering (for auto-refresh ticks).
    container.innerHTML = '';
    updateStatus('loading');

    const safeMarkFilled = () => {
      if (cancelled) return;
      const runKey = `${format}:${renderTo}:${refreshTick}`;
      if (impressionRecordedRef.current !== runKey) {
        impressionRecordedRef.current = runKey;
        recordYandexAdImpression(format);
      }
      updateStatus('filled');
    };

    const observer = new MutationObserver(() => {
      if (hasRenderedAdContent(container)) {
        safeMarkFilled();
      }
    });
    observer.observe(container, { childList: true, subtree: true });

    try {
      window.yaContextCb = window.yaContextCb || [];
      window.yaContextCb.push(() => {
        if (cancelled) return;
        const advManager = window.Ya?.Context?.AdvManager;
        if (!advManager || typeof advManager.render !== 'function') {
          updateStatus('empty');
          return;
        }
        try {
          advManager.render({
            blockId: blockId.trim(),
            renderTo,
            onRender: () => {
              safeMarkFilled();
            },
            onError: () => {
              if (!cancelled) updateStatus('empty');
            },
          });
        } catch {
          if (!cancelled) updateStatus('empty');
        }
      });
    } catch {
      updateStatus('empty');
    }

    // Timeout guard: if blocked or no-fill after 4.5s, collapse cleanly (no blank box).
    const timeoutId = window.setTimeout(() => {
      if (cancelled) return;
      if (hasRenderedAdContent(container)) {
        safeMarkFilled();
      } else {
        updateStatus('empty');
      }
    }, 4500);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timeoutId);
    };
  }, [inView, blockId, renderTo, format, refreshTick]);

  // Track approximate click inside wrapper (works for regular click & iframe focus).
  const handleClickTrack = () => {
    const now = Date.now();
    if (now - clickRecordedRef.current < 1500) return;
    clickRecordedRef.current = now;
    recordYandexAdClick(format);
  };

  return (
    <div
      ref={wrapperRef}
      onClick={handleClickTrack}
      className={`w-full overflow-hidden transition-all ${
        status === 'empty' ? 'hidden h-0 min-h-0' : minHeightClass
      } ${className}`}
      data-yandex-format={format}
      data-yandex-status={status}
    >
      <div id={renderTo} ref={slotRef} className="w-full" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. BANNER ADS (Top feed, Desktop sidebar, Mobile sticky bottom)            */
/* -------------------------------------------------------------------------- */

interface YandexBannerAdProps {
  placement: 'top' | 'sidebar' | 'mobile-sticky';
  /** Optional explicit DOM ID (e.g. "ad-banner-top"). */
  id?: string;
  isAdmin: boolean;
}

export function YandexBannerAd({ placement, id, isAdmin }: YandexBannerAdProps) {
  const { settings } = useYandexAds();
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');
  const [dismissed, setDismissed] = useState(false);

  if (isAdmin || !settings.enabled.banner || dismissed) {
    return null;
  }

  const defaultId =
    placement === 'top'
      ? 'ad-banner-top'
      : placement === 'sidebar'
        ? 'ad-banner-sidebar'
        : 'ad-banner-mobile-sticky';
  const containerId = id || defaultId;
  const blockId = settings.blockIds.banner;
  const refreshSeconds = settings.bannerRefreshSeconds;
  const isHidden = fillStatus === 'empty';

  if (placement === 'mobile-sticky') {
    return (
      <div
        className={`lg:hidden fixed bottom-[60px] left-0 right-0 z-30 px-2 pb-1 pointer-events-none transition-opacity ${
          isHidden ? 'hidden' : 'opacity-100'
        }`}
      >
        <div
          className={`pointer-events-auto relative mx-auto max-w-lg rounded-xl overflow-hidden shadow-lg ${
            fillStatus === 'filled'
              ? 'bg-white/95 dark:bg-[#0e1a2b]/95 border border-slate-200 dark:border-[#1c2c42]'
              : 'bg-transparent border-transparent'
          }`}
        >
          {fillStatus === 'filled' && (
            <div className="flex items-center justify-between px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1c2c42]">
              <span>Sponsored</span>
              <button
                type="button"
                aria-label="Close ad"
                onClick={() => setDismissed(true)}
                className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          <YandexRtbUnit
            format="banner"
            blockId={blockId}
            renderTo={containerId}
            minHeightClass={fillStatus === 'filled' ? 'min-h-[50px]' : 'min-h-[50px]'}
            refreshSeconds={refreshSeconds}
            lazy={false}
            onStatusChange={setFillStatus}
          />
        </div>
      </div>
    );
  }

  if (placement === 'sidebar') {
    return (
      <section
        aria-label="Sponsored banner"
        className={`rounded-[14px] overflow-hidden transition-all ${
          isHidden
            ? 'hidden'
            : fillStatus === 'filled'
              ? 'bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] p-2.5'
              : 'bg-transparent border-0 p-0'
        }`}
      >
        {fillStatus === 'filled' && (
          <div className="flex items-center justify-between pb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            <span>Sponsored</span>
          </div>
        )}
        <YandexRtbUnit
          format="banner"
          blockId={blockId}
          renderTo={containerId}
          minHeightClass="min-h-[250px]"
          refreshSeconds={refreshSeconds}
          lazy
          onStatusChange={setFillStatus}
        />
      </section>
    );
  }

  // Top of feed banner ("ad-banner-top")
  return (
    <section
      aria-label="Sponsored top banner"
      className={`rounded-[14px] overflow-hidden transition-all ${
        isHidden
          ? 'hidden'
          : fillStatus === 'filled'
            ? 'bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] p-2.5'
            : 'bg-transparent border-0 p-0'
      }`}
    >
      {fillStatus === 'filled' && (
        <div className="flex items-center justify-between pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          <span>Sponsored</span>
        </div>
      )}
      <YandexRtbUnit
        format="banner"
        blockId={blockId}
        renderTo={containerId}
        minHeightClass="min-h-[90px]"
        refreshSeconds={refreshSeconds}
        lazy
        onStatusChange={setFillStatus}
      />
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. NATIVE ADS (Post-style Sponsored card inserted every N posts in feed)   */
/* -------------------------------------------------------------------------- */

interface YandexNativeAdCardProps {
  slotIndex: number;
  isAdmin: boolean;
}

export function YandexNativeAdCard({ slotIndex, isAdmin }: YandexNativeAdCardProps) {
  const { settings } = useYandexAds();
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');
  const reactId = useId().replace(/:/g, '');

  if (isAdmin || !settings.enabled.native) {
    return null;
  }

  const containerId = `ad-native-${slotIndex}-${reactId}`;
  const isHidden = fillStatus === 'empty';

  return (
    <article
      aria-label="Sponsored post"
      className={`rounded-[14px] overflow-hidden transition-all ${
        isHidden
          ? 'hidden'
          : fillStatus === 'filled'
            ? 'bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3'
            : 'h-auto min-h-0'
      }`}
    >
      {fillStatus === 'filled' && (
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                Sponsored
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                Recommended partner content
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-slate-100 dark:bg-[#142338] text-slate-500 dark:text-slate-300">
            Ad
          </span>
        </header>
      )}
      <YandexRtbUnit
        format="native"
        blockId={settings.blockIds.native}
        renderTo={containerId}
        minHeightClass={fillStatus === 'filled' ? 'min-h-[120px]' : 'min-h-[0px]'}
        lazy
        onStatusChange={setFillStatus}
      />
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. FEED ADS (Inside the post feed and inside expanded comments section)    */
/* -------------------------------------------------------------------------- */

interface YandexFeedAdProps {
  variant: 'feed' | 'comments';
  slotId: string;
  isAdmin: boolean;
}

export function YandexFeedAd({ variant, slotId, isAdmin }: YandexFeedAdProps) {
  const { settings } = useYandexAds();
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');
  const reactId = useId().replace(/:/g, '');

  if (isAdmin || !settings.enabled.feed) {
    return null;
  }

  const safeSlot = slotId.replace(/[^a-zA-Z0-9_-]/g, '');
  const containerId = `ad-feed-${variant}-${safeSlot}-${reactId}`;
  const isHidden = fillStatus === 'empty';

  return (
    <div
      aria-label="Sponsored feed ad"
      className={`overflow-hidden transition-all ${
        isHidden
          ? 'hidden'
          : fillStatus === 'filled'
            ? variant === 'comments'
              ? 'rounded-xl bg-slate-50 dark:bg-[#132238] border border-slate-200/80 dark:border-[#1c2c42] p-2.5 space-y-1.5'
              : 'rounded-[14px] bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] p-3 space-y-2'
            : ''
      }`}
    >
      {fillStatus === 'filled' && (
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          <span>Sponsored</span>
          <span>Feed</span>
        </div>
      )}
      <YandexRtbUnit
        format="feed"
        blockId={settings.blockIds.feed}
        renderTo={containerId}
        minHeightClass="min-h-[0px]"
        lazy
        onStatusChange={setFillStatus}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. INTERSTITIAL ADS (Full-screen on route change, 5s close, N-min cap)     */
/* -------------------------------------------------------------------------- */

interface YandexInterstitialAdProps {
  routeKey: string;
  isAdmin: boolean;
}

export function YandexInterstitialAd({ routeKey, isAdmin }: YandexInterstitialAdProps) {
  const { settings } = useYandexAds();
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');
  const prevRouteRef = useRef<string>(routeKey);
  const mountedRef = useRef(false);

  // Trigger on navigation to a new section (never on first load or login page).
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      prevRouteRef.current = routeKey;
      return;
    }

    if (routeKey === prevRouteRef.current) return;
    prevRouteRef.current = routeKey;

    if (isAdmin || !settings.enabled.interstitial) return;

    const lower = routeKey.toLowerCase();
    if (lower.includes('/login') || lower.includes('/auth') || lower.includes('/signin')) {
      return;
    }

    const cooldownMs = Math.max(1, settings.interstitialIntervalMinutes) * 60 * 1000;
    const elapsed = Date.now() - getLastInterstitialShownMs();
    if (elapsed < cooldownMs) return;

    markInterstitialShown(Date.now());
    setSecondsLeft(5);
    setFillStatus('idle');
    setOpen(true);
  }, [routeKey, isAdmin, settings.enabled.interstitial, settings.interstitialIntervalMinutes]);

  // 5-second countdown before Close (X) activates.
  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  // Auto-dismiss cleanly if no ad filled so the user is never blocked by an empty modal.
  useEffect(() => {
    if (open && fillStatus === 'empty') {
      setOpen(false);
    }
  }, [open, fillStatus]);

  if (!open || isAdmin || !settings.enabled.interstitial) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored interstitial"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0e1a2b] border border-[#1c2c42] shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1c2c42]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Megaphone className="w-4 h-4 text-blue-400" />
            <span>Sponsored</span>
          </div>
          {secondsLeft > 0 ? (
            <span className="px-2.5 py-1 rounded-lg bg-[#142338] text-xs font-semibold text-slate-300 tabular-nums">
              Close in {secondsLeft}s
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close ad"
              className="w-8 h-8 rounded-lg bg-[#142338] hover:bg-[#1d324f] text-slate-100 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="p-4 flex items-center justify-center min-h-[260px]">
          <YandexRtbUnit
            format="interstitial"
            blockId={settings.blockIds.interstitial}
            renderTo="ad-interstitial-modal"
            minHeightClass="min-h-[240px]"
            lazy={false}
            onStatusChange={setFillStatus}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. REWARDED ADS (Full-screen 15s timer; reward credited only on complete)  */
/* -------------------------------------------------------------------------- */

interface YandexRewardedAdModalProps {
  open: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onComplete: (coinsEarned: number) => void;
}

export function YandexRewardedAdModal({
  open,
  isAdmin,
  onClose,
  onComplete,
}: YandexRewardedAdModalProps) {
  const { settings } = useYandexAds();
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [completed, setCompleted] = useState(false);
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(15);
    setCompleted(false);
    setFillStatus('idle');
  }, [open]);

  useEffect(() => {
    if (!open || completed) return;
    if (secondsLeft <= 0) {
      setCompleted(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft, completed]);

  if (!open || isAdmin || !settings.enabled.rewarded) {
    return null;
  }

  const rewardAmount = settings.rewardedCoins;
  const progressPct = Math.min(100, Math.round(((15 - secondsLeft) / 15) * 100));

  const handleClaim = () => {
    if (!completed) return;
    onComplete(rewardAmount);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rewarded ad"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0e1a2b] border border-[#1c2c42] shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1c2c42]">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold">
              {completed ? `Reward ready: +${rewardAmount} coins` : `Watch ad for +${rewardAmount} coins`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={completed ? 'Close' : 'Close without reward'}
            className="w-8 h-8 rounded-lg bg-[#142338] hover:bg-[#1d324f] text-slate-200 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Countdown progress bar */}
        <div className="h-1.5 w-full bg-[#142338]">
          <div
            className="h-full bg-emerald-500 transition-all duration-1000 linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 space-y-4">
          <div className="min-h-[220px] rounded-xl bg-[#0b1628] border border-[#1c2c42] p-3 flex items-center justify-center overflow-hidden">
            <YandexRtbUnit
              format="rewarded"
              blockId={settings.blockIds.rewarded}
              renderTo="ad-rewarded-modal"
              minHeightClass="min-h-[200px]"
              lazy={false}
              onStatusChange={setFillStatus}
            />
            {fillStatus === 'empty' && (
              <div className="text-center space-y-2 py-8 px-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <Coins className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="text-sm font-bold text-slate-100">Sponsored Bonus Session</p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Keep this window open until the timer ends to earn +{rewardAmount} coins.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400 tabular-nums">
              {completed
                ? 'Timer completed! Claim your reward now.'
                : `Closing early cancels the reward (${secondsLeft}s remaining).`}
            </p>
            {completed ? (
              <button
                type="button"
                onClick={handleClaim}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Coins className="w-4 h-4" />
                <span>Claim +{rewardAmount}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#142338] hover:bg-[#1d324f] text-slate-300 text-xs font-semibold shrink-0 transition-colors"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. APP OPEN ADS (Shown once per session on first load, 5s close button)    */
/* -------------------------------------------------------------------------- */

interface YandexAppOpenAdProps {
  isAdmin: boolean;
}

export function YandexAppOpenAd({ isAdmin }: YandexAppOpenAdProps) {
  const { settings } = useYandexAds();
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [fillStatus, setFillStatus] = useState<FillStatus>('idle');

  useEffect(() => {
    if (isAdmin || !settings.enabled.appOpen) return;
    if (hasAppOpenShownInSession()) return;
    markAppOpenShownInSession();
    setSecondsLeft(5);
    setOpen(true);
  }, [isAdmin, settings.enabled.appOpen]);

  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  // Collapse automatically if Yandex does not fill the slot.
  useEffect(() => {
    if (open && fillStatus === 'empty') {
      setOpen(false);
    }
  }, [open, fillStatus]);

  if (!open || isAdmin || !settings.enabled.appOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="App open ad"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0e1a2b] border border-[#1c2c42] shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1c2c42]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Megaphone className="w-4 h-4 text-blue-400" />
            <span>Sponsored</span>
          </div>
          {secondsLeft > 0 ? (
            <span className="px-2.5 py-1 rounded-lg bg-[#142338] text-xs font-semibold text-slate-300 tabular-nums">
              Skip in {secondsLeft}s
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close app open ad"
              className="w-8 h-8 rounded-lg bg-[#142338] hover:bg-[#1d324f] text-slate-100 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="p-4 flex items-center justify-center min-h-[280px]">
          <YandexRtbUnit
            format="appOpen"
            blockId={settings.blockIds.appOpen}
            renderTo="ad-app-open-modal"
            minHeightClass="min-h-[260px]"
            lazy={false}
            onStatusChange={setFillStatus}
          />
        </div>
      </div>
    </div>
  );
}
