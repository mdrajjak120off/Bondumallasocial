import { LanguageCode, LIMITS, ReactionType, UserProfile } from '../types/social';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatRelativeTime(ms: number, lang: LanguageCode = 'en'): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (lang === 'bn') {
    if (diffSec < 60) return 'এইমাত্র';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${toBanglaDigits(diffMin)} মিনিট আগে`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${toBanglaDigits(diffHr)} ঘণ্টা আগে`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay === 1) return 'গতকাল';
    if (diffDay < 7) return `${toBanglaDigits(diffDay)} দিন আগে`;
    return new Date(ms).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  if (diffSec < 60) return lang === 'hi' ? 'अभी' : lang === 'ur' ? 'ابھی' : lang === 'ar' ? 'الآن' : lang === 'es' ? 'Ahora mismo' : lang === 'fr' ? "À l'instant" : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return lang === 'es' ? 'Ayer' : lang === 'fr' ? 'Hier' : 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString(lang === 'en' ? 'en-US' : lang, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBanglaTime(ms: number): string {
  return formatRelativeTime(ms, 'bn');
}

export const REACTION_CONFIG: Record<
  ReactionType,
  { label: string; emoji: string; textColor: string; bgTint: string }
> = {
  like: {
    label: 'Like',
    emoji: '👍',
    textColor: 'text-blue-600',
    bgTint: 'bg-blue-50',
  },
  love: {
    label: 'Love',
    emoji: '❤️',
    textColor: 'text-rose-600',
    bgTint: 'bg-rose-50',
  },
  haha: {
    label: 'Haha',
    emoji: '😂',
    textColor: 'text-amber-600',
    bgTint: 'bg-amber-50',
  },
  wow: {
    label: 'Wow',
    emoji: '😮',
    textColor: 'text-indigo-600',
    bgTint: 'bg-indigo-50',
  },
  sad: {
    label: 'Sad',
    emoji: '😢',
    textColor: 'text-slate-600',
    bgTint: 'bg-slate-100',
  },
};

export const REACTION_ORDER: ReactionType[] = ['like', 'love', 'haha', 'wow', 'sad'];

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function getPairId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_');
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 720,
  quality = 0.68,
  lang: LanguageCode = 'en',
): Promise<string> {
  const isBn = lang === 'bn';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(isBn ? 'ছবি পড়া যায়নি' : 'Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(isBn ? 'ছবি প্রসেস করা যায়নি' : 'Failed to process image'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error(isBn ? 'ক্যানভাস প্রস্তুত নয়' : 'Image canvas is unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let output = canvas.toDataURL('image/jpeg', quality);
        if (output.length > LIMITS.PHOTO_MAX - 10000) {
          output = canvas.toDataURL('image/jpeg', 0.45);
        }
        if (output.length > LIMITS.PHOTO_MAX) {
          reject(
            new Error(
              isBn
                ? 'ছবির আকার অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন'
                : 'Image is too large. Please choose a smaller image.',
            ),
          );
          return;
        }
        resolve(output);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function mapAuthError(code: string, lang: LanguageCode = 'en'): string {
  if (lang !== 'bn') {
    switch (code) {
      case 'auth/missing-email':
        return 'Please enter your email address.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-disabled':
        return 'This account has been temporarily disabled.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
      case 'auth/invalid-login-credentials':
        return 'Incorrect email or password.';
      case 'auth/email-already-in-use':
        return 'An account already exists with this email. Please log in.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in Firebase Console. Please use Google Sign-In.';
      case 'auth/popup-blocked':
        return 'Popup blocked by browser. Continuing with redirect sign-in...';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Sign-in window was closed. Please try again.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized in Firebase Authentication settings.';
      case 'auth/account-exists-with-different-credential':
        return 'This email is linked with another sign-in provider.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network connection error. Please check your internet and try again.';
      case 'auth/requires-recent-login':
        return 'Please log in again to complete this security action.';
      default:
        return 'Unable to sign in right now. Please try again shortly.';
    }
  }
  switch (code) {
    case 'auth/missing-email':
      return 'অনুগ্রহ করে আপনার ইমেইল ঠিকানা লিখুন।';
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি সাময়িকভাবে বন্ধ করা হয়েছে।';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট তৈরি করা হয়েছে। লগইন করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    case 'auth/operation-not-allowed':
      return 'Firebase কনসোলে ইমেইল/পাসওয়ার্ড সাইন-ইন চালু করা নেই। অনুগ্রহ করে Google দিয়ে প্রবেশ করুন অথবা কনসোল থেকে Email/Password চালু করুন।';
    case 'auth/popup-blocked':
      return 'ব্রাউজারে পপ-আপ ব্লক করা আছে। রিডাইরেক্টের মাধ্যমে লগইন চালু করা হচ্ছে...';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'লগইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    case 'auth/unauthorized-domain':
      return 'এই ডোমেইনটি Firebase Authentication-এ অনুমোদিত নয়। Firebase Console > Authentication > Settings > Authorized domains-এ ডোমেইনটি যুক্ত করুন।';
    case 'auth/account-exists-with-different-credential':
      return 'এই ইমেইলটি অন্য একটি লগইন পদ্ধতির সাথে যুক্ত আছে। সেই পদ্ধতি ব্যবহার করে প্রবেশ করুন।';
    case 'auth/too-many-requests':
      return 'অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে অনুরোধ স্থগিত হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগে সমস্যা হচ্ছে। নেটওয়ার্ক যাচাই করে আবার চেষ্টা করুন।';
    case 'auth/requires-recent-login':
      return 'নিরাপত্তার জন্য পুনরায় লগইন করে আবার চেষ্টা করুন।';
    default:
      return 'প্রবেশ করতে সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
}

export function mapAuthErrorBangla(code: string): string {
  return mapAuthError(code, 'bn');
}

export function toSafeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\/api\/telegram\/file\/[A-Za-z0-9_-]{8,256}(?:\?retry=\d+)?$/.test(trimmed)) {
    return trimmed;
  }
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function extractYouTubeId(rawUrl: string): string {
  const safe = toSafeHttpUrl(rawUrl);
  if (!safe) return '';
  try {
    const u = new URL(safe);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      return u.pathname.split('/').filter(Boolean)[0] || '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/shorts/')) {
        return u.pathname.split('/')[2] || '';
      }
      if (u.pathname.startsWith('/embed/')) {
        return u.pathname.split('/')[2] || '';
      }
      return u.searchParams.get('v') || '';
    }
    return '';
  } catch {
    return '';
  }
}

export function detectLinkInfo(rawUrl: string): {
  safeUrl: string;
  linkType: 'youtube' | 'video' | 'web' | '';
  domain: string;
  youtubeId: string;
} {
  const safeUrl = toSafeHttpUrl(rawUrl);
  if (!safeUrl) {
    return { safeUrl: '', linkType: '', domain: '', youtubeId: '' };
  }
  if (/^\/api\/telegram\/file\/[A-Za-z0-9_-]{8,256}(?:\?retry=\d+)?$/.test(safeUrl)) {
    return { safeUrl, linkType: 'video', domain: 'telegram-storage', youtubeId: '' };
  }
  try {
    const u = new URL(safeUrl);
    const domain = u.hostname.replace(/^www\./, '');
    const ytId = extractYouTubeId(safeUrl);
    if (ytId) {
      return { safeUrl, linkType: 'youtube', domain, youtubeId: ytId };
    }
    if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(u.pathname)) {
      return { safeUrl, linkType: 'video', domain, youtubeId: '' };
    }
    return { safeUrl, linkType: 'web', domain, youtubeId: '' };
  } catch {
    return { safeUrl: '', linkType: '', domain: '', youtubeId: '' };
  }
}

export function extractAsciiSlugCandidate(user: Pick<UserProfile, 'displayName' | 'nameLower'>): string {
  const source = (user.nameLower || user.displayName || '').toLowerCase();
  const asciiTokens = source.match(/[a-z0-9]+/g);
  if (!asciiTokens || asciiTokens.length === 0) return '';
  return asciiTokens.join('-').slice(0, 48);
}

export function getProfileSlug(
  user: Pick<UserProfile, 'uid' | 'displayName' | 'nameLower'>,
  allUsers: Pick<UserProfile, 'uid' | 'displayName' | 'nameLower'>[] = [],
): string {
  const candidate = extractAsciiSlugCandidate(user);
  if (!candidate || candidate === 'user' || candidate === 'sample') {
    return user.uid;
  }
  if (allUsers.length === 0) return candidate;
  const matches = allUsers.filter((u) => extractAsciiSlugCandidate(u) === candidate);
  return matches.length === 1 ? candidate : user.uid;
}

export function getProfilePath(
  userOrUid: Pick<UserProfile, 'uid' | 'displayName' | 'nameLower'> | string,
  allUsers: Pick<UserProfile, 'uid' | 'displayName' | 'nameLower'>[] = [],
): string {
  if (typeof userOrUid === 'string') {
    const found = allUsers.find((u) => u.uid === userOrUid);
    if (found) {
      return `/profile/${encodeURIComponent(getProfileSlug(found, allUsers))}`;
    }
    return `/profile/${encodeURIComponent(userOrUid)}`;
  }
  return `/profile/${encodeURIComponent(getProfileSlug(userOrUid, allUsers))}`;
}

export function resolveProfileByParam(
  rawParam: string | undefined,
  allUsers: UserProfile[],
): UserProfile | null {
  if (!rawParam) return null;
  let decoded = rawParam;
  try {
    decoded = decodeURIComponent(rawParam);
  } catch {
    decoded = rawParam;
  }
  const clean = decoded.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  const byUid = allUsers.find((u) => u.uid === clean);
  if (byUid) return byUid;

  const bySlug = allUsers.find((u) => getProfileSlug(u, allUsers).toLowerCase() === lower);
  if (bySlug) return bySlug;

  const byCandidate = allUsers.find((u) => extractAsciiSlugCandidate(u) === lower);
  if (byCandidate) return byCandidate;

  const byToken = allUsers.find((u) => {
    const tokens: string[] = (u.nameLower || '').toLowerCase().match(/[a-z0-9]+/g) || [];
    return tokens.includes(lower);
  });
  if (byToken) return byToken;

  const byDisplay = allUsers.find((u) => u.displayName.trim().toLowerCase() === lower);
  return byDisplay || null;
}

export type MentionSegment =
  | { type: 'text'; text: string }
  | { type: 'mention'; userId: string; displayName: string };

export function parseMentionSegments(text: string): MentionSegment[] {
  if (!text) return [];
  const regex = /@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g;
  const segments: MentionSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'mention',
      displayName: match[1],
      userId: match[2],
    });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'text', text: text.slice(lastIndex) });
  }
  return segments;
}

export function extractMentionIds(text: string): string[] {
  const ids = new Set<string>();
  const regex = /@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[2]) ids.add(match[2]);
  }
  return Array.from(ids).slice(0, 20);
}

export function stripMentionMarkup(text: string): string {
  return text.replace(/@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g, '@$1');
}

