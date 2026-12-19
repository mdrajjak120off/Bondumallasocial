import React, { useEffect, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { LIMITS, Post, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { UserAvatar } from './Avatar';

interface ShareModalProps {
  post: Post | null;
  authorProfile?: UserProfile;
  currentUser: UserProfile;
  onClose: () => void;
  onCopyLink: (post: Post) => Promise<void>;
  onShareToFeed: (post: Post, caption: string) => Promise<void>;
}

export function ShareModal({
  post,
  authorProfile,
  currentUser,
  onClose,
  onCopyLink,
  onShareToFeed,
}: ShareModalProps) {
  const { t, formatTime, language } = useLanguage();
  const isBn = language === 'bn';
  const [caption, setCaption] = useState('');
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setCaption('');
    setCopied(false);
    setErrorMsg('');
    setSharing(false);
  }, [post?.id]);

  if (!post) return null;

  const originalAuthor = post.sharedPost?.originalAuthor || authorProfile?.displayName || post.authorName;
  const originalContent = post.sharedPost?.originalContent ?? post.text;
  const originalPhoto = post.sharedPost?.originalPhotoUrl ?? post.photoUrl;

  const handleCopy = async () => {
    setErrorMsg('');
    try {
      await onCopyLink(post);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg(isBn ? 'লিঙ্ক কপি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' : 'Could not copy link. Please try again.');
    }
  };

  const handleRepost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isBlocked) {
      setErrorMsg(isBn ? 'সীমাবদ্ধ অ্যাকাউন্ট থেকে শেয়ার করা যাবে না।' : 'Blocked accounts cannot share posts.');
      return;
    }
    setErrorMsg('');
    setSharing(true);
    try {
      await onShareToFeed(post, caption.trim().slice(0, LIMITS.POST_TEXT_MAX));
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : isBn ? 'ফিডে শেয়ার করা যায়নি।' : 'Could not share to feed.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('shareModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Option A: Copy Link */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('copyLinkBtn')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {`${window.location.origin}/post/${post.id}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t('copySuccess') : t('copyLinkBtn')}</span>
          </button>
        </div>

        {/* Option B: Share to Feed */}
        <form onSubmit={handleRepost} className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="sm" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{currentUser.displayName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('shareToFeedTitle')}</p>
            </div>
          </div>

          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={LIMITS.POST_TEXT_MAX}
            rows={3}
            placeholder={t('shareCaptionPlaceholder')}
            className="w-full resize-none rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />

          {/* Original Post Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{originalAuthor}</span>
              <span className="text-slate-400">{formatTime(post.createdAtMs)}</span>
            </div>
            {originalContent && (
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3 whitespace-pre-line">
                {originalContent}
              </p>
            )}
            {originalPhoto && (
              <img
                src={originalPhoto}
                alt={t('sharedPostOriginal')}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full max-h-40 object-cover rounded-lg"
              />
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={sharing}
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-200"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={sharing || currentUser.isBlocked}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>{sharing ? t('loading') : t('shareNowBtn')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
