import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { CheckCircle2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { mapAuthErrorBangla, toBanglaDigits } from '../lib/bangla';
import { BrandMark } from './Avatar';

interface AuthViewProps {
  unverifiedUser: User | null;
  onVerificationChecked: () => void;
}

export function AuthView({ unverifiedUser, onVerificationChecked }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapAuthErrorBangla(code));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('অনুগ্রহ করে ইমেইল ও পাসওয়ার্ড দিন।');
      return;
    }
    if (mode === 'signup' && !displayName.trim()) {
      setErrorMsg('আপনার নাম লিখুন।');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
        await sendEmailVerification(cred.user);
        setInfoMsg('আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে।');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapAuthErrorBangla(code));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedUser) return;
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await sendEmailVerification(unverifiedUser);
      setInfoMsg('ভেরিফিকেশন ইমেইল আবার পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স বা স্প্যাম ফোল্ডার দেখুন।');
    } catch {
      setErrorMsg('এই মুহূর্তে ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!unverifiedUser) return;
    setErrorMsg('');
    setLoading(true);
    try {
      await reload(unverifiedUser);
      if (auth.currentUser?.emailVerified) {
        onVerificationChecked();
      } else {
        setErrorMsg('আপনার ইমেইল এখনো যাচাই হয়নি। ইমেইলের লিংকে ক্লিক করে আবার চেষ্টা করুন।');
      }
    } catch {
      setErrorMsg('তথ্য রিফ্রেশ করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  if (unverifiedUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">ইমেইল যাচাই করুন</h1>
              <p className="text-sm text-slate-500">{unverifiedUser.email}</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            নিরাপদ কমিউনিটির জন্য বন্ধুমেলায় প্রবেশের আগে আপনার ইমেইল ঠিকানা যাচাই করা প্রয়োজন।
            আপনার ইনবক্সে পাঠানো লিংকে ক্লিক করে নিচের বাটনে চাপ দিন।
          </p>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-700">
              {infoMsg}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleRefreshVerification}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              <span>ইমেইল যাচাই করেছি, প্রবেশ করুন</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleResendVerification}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 transition-colors"
            >
              ভেরিফিকেশন ইমেইল আবার পাঠান
            </button>

            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full min-h-[44px] rounded-xl text-slate-500 text-sm font-medium hover:text-slate-700 transition-colors"
            >
              অন্য অ্যাকাউন্ট দিয়ে প্রবেশ করুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left editorial welcome */}
        <div className="lg:col-span-6 space-y-6 px-2">
          <div className="flex items-center gap-3">
            <BrandMark className="w-11 h-11" />
            <span className="font-display text-3xl font-bold text-blue-700 tracking-tight">
              বন্ধুমেলা
            </span>
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            বাংলাভাষী বন্ধুদের আন্তরিক ও নিরাপদ আড্ডার ঠিকানা
          </h1>

          <p className="text-base text-slate-600 leading-relaxed max-w-lg">
            মনের কথা ও ছবি শেয়ার করুন, বন্ধুদের সাথে ব্যক্তিগত বার্তায় যুক্ত থাকুন এবং
            পরিচ্ছন্ন বাংলা কমিউনিটিতে অংশ নিন।
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-1">
              <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>সুরক্ষিত গোপনীয়তা</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                এক-টু-এক চ্যাট কেবল দুজনের মধ্যেই সীমাবদ্ধ থাকে এবং কেবল আপনিই আপনার পোস্ট সম্পাদনা করতে পারবেন।
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-1">
              <div className="flex items-center gap-2 text-blue-600 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>সক্রিয় কমিউনিটি</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed tabular-nums">
                ইতোমধ্যে {toBanglaDigits(10)} জন সদস্য ও {toBanglaDigits(15)}টি নমুনা পোস্ট যুক্ত রয়েছে।
              </p>
            </div>
          </div>
        </div>

        {/* Right auth card */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5 max-w-md mx-auto">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                লগইন করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className={`flex-1 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                নতুন অ্যাকাউন্ট
              </button>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-3 transition-colors disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>Google দিয়ে প্রবেশ করুন</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px bg-slate-200 flex-1" />
              <span>অথবা ইমেইল দিয়ে</span>
              <div className="h-px bg-slate-200 flex-1" />
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 leading-relaxed">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-700 leading-relaxed">
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    আপনার পুরো নাম
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="যেমন: তানভীর হাসান"
                    maxLength={80}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ইমেইল ঠিকানা
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  maxLength={160}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  পাসওয়ার্ড
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60"
              >
                {loading
                  ? 'অপেক্ষা করুন...'
                  : mode === 'login'
                    ? 'ইমেইল দিয়ে লগইন'
                    : 'অ্যাকাউন্ট তৈরি করুন'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
