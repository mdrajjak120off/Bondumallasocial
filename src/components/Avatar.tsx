import React, { useState } from 'react';
import { useLanguage } from '../lib/i18n';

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
  'bg-blue-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-blue-700 text-white',
  'bg-cyan-700 text-white',
  'bg-slate-700 text-white',
];

function pickPalette(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i);
  }
  return AVATAR_PALETTES[sum % AVATAR_PALETTES.length];
}

export function VerifiedBadge({
  size = 'sm',
  className = '',
  title,
}: {
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  title?: string;
}) {
  const { language } = useLanguage();
  const resolvedTitle = title || (language === 'bn' ? 'ভেরিফাইড অ্যাকাউন্ট' : 'Verified Account');
  const dim = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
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

export function UserAvatar({
  name,
  photoUrl,
  size = 'md',
  className = '',
}: {
  name: string;
  photoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const sizeClass = {
    xs: 'w-7 h-7 text-xs',
    sm: 'w-9 h-9 text-sm',
    md: 'w-11 h-11 text-base',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-24 h-24 text-3xl',
  }[size];

  const { language } = useLanguage();
  const initial = (name || (language === 'bn' ? 'ব' : 'B')).trim().charAt(0);
  const palette = pickPalette(name || 'bondhumela');

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${palette} rounded-full flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
      aria-label={name}
    >
      {initial}
    </div>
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
