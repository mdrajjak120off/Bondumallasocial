import React, { useMemo, useRef, useState } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import {
  AtSign,
  Bookmark,
  ExternalLink,
  Film,
  Handshake,
  ImagePlus,
  Link2,
  PlaySquare,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { storage } from '../lib/firebase';
import { LIMITS, LinkType, UserProfile } from '../types/social';
import {
  compressImageToDataUrl,
  detectLinkInfo,
  extractMentionIds,
  makeSafeId,
  toSafeHttpUrl,
} from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export interface ComposePostPayload {
  text: string;
  photoUrl: string;
  linkUrl: string;
  linkType: LinkType;
  visibility?: 'public' | 'draft';
  isBranded?: boolean;
  brandPartnerName?: string;
  mentions?: string[];
}

interface ComposeViewProps {
  currentUser: UserProfile;
  community?: { id: string; name: string };
  mentionCandidates?: UserProfile[];
  onCreatePost: (payload: ComposePostPayload) => Promise<void>;
  onCreateShort?: (payload: {
    title: string;
    videoUrl: string;
    sourceType: 'upload' | 'youtube' | 'direct';
    mentions?: string[];
  }) => Promise<void>;
  onDone?: () => void;
  compact?: boolean;
}

export function ComposeView({
  currentUser,
  community,
  mentionCandidates = [],
  onCreatePost,
  onCreateShort,
  onDone,
  compact = false,
}: ComposeViewProps) {
  const { t, formatNumber } = useLanguage();
  const [composerMode, setComposerMode] = useState<'post' | 'short'>('post');
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [rawLink, setRawLink] = useState('');
  const [isBranded, setIsBranded] = useState(false);
  const [brandPartnerName, setBrandPartnerName] = useState('');
  const [submitting, setSubmitting] = useState<'public' | 'draft' | 'short' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Shorts / Video unified fields
  const [shortTitle, setShortTitle] = useState('');
  const [shortSourceMode, setShortSourceMode] = useState<'url' | 'file'>('file');
  const [shortRawUrl, setShortRawUrl] = useState('');
  const [shortFile, setShortFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const videoFileRef = useRef<HTMLInputElement>(null);

  // Mention autocomplete state
  const activeFieldText = composerMode === 'post' ? text : shortTitle;
  const mentionQueryMatch = useMemo(() => {
    const m = activeFieldText.match(/(?:^|\s)@([^\s@\[\]()]{0,24})$/);
    return m ? m[1] : null;
  }, [activeFieldText]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQueryMatch === null || mentionCandidates.length === 0) return [];
    const q = mentionQueryMatch.trim().toLowerCase();
    return mentionCandidates
      .filter((u) => !u.isSample && !u.isBlocked && u.uid !== currentUser.uid)
      .filter((u) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          (u.nameLower || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [mentionQueryMatch, mentionCandidates, currentUser.uid]);

  const linkInfo = useMemo(() => detectLinkInfo(rawLink), [rawLink]);

  if (currentUser.isBlocked) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/50 p-5 text-center space-y-2">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
          {t('accountRestrictedDesc')}
        </p>
      </div>
    );
  }

  const handleInsertMention = (user: UserProfile) => {
    const token = `@[${user.displayName}](${user.uid}) `;
    const replacePattern = /(?:^|\s)@([^\s@\[\]()]{0,24})$/;
    if (composerMode === 'post') {
      setText((prev) =>
        prev.replace(replacePattern, (full) => {
          const leadingSpace = full.startsWith(' ') || full.startsWith('\n') ? full[0] : '';
          return `${leadingSpace}${token}`;
        }),
      );
      setTimeout(() => textareaRef.current?.focus(), 20);
    } else {
      setShortTitle((prev) =>
        prev.replace(replacePattern, (full) => {
          const leadingSpace = full.startsWith(' ') || full.startsWith('\n') ? full[0] : '';
          return `${leadingSpace}${token}`;
        }),
      );
    }
  };

  const triggerMentionPrefix = () => {
    if (composerMode === 'post') {
      setText((prev) => (prev && !/\s$/.test(prev) ? `${prev} @` : `${prev}@`));
      setTimeout(() => textareaRef.current?.focus(), 20);
    } else {
      setShortTitle((prev) => (prev && !/\s$/.test(prev) ? `${prev} @` : `${prev}@`));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoUrl(compressed);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleVideoFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (!file.type.startsWith('video/') || file.size > MAX_VIDEO_BYTES) {
      setErrorMsg(t('errorGeneric'));
      return;
    }
    setShortFile(file);
  };

  const submitPost = async (visibility: 'public' | 'draft') => {
    const cleanText = text.trim().slice(0, LIMITS.POST_TEXT_MAX);
    const trimmedLink = rawLink.trim();
    if (trimmedLink && !linkInfo.safeUrl) {
      setErrorMsg(t('errorGeneric'));
      return;
    }
    const cleanLinkUrl = linkInfo.safeUrl.slice(0, LIMITS.LINK_URL_MAX);
    const cleanLinkType: LinkType = cleanLinkUrl ? linkInfo.linkType : '';
    const cleanPartner = isBranded
      ? brandPartnerName.trim().slice(0, LIMITS.BRAND_PARTNER_MAX)
      : '';
    const mentions = extractMentionIds(cleanText);

    if (!cleanText && !photoUrl && !cleanLinkUrl) {
      setErrorMsg(t('composePlaceholder'));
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
        mentions,
      });
      setText('');
      setPhotoUrl('');
      setRawLink('');
      setShowLinkInput(false);
      setIsBranded(false);
      setBrandPartnerName('');
      onDone?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(null);
    }
  };

  const submitShort = async () => {
    if (!onCreateShort) return;
    const cleanTitle = shortTitle.trim().slice(0, LIMITS.SHORT_TITLE_MAX);
    const mentions = extractMentionIds(cleanTitle);
    setErrorMsg('');

    if (shortSourceMode === 'url') {
      const safeUrl = toSafeHttpUrl(shortRawUrl);
      if (!safeUrl) {
        setErrorMsg(t('shortUrlPlaceholder'));
        return;
      }
      const detected = detectLinkInfo(safeUrl);
      setSubmitting('short');
      try {
        await onCreateShort({
          title: cleanTitle,
          videoUrl: safeUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
          sourceType: detected.linkType === 'youtube' ? 'youtube' : 'direct',
          mentions,
        });
        setShortTitle('');
        setShortRawUrl('');
        setComposerMode('post');
        onDone?.();
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
      } finally {
        setSubmitting(null);
      }
      return;
    }

    if (!shortFile) {
      setErrorMsg(t('shortPickFileBtn'));
      return;
    }

    setSubmitting('short');
    setUploadProgress(5);
    try {
      const fileExt = shortFile.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'mp4';
      const fileRefPath = storageRef(
        storage,
        `shorts/${currentUser.uid}/${makeSafeId('short')}.${fileExt}`,
      );
      const task = uploadBytesResumable(fileRefPath, shortFile);
      const downloadUrl = await new Promise<string>((resolve, reject) => {
        task.on(
          'state_changed',
          (snap) => {
            const pct = Math.round((snap.bytesTransferred / Math.max(snap.totalBytes, 1)) * 100);
            setUploadProgress(pct);
          },
          (err) => reject(err),
          async () => {
            try {
              const url = await getDownloadURL(task.snapshot.ref);
              resolve(url);
            } catch (e) {
              reject(e);
            }
          },
        );
      });

      await onCreateShort({
        title: cleanTitle,
        videoUrl: downloadUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
        sourceType: 'upload',
        mentions,
      });
      setShortTitle('');
      setShortFile(null);
      setUploadProgress(0);
      setComposerMode('post');
      onDone?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (composerMode === 'short') {
      await submitShort();
    } else {
      await submitPost('public');
    }
  };

  const hasPostContent = Boolean(text.trim() || photoUrl || linkInfo.safeUrl);
  const hasShortContent = Boolean(
    (shortSourceMode === 'file' && shortFile) ||
      (shortSourceMode === 'url' && toSafeHttpUrl(shortRawUrl)),
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {community ? (
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {community.name}
          </div>
        ) : (
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
            {t('composeTitle')}
          </span>
        )}

        {onCreateShort && !community && (
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setComposerMode('post');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                composerMode === 'post'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t('profilePostsTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setComposerMode('short');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
                composerMode === 'short'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>{t('navShorts')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Avatar + Text Input + Mention Autocomplete */}
      <div className="flex items-start gap-3">
        <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="md" />
        <div className="flex-1 min-w-0 relative">
          {composerMode === 'post' ? (
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={LIMITS.POST_TEXT_MAX}
              rows={compact ? 3 : 4}
              placeholder={
                community
                  ? `${community.name} — ${t('composePlaceholder')}`
                  : `${currentUser.displayName}, ${t('whatsOnYourMind')}`
              }
              className="w-full resize-none rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          ) : (
            <input
              type="text"
              value={shortTitle}
              onChange={(e) => setShortTitle(e.target.value)}
              maxLength={LIMITS.SHORT_TITLE_MAX}
              placeholder={t('shortTitlePlaceholder')}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          )}

          {/* @Mention Autocomplete Dropdown */}
          {mentionSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 z-30 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl py-1 max-h-52 overflow-y-auto">
              <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {t('composeTagFriend')}
              </div>
              {mentionSuggestions.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => handleInsertMention(u)}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-blue-50 dark:hover:bg-slate-800 text-left transition-colors"
                >
                  <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {u.displayName}
                      </span>
                      {u.isVerified && <VerifiedBadge size="xs" />}
                    </div>
                    {u.city && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {u.city}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Post-specific extras */}
      {composerMode === 'post' && (
        <>
          {showLinkInput && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/30 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{t('composeAddLink')}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowLinkInput(false);
                    setRawLink('');
                  }}
                  aria-label={t('close')}
                  className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="url"
                value={rawLink}
                onChange={(e) => setRawLink(e.target.value)}
                maxLength={LIMITS.LINK_URL_MAX}
                placeholder="https://youtube.com/... / https://example.com"
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />

              {linkInfo.safeUrl && (
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      {linkInfo.linkType === 'youtube' || linkInfo.linkType === 'video' ? (
                        <PlaySquare className="w-4 h-4" />
                      ) : (
                        <ExternalLink className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {linkInfo.domain || t('composeAddLink')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {linkInfo.safeUrl}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {isBranded && (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5" />
                  <span>{t('composeBrandedToggle')}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsBranded(false);
                    setBrandPartnerName('');
                  }}
                  aria-label={t('close')}
                  className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={brandPartnerName}
                onChange={(e) => setBrandPartnerName(e.target.value)}
                maxLength={LIMITS.BRAND_PARTNER_MAX}
                placeholder={t('composeBrandNamePlaceholder')}
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}

          {photoUrl && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <img
                src={photoUrl}
                alt={t('composeAddPhoto')}
                referrerPolicy="no-referrer"
                className="w-full max-h-80 object-cover"
              />
              <button
                type="button"
                onClick={() => setPhotoUrl('')}
                aria-label={t('removePhoto')}
                className="absolute top-2 right-2 min-w-[40px] min-h-[40px] rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Shorts / Video upload mode inside Unified Composer */}
      {composerMode === 'short' && (
        <div className="rounded-xl border border-blue-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShortSourceMode('file')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                shortSourceMode === 'file'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('shortFileTab')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShortSourceMode('url')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                shortSourceMode === 'url'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{t('shortLinkTab')}</span>
            </button>
          </div>

          {shortSourceMode === 'file' ? (
            <div className="space-y-2">
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={handleVideoFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => videoFileRef.current?.click()}
                className="w-full min-h-[78px] rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-50 p-3 flex flex-col items-center justify-center gap-1 text-blue-700 dark:text-blue-300"
              >
                <Film className="w-5 h-5" />
                <span className="text-xs font-semibold">
                  {shortFile ? shortFile.name : t('shortPickFileBtn')}
                </span>
              </button>
              {submitting === 'short' && uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 text-right tabular-nums">
                    {t('uploadingLabel')} {formatNumber(uploadProgress)}%
                  </p>
                </div>
              )}
            </div>
          ) : (
            <input
              type="url"
              value={shortRawUrl}
              onChange={(e) => setShortRawUrl(e.target.value)}
              maxLength={LIMITS.SHORT_VIDEO_URL_MAX}
              placeholder={t('shortUrlPlaceholder')}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-slate-100"
            />
          )}
        </div>
      )}

      {errorMsg && <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {composerMode === 'post' && (
            <>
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
                className="min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{t('composeAddPhoto')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLinkInput((prev) => !prev)}
                className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  showLinkInput
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>{t('composeAddLink')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsBranded((prev) => !prev)}
                className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isBranded
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Handshake className="w-4 h-4" />
                <span>{t('brandedContentLabel')}</span>
              </button>
            </>
          )}

          {mentionCandidates.length > 0 && (
            <button
              type="button"
              onClick={triggerMentionPrefix}
              className="min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              <AtSign className="w-4 h-4 text-blue-600" />
              <span>{t('composeTagFriend')}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {composerMode === 'post' && !community && (
            <button
              type="button"
              disabled={submitting !== null || !hasPostContent}
              onClick={() => submitPost('draft')}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4" />
              <span>{submitting === 'draft' ? t('loading') : t('composeSaveDraftBtn')}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={
              submitting !== null ||
              (composerMode === 'post' ? !hasPostContent : !hasShortContent)
            }
            className="min-h-[42px] px-4 sm:px-5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting === 'public' || submitting === 'short'
                ? t('loading')
                : composerMode === 'short'
                  ? t('uploadShortBtn')
                  : t('composePublishBtn')}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
