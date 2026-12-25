import React, { useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Check, Copy, Eye, EyeOff, Globe, RefreshCw, X } from 'lucide-react';
import friendsBackdrop from '../assets/images/friends_login_backdrop_1797503819745.jpg';
import { mapAuthError } from '../lib/bangla';
import { auth, db, googleProvider } from '../lib/firebase';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';
import {
  backupUserToTelegram,
  enqueueTelegramRetry,
  getClientDeviceInfo,
  removeTelegramRetry,
} from '../lib/telegramMedia';
import { LanguageCode, LIMITS } from '../types/social';

const PRIMARY_LOGO_SRC = '/assets/aistudio/2_66909bc9.png';
const FALLBACK_LOGO_SRC = '/2.png';

async function syncUserDocAfterAuth(
  uid: string,
  displayName: string,
  email: string,
  photoUrl: string,
  fallbackName = 'Friend',
  loginMethod: 'google' | 'email' = 'email',
) {
  const cleanName = (displayName || email.split('@')[0] || fallbackName)
    .trim()
    .slice(0, LIMITS.DISPLAY_NAME_MAX);
  const username = (email.split('@')[0] || cleanName.toLowerCase().replace(/\s+/g, '') || 'member').slice(0, 80);
  const nameLower = `${cleanName} ${email.split('@')[0] || ''}`
    .trim()
    .toLowerCase()
    .slice(0, LIMITS.NAME_LOWER_MAX);

  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(
      userRef,
      {
        uid,
        displayName: cleanName,
        nameLower,
        bio: '',
        city: '',
        photoUrl: (photoUrl || '').slice(0, LIMITS.PHOTO_MAX),
        coverUrl: '',
        isBlocked: false,
        isSample: false,
        telegramBackupStatus: 'backup_pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    await setDoc(
      doc(db, `users/${uid}/private`, 'info'),
      {
        uid,
        email: (email || '').slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    // Non-blocking automatic Telegram backup on new user signup (never sends password or OTP).
    const signupPayload = {
      eventType: 'signup' as const,
      uid,
      name: cleanName,
      username,
      email: (email || '').slice(0, 160),
      photoUrl: (photoUrl || '').slice(0, LIMITS.PHOTO_MAX),
      loginMethod,
      deviceInfo: getClientDeviceInfo(),
      timestamp: new Date().toISOString(),
    };

    void (async () => {
      try {
        const tgRes = await backupUserToTelegram(signupPayload);
        await updateDoc(userRef, {
          telegramMessageId: tgRes.messageId,
          telegramMessageUrl: tgRes.messageUrl,
          telegramBackupStatus: 'synced',
          telegramBackupError: '',
          telegramLastBackupAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        });
        removeTelegramRetry(`user_signup_${uid}`);
      } catch (err: unknown) {
        const errMsg = (err instanceof Error ? err.message : 'Telegram signup backup failed.').slice(0, 300);
        enqueueTelegramRetry({
          id: `user_signup_${uid}`,
          kind: 'user_signup',
          uid,
          username: cleanName,
          userPayload: signupPayload,
          lastError: errMsg,
        });
        await updateDoc(userRef, {
          telegramBackupStatus: 'backup_pending',
          telegramBackupError: errMsg,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Non-fatal: retry queue will persist status once online.
        });
      }
    })();
  }
}

function BondhumelaLogo({
  className = 'w-14 h-14',
  alt,
}: {
  className?: string;
  alt?: string;
}) {
  const { t, language } = useLanguage();
  const [src, setSrc] = useState(PRIMARY_LOGO_SRC);
  const [failedAll, setFailedAll] = useState(false);
  const resolvedAlt = alt || t('brandName');

  if (failedAll) {
    return (
      <div
        className={`${className} rounded-full bg-[#064E3B] text-[#FBBF24] font-bold flex items-center justify-center select-none shadow-xs`}
        aria-label={resolvedAlt}
      >
        {language === 'bn' ? 'ব' : 'B'}
      </div>
    );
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
      className={className}
    />
  );
}

function generateSessionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${pick(3)}-${pick(3)}-${pick(4)}`;
}

function buildQrMatrix(seed: string, size = 25): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic pseudo-random fill outside finder zones and center logo cutout
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const centerMin = Math.floor(size / 2) - 3;
  const centerMax = Math.floor(size / 2) + 3;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      const inTiming = r === 6 || c === 6;
      const inCenterLogo = r >= centerMin && r <= centerMax && c >= centerMin && c <= centerMax;

      if (inTopLeft || inTopRight || inBottomLeft || inTiming) {
        continue;
      }
      if (inCenterLogo) {
        grid[r][c] = false;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 15) & 1) === 1;
    }
  }

  return grid;
}

function QrCodeBox({ code }: { code: string }) {
  const { t, language } = useLanguage();
  const size = 25;
  const matrix = useMemo(() => buildQrMatrix(code, size), [code]);

  return (
    <div className="relative w-[192px] h-[192px] sm:w-[208px] sm:h-[208px] rounded-2xl bg-white p-3.5 shadow-xl flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full"
        shapeRendering="crispEdges"
        role="img"
        aria-label={language === 'bn' ? `লগইন QR কোড ${code}` : `Login QR code ${code}`}
      >
        <rect width={size} height={size} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111827" /> : null,
          ),
        )}
      </svg>

      {/* Centered Bondhumela circular logo inside QR code */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-11 h-11 rounded-full bg-white p-0.5 shadow-sm flex items-center justify-center">
          <BondhumelaLogo
            className="w-full h-full rounded-full object-cover"
            alt={t('brandName')}
          />
        </div>
      </div>
    </div>
  );
}

export function AuthView() {
  const { language, setLanguage, t } = useLanguage();
  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Left-panel QR login code state
  const [qrCode, setQrCode] = useState<string>(() => generateSessionCode());
  const [copiedCode, setCopiedCode] = useState(false);

  // Sign-Up modal state
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupError, setSignupError] = useState('');

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    let mounted = true;
    getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user) {
          await syncUserDocAfterAuth(
            result.user.uid,
            result.user.displayName || '',
            result.user.email || '',
            result.user.photoURL || '',
            t('userBadge'),
            'google',
          );
        }
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        const code = (err as { code?: string })?.code || '';
        if (code) setErrorMsg(mapAuthError(code, language));
      });
    return () => {
      mounted = false;
    };
  }, [language]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(qrCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard might be blocked in iframe; ignore silently
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setSignupError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserDocAfterAuth(
        cred.user.uid,
        cred.user.displayName || '',
        cred.user.email || '',
        cred.user.photoURL || '',
        t('userBadge'),
        'google',
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        setInfoMsg(mapAuthError('auth/popup-blocked', language));
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr: unknown) {
          const redirCode = (redirErr as { code?: string })?.code || '';
          setErrorMsg(mapAuthError(redirCode, language));
        }
      } else {
        setErrorMsg(mapAuthError(code, language));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier || !password) {
      setErrorMsg(t('authEnterEmail'));
      return;
    }

    if (!cleanIdentifier.includes('@')) {
      setErrorMsg(t('authInvalidEmail'));
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanIdentifier, password);
      await syncUserDocAfterAuth(
        cred.user.uid,
        cred.user.displayName || '',
        cred.user.email || cleanIdentifier,
        cred.user.photoURL || '',
        t('userBadge'),
        'email',
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapAuthError(code, language));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    const cleanName = signupName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
    const cleanEmail = signupEmail.trim();

    if (!cleanName) {
      setSignupError(t('authEnterName'));
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setSignupError(t('authInvalidEmail'));
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError(t('authWeakPassword'));
      return;
    }

    setSignupLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, signupPassword);
      await updateProfile(cred.user, { displayName: cleanName });
      await syncUserDocAfterAuth(cred.user.uid, cleanName, cleanEmail, '', t('userBadge'), 'email');
      sendEmailVerification(cred.user).catch(() => {
        // Non-blocking verification email dispatch
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setSignupError(mapAuthError(code, language));
    } finally {
      setSignupLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');

    const cleanResetEmail = resetEmail.trim();
    if (!cleanResetEmail || !cleanResetEmail.includes('@')) {
      setResetError(t('authInvalidEmail'));
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanResetEmail);
      setResetSuccess(t('authResetSent'));
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setResetError(mapAuthError(code, language));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Panel: Lifestyle Photo + Dark Overlay + QR Code */}
      <section
        aria-label={t('authPhoneTitle')}
        className="order-2 lg:order-1 relative min-h-[440px] lg:min-h-screen overflow-hidden flex items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-amber-950 via-stone-900 to-slate-950"
      >
        <img
          src={friendsBackdrop}
          alt={t('brandTagline')}
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/45 to-black/60"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center text-center max-w-[300px]">
          <h2 className="text-white text-xl sm:text-[22px] font-semibold tracking-tight drop-shadow-sm mb-5">
            {t('authPhoneTitle')}
          </h2>

          <QrCodeBox code={qrCode} />

          <p className="mt-5 text-white/95 text-sm leading-relaxed drop-shadow-sm">
            {t('authQrSubtitle')}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              title={t('copyLinkBtn')}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-black/30 hover:bg-black/45 border border-white/15 text-white transition-colors cursor-pointer"
            >
              <span className="font-mono text-xl sm:text-[22px] font-bold tracking-wider">
                {qrCode}
              </span>
              {copiedCode ? (
                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <Copy className="w-4 h-4 text-white/75 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setQrCode(generateSessionCode())}
              title={t('update')}
              aria-label={t('update')}
              className="p-2 rounded-lg bg-black/30 hover:bg-black/45 border border-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          {copiedCode && (
            <span className="mt-1.5 text-xs text-emerald-300 font-medium">{t('copySuccess')}</span>
          )}
        </div>
      </section>

      {/* Right Panel: Pure White Clean Login Form */}
      <main className="order-1 lg:order-2 bg-white min-h-screen lg:min-h-0 flex flex-col items-center justify-between px-6 py-6 sm:px-10">
        {/* Top Language Switcher Bar */}
        <div className="w-full flex items-center justify-end">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
            <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <select
              aria-label={t('languageLabel')}
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="w-full max-w-[400px] my-auto flex flex-col items-center">
          <div className="mb-4">
            <BondhumelaLogo
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover shadow-xs"
              alt={t('brandName')}
            />
          </div>

          <h1 className="text-center text-xl sm:text-[22px] font-bold text-[#1C1E21] tracking-tight mb-6">
            {t('authLoginTitle')}
          </h1>

          {errorMsg && (
            <div
              role="alert"
              className="w-full mb-3.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="w-full mb-3.5 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-700 leading-relaxed"
            >
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="w-full space-y-3.5">
            <div>
              <input
                type="text"
                inputMode="email"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t('authEmailPlaceholder')}
                aria-label={t('authEmailPlaceholder')}
                maxLength={160}
                className="w-full h-[52px] rounded-xl border border-slate-300 bg-white px-4 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15 transition-colors"
              />
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('authPasswordPlaceholder')}
                aria-label={t('authPasswordPlaceholder')}
                className="w-full h-[52px] rounded-xl border border-slate-300 bg-white pl-4 pr-11 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={t('authPasswordPlaceholder')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[48px] rounded-full bg-[#0866FF] hover:bg-[#075CE5] active:bg-[#0652CC] text-white text-[15px] font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? t('authLoggingIn') : t('authLoginBtn')}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setResetEmail(identifier.includes('@') ? identifier.trim() : '');
              setResetError('');
              setResetSuccess('');
              setShowForgotModal(true);
            }}
            className="mt-4 text-sm font-medium text-[#1C1E21] hover:text-[#0866FF] hover:underline transition-colors cursor-pointer"
          >
            {t('authForgotPassword')}
          </button>

          <div className="w-full flex items-center gap-3 my-5 text-xs text-slate-400">
            <div className="h-px bg-slate-200 flex-1" />
            <span>{t('authOr')}</span>
            <div className="h-px bg-slate-200 flex-1" />
          </div>

          <div className="w-full space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full h-[46px] rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{t('authContinueGoogle')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSignupError('');
                setShowSignUpModal(true);
              }}
              className="w-full h-[46px] rounded-full border border-[#0866FF] bg-white hover:bg-blue-50/70 text-[#0866FF] text-[15px] font-semibold transition-colors cursor-pointer"
            >
              {t('authCreateNewAccount')}
            </button>
          </div>
        </div>

        {/* Bottom Brand Mark */}
        <footer className="pt-8 pb-1 flex items-center justify-center gap-2">
          <BondhumelaLogo className="w-5 h-5 rounded-full object-cover" alt={t('brandName')} />
          <span className="text-sm font-bold tracking-tight text-slate-800">{t('brandName')}</span>
        </footer>
      </main>

      {/* Sign-Up Modal */}
      {showSignUpModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signup-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-100">
              <div>
                <h2 id="signup-modal-title" className="text-xl font-bold text-slate-900">
                  {t('authCreateAccountTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('brandTagline')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSignUpModal(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSignUpSubmit} className="p-6 space-y-4">
              {signupError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {signupError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t('authFullNamePlaceholder')}
                </label>
                <input
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder={t('authFullNamePlaceholder')}
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  className="w-full h-[46px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t('authEmailPlaceholder')}
                </label>
                <input
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="name@example.com"
                  maxLength={160}
                  className="w-full h-[46px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t('authNewPasswordPlaceholder')}
                </label>
                <div className="relative">
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder={t('authNewPasswordPlaceholder')}
                    className="w-full h-[46px] rounded-xl border border-slate-300 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    aria-label={t('authPasswordPlaceholder')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signupLoading}
                className="w-full h-[46px] rounded-full bg-[#0866FF] hover:bg-[#075CE5] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {signupLoading ? t('authCreatingAccount') : t('authSignupBtn')}
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px bg-slate-200 flex-1" />
                <span>{t('authOr')}</span>
                <div className="h-px bg-slate-200 flex-1" />
              </div>

              <button
                type="button"
                disabled={loading || signupLoading}
                onClick={handleGoogleSignIn}
                className="w-full h-[44px] rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{t('authContinueGoogle')}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-100">
              <div>
                <h2 id="forgot-modal-title" className="text-lg font-bold text-slate-900">
                  {t('authResetTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('authResetDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleForgotPasswordSubmit} className="p-6 space-y-4">
              {resetError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {resetError}
                </div>
              )}

              {resetSuccess && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-700"
                >
                  {resetSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t('authResetEmailPlaceholder')}
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  maxLength={160}
                  className="w-full h-[46px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0866FF] focus:ring-2 focus:ring-[#0866FF]/15"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 h-[44px] rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="flex-1 h-[44px] rounded-full bg-[#0866FF] hover:bg-[#075CE5] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {resetLoading ? t('authSendingReset') : t('authSendResetBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
