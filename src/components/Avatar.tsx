import React, { useEffect, useState } from 'react';
import { Check, Loader2, Shield, ShieldCheck, Star, UserPlus } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { resolveTelegramMediaUrl } from '../lib/telegramMedia';
import { getBadgeTypeLabel, UserProfile, VerifiedBadgeType } from '../types/social';

export const ONLINE_WINDOW_MS = 3 * 60 * 1000;

export function isUserActive(user?: Partial<UserProfile> | null): boolean {
  if (!user) return false;
  if (user.settings?.audience?.showActiveStatus === false) return false;
  if (!user.isOnline || !user.lastSeenMs) return false;
  return Date.now() - user.lastSeenMs < ONLINE_WINDOW_MS;
}

export function formatPresenceText(
  user: Partial<UserProfile> | null | undefined,
  language: string,
  formatTime: (ms: number) => string,
): string {
  const isBn = language === 'bn';
  if (!user || user.settings?.audience?.showActiveStatus === false) {
    return isBn ? 'অফলাইন' : 'Offline';
  }
  if (isUserActive(user)) {
    return isBn ? 'এখন সক্রিয়' : 'Active now';
  }
  if (user.lastSeenMs && user.lastSeenMs > 0) {
    return isBn
      ? `সক্রিয় ছিলেন ${formatTime(user.lastSeenMs)}`
      : `Active ${formatTime(user.lastSeenMs)}`;
  }
  return isBn ? 'অফলাইন' : 'Offline';
}

const PRIMARY_LOGO_SRC = '/assets/aistudio/2_66909bc9.png';
const FALLBACK_LOGO_SRC = '/2.png';

export function BondhumelaLogo({
  className = 'w-9 h-9',
  alt,
}: {
  className?: string;
  alt?: string;
}) {
  const { t } = useLanguage();
  const [src, setSrc] = useState(PRIMARY_LOGO_SRC);
  const [failedAll, setFailedAll] = useState(false);
  const resolvedAlt = alt || t('brandName');

  if (failedAll) {
    return <BrandMark className={className} />;
  }

  return (
    <img
      src={src}
      alt={resolvedAlt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (src === PRIMARY_LOGO_SRC) {
          setSrc(FALLBACK_LOGO_SRC);
        } else {
          setFailedAll(true);
        }
      }}
      className={`${className} rounded-full object-cover shrink-0`}
    />
  );
}

export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#2563EB" />
      <circle cx="15" cy="16" r="4.2" fill="#FFFFFF" />
      <circle cx="25.5" cy="16" r="3.6" fill="#BFDBFE" />
      <path
        d="M8.5 29.5C8.5 24.8 11.4 22 15 22C18.6 22 21.5 24.8 21.5 29.5"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M22.5 29C22.8 25.3 24.8 23 27.5 23C30.2 23 32 25.3 32 29"
        stroke="#BFDBFE"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const AVATAR_PALETTES = [
  'bg-[#102a4c] text-[#60a5fa] border border-[#1d3e6a]',
  'bg-sky-700 text-white',
  'bg-indigo-700 text-white',
  'bg-blue-700 text-white',
  'bg-teal-700 text-white',
  'bg-slate-700 text-white',
];

function pickPalette(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i);
  }
  return AVATAR_PALETTES[sum % AVATAR_PALETTES.length];
}

function getInitials(name: string, fallback: string): string {
  const clean = (name || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function CreatorBadge({
  size = 'sm',
  className = '',
  title,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}) {
  const { language } = useLanguage();
  const resolvedTitle = title || getBadgeTypeLabel('creator', language === 'bn');
  const dim = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }[size];
  const gradId = `bm-creator-grad-${size}`;
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      title={resolvedTitle}
      aria-label={resolvedTitle}
    >
      <svg viewBox="0 0 24 24" className={dim} fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3B6B" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        <path
          d="M12 1.8L14.8 3.6L18.1 3.7L19.4 6.8L22 9L21.3 12.2L22 15.5L19.4 17.7L18.1 20.8L14.8 20.9L12 22.7L9.2 20.9L5.9 20.8L4.6 17.7L2 15.5L2.7 12.2L2 9L4.6 6.8L5.9 3.7L9.2 3.6L12 1.8Z"
          fill={`url(#${gradId})`}
        />
        <path d="M9.8 8.3L16.3 12L9.8 15.7V8.3Z" fill="#FFFFFF" />
        <circle cx="17.8" cy="6.2" r="2.2" fill="#FFFFFF" />
        <path
          d="M16.9 6.2L17.5 6.8L18.7 5.5"
          stroke="#E11D48"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function ShortCreatorBadge({
  size = 'sm',
  className = '',
  title,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}) {
  const { language } = useLanguage();
  const resolvedTitle = title || getBadgeTypeLabel('short_creator', language === 'bn');
  const dim = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }[size];
  const gradId = `bm-short-grad-${size}`;
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      title={resolvedTitle}
      aria-label={resolvedTitle}
    >
      <svg viewBox="0 0 24 24" className={dim} fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="55%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        <rect x="2.2" y="2.2" width="19.6" height="19.6" rx="6.5" fill={`url(#${gradId})`} />
        <path
          d="M13.6 5.6L7.9 12.6H11.8L10.4 18.4L16.1 11.4H12.2L13.6 5.6Z"
          fill="#FFFFFF"
        />
        <circle cx="17.8" cy="6.2" r="2.2" fill="#FFFFFF" />
        <path
          d="M16.9 6.2L17.5 6.8L18.7 5.5"
          stroke="#A21CAF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function GamingBadge({
  size = 'sm',
  className = '',
  title,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}) {
  const { language } = useLanguage();
  const resolvedTitle = title || getBadgeTypeLabel('gaming', language === 'bn');
  const dim = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }[size];
  const gradId = `bm-gaming-grad-${size}`;
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      title={resolvedTitle}
      aria-label={resolvedTitle}
    >
      <svg viewBox="0 0 24 24" className={dim} fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <path
          d="M12 1.8L21 6.8V17.2L12 22.2L3 17.2V6.8L12 1.8Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M8.4 9.5H15.6C17.1 9.5 18.2 10.7 18.4 12.2L18.7 14.3C18.9 15.5 17.7 16.4 16.6 15.9L15 15.1C14.7 14.9 14.3 14.8 14 14.8H10C9.7 14.8 9.3 14.9 9 15.1L7.4 15.9C6.3 16.4 5.1 15.5 5.3 14.3L5.6 12.2C5.8 10.7 6.9 9.5 8.4 9.5Z"
          fill="#FFFFFF"
        />
        <path d="M8.2 12.1H10.2M9.2 11.1V13.1" stroke="#059669" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="14.7" cy="11.6" r="0.85" fill="#0891B2" />
        <circle cx="16.1" cy="12.7" r="0.85" fill="#059669" />
      </svg>
    </span>
  );
}

export function VerifiedBadge({
  size = 'sm',
  variant = 'blue',
  className = '',
  title,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: VerifiedBadgeType;
  className?: string;
  title?: string;
}) {
  const { language } = useLanguage();
  if (variant === 'creator') {
    return <CreatorBadge size={size} className={className} title={title} />;
  }
  if (variant === 'short_creator') {
    return <ShortCreatorBadge size={size} className={className} title={title} />;
  }
  if (variant === 'gaming') {
    return <GamingBadge size={size} className={className} title={title} />;
  }
  const resolvedTitle = title || (language === 'bn' ? 'ভেরিফাইড অ্যাকাউন্ট' : 'Verified Account');
  const dim = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }[size];
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 align-middle ${className}`}
      title={resolvedTitle}
      aria-label={resolvedTitle}
    >
      <svg viewBox="0 0 24 24" className={dim} fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10.5" fill="#1877F2" />
        <path
          d="M8 12.4L10.7 15.1L16.3 9.2"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function UserBadges({
  user,
  size = 'xs',
  showLabels = false,
  className = '',
}: {
  user?: Partial<UserProfile> | null;
  size?: 'xs' | 'sm' | 'md';
  showLabels?: boolean;
  className?: string;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  if (!user) return null;

  const rawBadgeType = user.badgeType;
  const resolvedVerifiedBadge: VerifiedBadgeType =
    rawBadgeType && rawBadgeType !== 'none'
      ? rawBadgeType
      : user.isVerified
        ? 'blue'
        : 'none';

  const isVerified = resolvedVerifiedBadge !== 'none';
  const isAdminBadge = user.role === 'admin';
  const isModeratorBadge = !isAdminBadge && (Boolean(user.isModerator) || user.role === 'moderator');
  const isPopular = Boolean(user.isPopular);

  if (!isVerified && !isAdminBadge && !isModeratorBadge && !isPopular) return null;

  const iconDim = {
    xs: 'w-2.5 h-2.5',
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
  }[size];

  const chipPad = showLabels
    ? 'px-1.5 py-0.5 text-[10px] font-bold gap-1'
    : size === 'md'
      ? 'w-5 h-5 justify-center'
      : size === 'sm'
        ? 'w-4 h-4 justify-center'
        : 'w-3.5 h-3.5 justify-center';

  const verifiedPillStyle =
    resolvedVerifiedBadge === 'creator'
      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70'
      : resolvedVerifiedBadge === 'short_creator'
        ? 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/70'
        : resolvedVerifiedBadge === 'gaming'
          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70'
          : '';

  return (
    <span className={`inline-flex items-center gap-1 align-middle shrink-0 flex-wrap ${className}`}>
      {isVerified &&
        (showLabels && resolvedVerifiedBadge !== 'blue' ? (
          <span
            className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold gap-1 shrink-0 ${verifiedPillStyle}`}
            title={getBadgeTypeLabel(resolvedVerifiedBadge, isBn)}
          >
            <VerifiedBadge size={size} variant={resolvedVerifiedBadge} />
            <span>{getBadgeTypeLabel(resolvedVerifiedBadge, isBn)}</span>
          </span>
        ) : (
          <VerifiedBadge size={size} variant={resolvedVerifiedBadge} />
        ))}
      {isAdminBadge && (
        <span
          title={isBn ? 'অ্যাডমিন' : 'Admin'}
          aria-label={isBn ? 'অ্যাডমিন' : 'Admin'}
          className={`inline-flex items-center rounded-full bg-rose-600 text-white shrink-0 ${chipPad}`}
        >
          <ShieldCheck className={iconDim} />
          {showLabels && <span>{isBn ? 'অ্যাডমিন' : 'Admin'}</span>}
        </span>
      )}
      {isModeratorBadge && (
        <span
          title={isBn ? 'মডারেটর' : 'Moderator'}
          aria-label={isBn ? 'মডারেটর' : 'Moderator'}
          className={`inline-flex items-center rounded-full bg-indigo-600 text-white shrink-0 ${chipPad}`}
        >
          <Shield className={iconDim} />
          {showLabels && <span>{isBn ? 'মডারেটর' : 'Mod'}</span>}
        </span>
      )}
      {isPopular && (
        <span
          title={isBn ? 'জনপ্রিয় ব্যক্তি' : 'Popular Person'}
          aria-label={isBn ? 'জনপ্রিয় ব্যক্তি' : 'Popular Person'}
          className={`inline-flex items-center rounded-full bg-amber-500 text-white shrink-0 ${chipPad}`}
        >
          <Star className={`${iconDim} fill-current`} />
          {showLabels && <span>{isBn ? 'জনপ্রিয়' : 'Popular'}</span>}
        </span>
      )}
    </span>
  );
}

export function FollowButton({
  isFollowing,
  loading = false,
  onToggle,
  compact = false,
  className = '',
}: {
  isFollowing: boolean;
  loading?: boolean;
  onToggle: () => void | Promise<void>;
  compact?: boolean;
  className?: string;
}) {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [hovered, setHovered] = useState(false);

  const label = isFollowing
    ? hovered
      ? isBn
        ? 'আনফলো'
        : 'Unfollow'
      : isBn
        ? 'ফলোয়িং'
        : 'Following'
    : isBn
      ? 'ফলো'
      : 'Follow';

  return (
    <button
      type="button"
      disabled={loading}
      onClick={onToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`inline-flex items-center justify-center gap-1 font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
        compact
          ? 'min-h-[28px] px-2.5 rounded-lg text-[11px]'
          : 'min-h-[38px] px-3.5 rounded-xl text-xs'
      } ${
        isFollowing
          ? hovered
            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            : 'bg-slate-100 dark:bg-[#16263d] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#243957]'
          : 'bg-blue-600 text-white hover:bg-blue-700 border border-transparent'
      } ${className}`}
    >
      {loading ? (
        <Loader2 className={compact ? 'w-3 h-3 animate-spin' : 'w-3.5 h-3.5 animate-spin'} />
      ) : isFollowing ? (
        <Check className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      ) : (
        <UserPlus className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      )}
      <span>{label}</span>
    </button>
  );
}

export function UserAvatar({
  name,
  photoUrl,
  size = 'md',
  className = '',
  online = false,
  pictureGuard = false,
}: {
  name: string;
  photoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  online?: boolean;
  pictureGuard?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const sizeClass = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-9 h-9 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 text-3xl',
  }[size];

  const dotClass = {
    xs: 'w-2 h-2 border',
    sm: 'w-2.5 h-2.5 border-2',
    md: 'w-2.5 h-2.5 border-2',
    lg: 'w-3.5 h-3.5 border-2',
    xl: 'w-4 h-4 border-2',
  }[size];

  const shieldBadgeClass = {
    xs: 'w-3.5 h-3.5 -bottom-0.5 -right-0.5',
    sm: 'w-4 h-4 -bottom-0.5 -right-0.5',
    md: 'w-[18px] h-[18px] -bottom-0.5 -right-0.5',
    lg: 'w-6 h-6 bottom-0 right-0',
    xl: 'w-7 h-7 bottom-0.5 right-0.5',
  }[size];

  const shieldIconClass = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
  }[size];

  const { language } = useLanguage();
  const initials = getInitials(name, language === 'bn' ? 'ব' : 'BM');
  const palette = pickPalette(name || 'bondhumela');
  const guardRing = pictureGuard ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-white dark:ring-offset-[#0e1a2b]' : '';
  const resolvedAvatar = resolveTelegramMediaUrl(photoUrl, undefined, {
    id: name,
    kind: 'avatar',
  });

  const avatarEl =
    resolvedAvatar.url && !failed ? (
      <img
        src={resolvedAvatar.url}
        alt={name}
        referrerPolicy="no-referrer"
        draggable={pictureGuard ? false : undefined}
        onContextMenu={pictureGuard ? (e) => e.preventDefault() : undefined}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-slate-200 dark:border-[#1c2c42] bg-slate-100 dark:bg-[#142338] ${guardRing} ${pictureGuard ? 'select-none' : ''} ${className}`}
      />
    ) : (
      <div
        className={`${sizeClass} ${palette} rounded-full flex items-center justify-center font-bold shrink-0 select-none ${guardRing} ${className}`}
        aria-label={name}
      >
        {initials}
      </div>
    );

  if (!online && !pictureGuard) return avatarEl;

  return (
    <span
      className="relative inline-flex shrink-0"
      onContextMenu={pictureGuard ? (e) => e.preventDefault() : undefined}
    >
      {avatarEl}
      {online && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 ${pictureGuard ? 'left-0' : 'right-0'} rounded-full bg-emerald-500 border-white dark:border-[#0e1a2b] ${dotClass}`}
        />
      )}
      {pictureGuard && (
        <span
          title={language === 'bn' ? 'প্রোফাইল পিকচার শিল্ড চালু' : 'Profile Picture Shield active'}
          className={`absolute ${shieldBadgeClass} rounded-full bg-blue-600 text-white border-2 border-white dark:border-[#0e1a2b] flex items-center justify-center shadow-xs pointer-events-none`}
        >
          <ShieldCheck className={shieldIconClass} />
        </span>
      )}
    </span>
  );
}

export function CoverBanner({
  coverUrl,
  alt,
  className = 'h-40 sm:h-52',
}: {
  coverUrl?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  if (coverUrl && !failed) {
    return (
      <div className={`relative w-full overflow-hidden bg-blue-950 ${className}`}>
        <img
          src={coverUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 ${className}`}
    >
      <svg
        viewBox="0 0 800 240"
        preserveAspectRatio="none"
        className="w-full h-full opacity-25"
        aria-hidden="true"
      >
        <circle cx="120" cy="60" r="140" fill="#93C5FD" />
        <circle cx="680" cy="180" r="180" fill="#DBEAFE" />
      </svg>
    </div>
  );
}
