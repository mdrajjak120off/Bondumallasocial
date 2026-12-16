import React, { useRef, useState } from 'react';
import { ImagePlus, Send, X } from 'lucide-react';
import { LIMITS, UserProfile } from '../types/social';
import { compressImageToDataUrl } from '../lib/bangla';
import { UserAvatar } from './Avatar';

interface ComposeViewProps {
  currentUser: UserProfile;
  onCreatePost: (text: string, photoUrl: string) => Promise<void>;
  onDone?: () => void;
  compact?: boolean;
}

export function ComposeView({
  currentUser,
  onCreatePost,
  onDone,
  compact = false,
}: ComposeViewProps) {
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (currentUser.isBlocked) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-5 text-center space-y-2">
        <p className="text-sm font-semibold text-rose-700">
          আপনার অ্যাকাউন্টটি অ্যাডমিন দ্বারা সাময়িকভাবে সীমাবদ্ধ করা হয়েছে।
        </p>
        <p className="text-xs text-slate-500">
          এই অবস্থায় নতুন পোস্ট বা মন্তব্য করা যাবে না।
        </p>
      </div>
    );
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoUrl(compressed);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'ছবি যুক্ত করা যায়নি।');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim().slice(0, LIMITS.POST_TEXT_MAX);
    if (!cleanText && !photoUrl) {
      setErrorMsg('পোস্টের জন্য কিছু লিখুন অথবা একটি ছবি যোগ করুন।');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onCreatePost(cleanText, photoUrl);
      setText('');
      setPhotoUrl('');
      onDone?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'পোস্ট প্রকাশ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start gap-3">
        <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="md" />
        <div className="flex-1 min-w-0">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={LIMITS.POST_TEXT_MAX}
            rows={compact ? 3 : 5}
            placeholder={`${currentUser.displayName}, আপনার মনের কথা বন্ধুদের সাথে শেয়ার করুন...`}
            className="w-full resize-none rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
      </div>

      {photoUrl && (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
          <img
            src={photoUrl}
            alt="নির্বাচিত ছবি"
            referrerPolicy="no-referrer"
            className="w-full max-h-80 object-cover"
          />
          <button
            type="button"
            onClick={() => setPhotoUrl('')}
            aria-label="ছবি সরান"
            className="absolute top-2 right-2 min-w-[40px] min-h-[40px] rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
      )}

      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-2 whitespace-nowrap"
        >
          <ImagePlus className="w-4 h-4" />
          <span>ছবি যোগ করুন</span>
        </button>

        <button
          type="submit"
          disabled={submitting || (!text.trim() && !photoUrl)}
          className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span>{submitting ? 'প্রকাশ হচ্ছে...' : 'পোস্ট করুন'}</span>
        </button>
      </div>
    </form>
  );
}
