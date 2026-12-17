import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Handshake,
  ImagePlus,
  Link2,
  PlaySquare,
  Send,
  X,
} from 'lucide-react';
import { LIMITS, LinkType, UserProfile } from '../types/social';
import { compressImageToDataUrl, detectLinkInfo } from '../lib/bangla';
import { UserAvatar } from './Avatar';

export interface ComposePostPayload {
  text: string;
  photoUrl: string;
  linkUrl: string;
  linkType: LinkType;
  visibility?: 'public' | 'draft';
  isBranded?: boolean;
  brandPartnerName?: string;
}

interface ComposeViewProps {
  currentUser: UserProfile;
  community?: { id: string; name: string };
  onCreatePost: (payload: ComposePostPayload) => Promise<void>;
  onDone?: () => void;
  compact?: boolean;
}

export function ComposeView({
  currentUser,
  community,
  onCreatePost,
  onDone,
  compact = false,
}: ComposeViewProps) {
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [rawLink, setRawLink] = useState('');
  const [isBranded, setIsBranded] = useState(false);
  const [brandPartnerName, setBrandPartnerName] = useState('');
  const [submitting, setSubmitting] = useState<'public' | 'draft' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const linkInfo = useMemo(() => detectLinkInfo(rawLink), [rawLink]);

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

  const submitPost = async (visibility: 'public' | 'draft') => {
    const cleanText = text.trim().slice(0, LIMITS.POST_TEXT_MAX);
    const trimmedLink = rawLink.trim();
    if (trimmedLink && !linkInfo.safeUrl) {
      setErrorMsg('অনুগ্রহ করে একটি সঠিক ওয়েব লিঙ্ক (http বা https) দিন।');
      return;
    }
    const cleanLinkUrl = linkInfo.safeUrl.slice(0, LIMITS.LINK_URL_MAX);
    const cleanLinkType: LinkType = cleanLinkUrl ? linkInfo.linkType : '';
    const cleanPartner = isBranded
      ? brandPartnerName.trim().slice(0, LIMITS.BRAND_PARTNER_MAX)
      : '';

    if (!cleanText && !photoUrl && !cleanLinkUrl) {
      setErrorMsg('পোস্টের জন্য কিছু লিখুন, ছবি যোগ করুন অথবা একটি লিঙ্ক যুক্ত করুন।');
      return;
    }
    setErrorMsg('');
    setSubmitting(visibility);
    try {
      await onCreatePost({
        text: cleanText,
        photoUrl,
        linkUrl: cleanLinkUrl,
        linkType: cleanLinkType,
        visibility,
        isBranded,
        brandPartnerName: cleanPartner,
      });
      setText('');
      setPhotoUrl('');
      setRawLink('');
      setShowLinkInput(false);
      setIsBranded(false);
      setBrandPartnerName('');
      onDone?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'পোস্ট প্রকাশ করা যায়নি।');
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPost('public');
  };

  const hasContent = Boolean(text.trim() || photoUrl || linkInfo.safeUrl);

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
    >
      {community && (
        <div className="text-xs font-semibold text-blue-700">
          {community.name}-এ পোস্ট করছেন
        </div>
      )}

      <div className="flex items-start gap-3">
        <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="md" />
        <div className="flex-1 min-w-0">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={LIMITS.POST_TEXT_MAX}
            rows={compact ? 3 : 5}
            placeholder={
              community
                ? `${community.name}-এ কিছু লিখুন...`
                : `${currentUser.displayName}, আপনার মনের কথা বন্ধুদের সাথে শেয়ার করুন...`
            }
            className="w-full resize-none rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Link Input & Live Preview */}
      {showLinkInput && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-blue-800 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>ওয়েবসাইট, ভিডিও বা YouTube লিঙ্ক পেস্ট করুন</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setShowLinkInput(false);
                setRawLink('');
              }}
              aria-label="লিঙ্ক সরান"
              className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="url"
            value={rawLink}
            onChange={(e) => setRawLink(e.target.value)}
            maxLength={LIMITS.LINK_URL_MAX}
            placeholder="https://youtube.com/... অথবা https://example.com"
            className="w-full min-h-[42px] rounded-xl bg-white border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />

          {linkInfo.safeUrl && (
            <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  {linkInfo.linkType === 'youtube' || linkInfo.linkType === 'video' ? (
                    <PlaySquare className="w-4 h-4" />
                  ) : (
                    <ExternalLink className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {linkInfo.linkType === 'youtube'
                      ? 'YouTube ভিডিও প্রিভিউ শনাক্ত হয়েছে'
                      : linkInfo.linkType === 'video'
                        ? 'সরাসরি ভিডিও লিঙ্ক শনাক্ত হয়েছে'
                        : linkInfo.domain}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{linkInfo.safeUrl}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Branded Content Disclosure Input */}
      {isBranded && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-indigo-800 flex items-center gap-1.5">
              <Handshake className="w-3.5 h-3.5" />
              <span>ব্র্যান্ডেড কন্টেন্ট / পেইড পার্টনারশিপ ট্যাগ</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setIsBranded(false);
                setBrandPartnerName('');
              }}
              aria-label="ব্র্যান্ড ট্যাগ সরান"
              className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={brandPartnerName}
            onChange={(e) => setBrandPartnerName(e.target.value)}
            maxLength={LIMITS.BRAND_PARTNER_MAX}
            placeholder="ব্র্যান্ড বা পার্টনারের নাম লিখুন (যেমন: শপবিডি / টেকবাংলা)..."
            className="w-full min-h-[40px] rounded-xl bg-white border border-indigo-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>
      )}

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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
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
            className="min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ImagePlus className="w-4 h-4" />
            <span>ছবি</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLinkInput((prev) => !prev)}
            className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              showLinkInput
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
            }`}
          >
            <Link2 className="w-4 h-4" />
            <span>লিঙ্ক</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBranded((prev) => !prev)}
            className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              isBranded
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
            }`}
          >
            <Handshake className="w-4 h-4" />
            <span>ব্র্যান্ড ট্যাগ</span>
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {!community && (
            <button
              type="button"
              disabled={submitting !== null || !hasContent}
              onClick={() => submitPost('draft')}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-200 transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4" />
              <span>{submitting === 'draft' ? 'সেভ হচ্ছে...' : 'ড্রাফট'}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={submitting !== null || !hasContent}
            className="min-h-[42px] px-4 sm:px-5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{submitting === 'public' ? 'প্রকাশ হচ্ছে...' : 'পোস্ট করুন'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
