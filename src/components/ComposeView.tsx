import React, { useMemo, useRef, useState } from 'react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import {
  AtSign,
  BarChart2,
  Bookmark,
  Briefcase,
  ExternalLink,
  Film,
  Globe,
  Handshake,
  ImagePlus,
  Link2,
  MapPin,
  PlaySquare,
  Send,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { storage } from '../lib/firebase';
import { LIMITS, LinkType, UserProfile } from '../types/social';
import {
  compressImageToDataUrl,
  detectLinkInfo,
  extractMentionIds,
  toSafeHttpUrl,
} from '../lib/bangla';
import {
  compressImageToFile,
  extractVideoMetadata,
  TELEGRAM_MAX_FILE_BYTES,
  TelegramBackupStatus,
  uploadMediaToTelegram,
  validateTelegramFileSize,
} from '../lib/telegramMedia';
import { useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

const MAX_VIDEO_BYTES = TELEGRAM_MAX_FILE_BYTES;

const FEELING_OPTIONS = [
  { id: '', labelBn: 'অনুভূতি', labelEn: 'Feeling', emoji: '' },
  { id: 'happy', labelBn: 'খুশি', labelEn: 'Happy', emoji: '😊' },
  { id: 'excited', labelBn: 'উচ্ছ্বসিত', labelEn: 'Excited', emoji: '🤩' },
  { id: 'grateful', labelBn: 'কৃতজ্ঞ', labelEn: 'Grateful', emoji: '🙏' },
  { id: 'blessed', labelBn: 'ধন্য', labelEn: 'Blessed', emoji: '✨' },
  { id: 'thoughtful', labelBn: 'ভাবুক', labelEn: 'Thoughtful', emoji: '🤔' },
  { id: 'sad', labelBn: 'মন খারাপ', labelEn: 'Sad', emoji: '😔' },
];

const BG_COLOR_OPTIONS = [
  { id: 'none', labelBn: 'রং: সাধারণ', labelEn: 'Color: Default', previewClass: '' },
  {
    id: 'blue',
    labelBn: 'রং: নীল',
    labelEn: 'Color: Blue',
    previewClass: 'bg-gradient-to-br from-[#1d4ed8] to-[#0ea5e9] text-white placeholder:text-white/75',
  },
  {
    id: 'emerald',
    labelBn: 'রং: সবুজ',
    labelEn: 'Color: Emerald',
    previewClass: 'bg-gradient-to-br from-[#047857] to-[#14b8a6] text-white placeholder:text-white/75',
  },
  {
    id: 'purple',
    labelBn: 'রং: বেগুনি',
    labelEn: 'Color: Purple',
    previewClass: 'bg-gradient-to-br from-[#6d28d9] to-[#ec4899] text-white placeholder:text-white/75',
  },
  {
    id: 'orange',
    labelBn: 'রং: কমলা',
    labelEn: 'Color: Orange',
    previewClass: 'bg-gradient-to-br from-[#c2410c] to-[#f59e0b] text-white placeholder:text-white/75',
  },
];

export interface ComposePostPayload {
  text: string;
  photoUrl: string;
  linkUrl: string;
  linkType: LinkType;
  visibility?: 'public' | 'draft';
  isBranded?: boolean;
  brandPartnerName?: string;
  mentions?: string[];
  checkIn?: string;
  telegramFileId?: string;
  telegramFileUniqueId?: string;
  telegramMessageId?: number;
  telegramMessageUrl?: string;
  telegramFileSize?: number;
  telegramBackupStatus?: TelegramBackupStatus;
  telegramMediaType?: 'image' | 'video' | 'short' | 'document' | 'text';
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
    telegramFileId?: string;
    telegramFileUniqueId?: string;
    telegramMessageId?: number;
    telegramMessageUrl?: string;
    telegramFileSize?: number;
    telegramBackupStatus?: TelegramBackupStatus;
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
  const { t, formatNumber, language } = useLanguage();
  const isBn = language === 'bn';
  const [composerMode, setComposerMode] = useState<'post' | 'short'>('post');
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoTelegramMeta, setPhotoTelegramMeta] = useState<{
    telegramFileId?: string;
    telegramFileUniqueId?: string;
    telegramMessageId?: number;
    telegramMessageUrl?: string;
    telegramFileSize?: number;
    telegramBackupStatus?: TelegramBackupStatus;
  } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [rawLink, setRawLink] = useState('');
  const [isBranded, setIsBranded] = useState(false);
  const [brandPartnerName, setBrandPartnerName] = useState('');
  const [feeling, setFeeling] = useState('');
  const [bgColor, setBgColor] = useState('none');
  const [privacy, setPrivacy] = useState<'public' | 'draft'>('public');
  const [showLocation, setShowLocation] = useState(false);
  const [locationText, setLocationText] = useState('');
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [showLifeEvent, setShowLifeEvent] = useState(false);
  const [lifeEventText, setLifeEventText] = useState('');
  const [showJobPost, setShowJobPost] = useState(false);
  const [jobRole, setJobRole] = useState('');
  const [jobSalary, setJobSalary] = useState('');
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
  const selectedBg = BG_COLOR_OPTIONS.find((c) => c.id === bgColor) || BG_COLOR_OPTIONS[0];
  const selectedFeeling = FEELING_OPTIONS.find((f) => f.id === feeling);

  if (currentUser.isBlocked) {
    return (
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-rose-200 dark:border-rose-900/50 p-5 text-center space-y-2">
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
    const sizeErr = validateTelegramFileSize(file);
    if (sizeErr) {
      setErrorMsg(sizeErr);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setUploadingPhoto(true);
    try {
      const compressedFile = await compressImageToFile(file, 1280, 0.82);
      try {
        const tgRes = await uploadMediaToTelegram({
          file: compressedFile,
          mediaType: 'image',
          username: currentUser.displayName,
          postId: 'pending',
        });
        setPhotoUrl(tgRes.proxyUrl);
        setPhotoTelegramMeta({
          telegramFileId: tgRes.fileId,
          telegramFileUniqueId: tgRes.fileUniqueId,
          telegramMessageId: tgRes.messageId,
          telegramMessageUrl: tgRes.messageUrl,
          telegramFileSize: tgRes.fileSize,
          telegramBackupStatus: 'synced',
        });
        setBgColor('none');
      } catch {
        // Fallback: keep compressed data URL so user never loses their post, and mark backup_pending.
        const compressedDataUrl = await compressImageToDataUrl(file);
        setPhotoUrl(compressedDataUrl);
        setPhotoTelegramMeta({ telegramBackupStatus: 'backup_pending' });
        setBgColor('none');
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleVideoFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (!file.type.startsWith('video/')) {
      setErrorMsg(
        isBn
          ? 'অনুগ্রহ করে একটি বৈধ ভিডিও ফাইল নির্বাচন করুন।'
          : 'Please select a valid video file.',
      );
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setErrorMsg(
        isBn
          ? 'ভিডিও ফাইলটি অবশ্যই ৫০ মেগাবাইটের নিচে হতে হবে।'
          : 'Video file must be under 50 MB.',
      );
      return;
    }
    setShortFile(file);
  };

  const submitPost = async (visibility: 'public' | 'draft') => {
    const feelingSuffix =
      selectedFeeling && selectedFeeling.id
        ? ` — ${isBn ? 'অনুভূতি' : 'feeling'}: ${selectedFeeling.emoji} ${isBn ? selectedFeeling.labelBn : selectedFeeling.labelEn}`
        : '';
    const extraParts: string[] = [];
    if (showLocation && locationText.trim()) {
      extraParts.push(`📍 ${isBn ? 'স্থান' : 'Check-in'}: ${locationText.trim()}`);
    }
    if (showLifeEvent && lifeEventText.trim()) {
      extraParts.push(`✨ ${isBn ? 'জীবনের ঘটনা' : 'Life Event'}: ${lifeEventText.trim()}`);
    }
    if (showJobPost && jobRole.trim()) {
      extraParts.push(
        `💼 ${isBn ? 'চাকরির বিজ্ঞপ্তি' : 'Job Opening'}: ${jobRole.trim()}${
          jobSalary.trim() ? ` (${jobSalary.trim()})` : ''
        }`,
      );
    }
    const filledPoll = showPoll ? pollOptions.map((o) => o.trim()).filter(Boolean) : [];
    if (filledPoll.length >= 2) {
      extraParts.push(
        `📊 ${isBn ? 'পোল' : 'Poll'}:\n${filledPoll.map((o, i) => `${i + 1}. ${o}`).join('\n')}`,
      );
    }
    const baseText = text.trim();
    const composed = [
      baseText ? `${baseText}${feelingSuffix}` : feelingSuffix.replace(/^ — /, ''),
      ...extraParts,
    ]
      .filter(Boolean)
      .join('\n\n');
    const cleanText = composed.slice(0, LIMITS.POST_TEXT_MAX);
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
        checkIn: showLocation ? locationText.trim().slice(0, 120) : '',
        ...(photoTelegramMeta || {}),
        telegramMediaType: photoUrl ? 'image' : cleanLinkType === 'video' ? 'video' : 'text',
      });
      setText('');
      setPhotoUrl('');
      setPhotoTelegramMeta(null);
      setRawLink('');
      setShowLinkInput(false);
      setIsBranded(false);
      setBrandPartnerName('');
      setFeeling('');
      setBgColor('none');
      setPrivacy('public');
      setShowLocation(false);
      setLocationText('');
      setShowPoll(false);
      setPollOptions(['', '']);
      setShowLifeEvent(false);
      setLifeEventText('');
      setShowJobPost(false);
      setJobRole('');
      setJobSalary('');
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
      const { duration, thumbnailFile } = await extractVideoMetadata(shortFile);
      const tgRes = await uploadMediaToTelegram({
        file: shortFile,
        mediaType: 'short',
        username: currentUser.displayName,
        postId: 'pending',
        duration,
        thumbnailFile,
        onProgress: (pct) => setUploadProgress(pct),
      });

      await onCreateShort({
        title: cleanTitle,
        videoUrl: tgRes.proxyUrl.slice(0, LIMITS.SHORT_VIDEO_URL_MAX),
        sourceType: 'upload',
        mentions,
        telegramFileId: tgRes.fileId,
        telegramFileUniqueId: tgRes.fileUniqueId,
        telegramMessageId: tgRes.messageId,
        telegramMessageUrl: tgRes.messageUrl,
        telegramFileSize: tgRes.fileSize,
        telegramBackupStatus: 'synced',
      });
      setShortTitle('');
      setShortFile(null);
      setUploadProgress(0);
      setComposerMode('post');
      onDone?.();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not upload video to Telegram. Please check server configuration.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (composerMode === 'short') {
      await submitShort();
    } else {
      await submitPost(community ? 'public' : privacy);
    }
  };

  const hasPostContent = Boolean(
    text.trim() || photoUrl || linkInfo.safeUrl || (selectedFeeling && selectedFeeling.id),
  );
  const hasShortContent = Boolean(
    (shortSourceMode === 'file' && shortFile) ||
      (shortSourceMode === 'url' && toSafeHttpUrl(shortRawUrl)),
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3"
    >
      {community && (
        <div className="text-xs font-semibold text-blue-600 dark:text-[#60a5fa]">
          {community.name}
        </div>
      )}

      {/* Main Avatar + Rounded Input + Mention Autocomplete */}
      <div className="flex items-start gap-3">
        <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="md" />
        <div className="flex-1 min-w-0 relative">
          {composerMode === 'post' ? (
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={LIMITS.POST_TEXT_MAX}
              rows={compact ? 2 : 3}
              placeholder={
                community
                  ? `${community.name} — ${t('composePlaceholder')}`
                  : isBn
                    ? `${currentUser.displayName}, আপনার মনে কী আছে? (@ দিয়ে কাউকে মেনশন করুন)`
                    : `${currentUser.displayName}, what's on your mind? (type @ to mention)`
              }
              className={`w-full resize-none rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors ${
                bgColor !== 'none' && !photoUrl
                  ? `${selectedBg.previewClass} border-transparent font-semibold text-center py-6 text-base`
                  : 'bg-slate-50 dark:bg-[#142338] border-slate-200 dark:border-[#243652] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400/80 focus:border-blue-500/60'
              }`}
            />
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ভিডিও / শর্টস আপলোড' : 'Upload Video / Short'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setComposerMode('post');
                    setErrorMsg('');
                  }}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {t('cancel')}
                </button>
              </div>
              <input
                type="text"
                value={shortTitle}
                onChange={(e) => setShortTitle(e.target.value)}
                maxLength={LIMITS.SHORT_TITLE_MAX}
                placeholder={t('shortTitlePlaceholder')}
                className="w-full min-h-[44px] rounded-2xl bg-slate-50 dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          )}

          {/* @Mention Autocomplete Dropdown */}
          {mentionSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 z-30 bg-white dark:bg-[#111f33] rounded-xl border border-slate-200 dark:border-[#1c2c42] shadow-xl py-1 max-h-52 overflow-y-auto">
              <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {t('composeTagFriend')}
              </div>
              {mentionSuggestions.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => handleInsertMention(u)}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-blue-50 dark:hover:bg-[#182a42] text-left transition-colors"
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
            <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-[#0b1829] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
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
                  className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-[#142338] flex items-center justify-center"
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
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              {linkInfo.safeUrl && (
                <div className="rounded-xl bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#1c2c42] p-2.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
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
              )}
            </div>
          )}

          {isBranded && (
            <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/40 dark:bg-[#1a1822] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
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
                  className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-[#142338] flex items-center justify-center"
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
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#142338] border border-orange-200 dark:border-orange-900/60 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>
          )}

          {showLocation && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-[#171625] p-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
              <input
                type="text"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                maxLength={100}
                placeholder={isBn ? 'আপনি এখন কোথায় আছেন?' : 'Where are you checking in?'}
                className="flex-1 min-h-[36px] rounded-lg bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  setShowLocation(false);
                  setLocationText('');
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {showPoll && (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-[#121c33] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <span className="flex items-center gap-1.5">
                  <BarChart2 className="w-3.5 h-3.5" />
                  {isBn ? 'পোল অপশনসমূহ' : 'Poll Options'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowPoll(false);
                    setPollOptions(['', '']);
                  }}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {pollOptions.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={opt}
                  maxLength={80}
                  onChange={(e) =>
                    setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={isBn ? `অপশন ${idx + 1}` : `Option ${idx + 1}`}
                  className="w-full min-h-[36px] rounded-lg bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              ))}
              {pollOptions.length < 4 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((prev) => [...prev, ''])}
                  className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  + {isBn ? 'আরও অপশন যোগ করুন' : 'Add Option'}
                </button>
              )}
            </div>
          )}

          {showLifeEvent && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-[#1a1822] p-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <input
                type="text"
                value={lifeEventText}
                onChange={(e) => setLifeEventText(e.target.value)}
                maxLength={120}
                placeholder={isBn ? 'যেমন: নতুন চাকরি, গ্র্যাজুয়েশন...' : 'e.g. Started a new job, Graduated...'}
                className="flex-1 min-h-[36px] rounded-lg bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  setShowLifeEvent(false);
                  setLifeEventText('');
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {showJobPost && (
            <div className="rounded-xl border border-cyan-200 dark:border-cyan-900/50 bg-cyan-50/40 dark:bg-[#10202e] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  {isBn ? 'চাকরির পোস্ট' : 'Job Opening Details'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowJobPost(false);
                    setJobRole('');
                    setJobSalary('');
                  }}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  maxLength={80}
                  placeholder={isBn ? 'পদের নাম *' : 'Job title *'}
                  className="min-h-[36px] rounded-lg bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3 text-xs text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={jobSalary}
                  onChange={(e) => setJobSalary(e.target.value)}
                  maxLength={60}
                  placeholder={isBn ? 'বেতন / স্থান (ঐচ্ছিক)' : 'Salary / Location (optional)'}
                  className="min-h-[36px] rounded-lg bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {photoUrl && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-[#1c2c42] bg-slate-100 dark:bg-[#142338]">
              <img
                src={photoUrl}
                alt={t('composeAddPhoto')}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full max-h-80 object-cover"
              />
              <button
                type="button"
                onClick={() => setPhotoUrl('')}
                aria-label={t('removePhoto')}
                className="absolute top-2 right-2 w-9 h-9 rounded-full bg-slate-950/75 text-white flex items-center justify-center hover:bg-slate-950 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Shorts / Video upload mode */}
      {composerMode === 'short' && (
        <div className="rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50/70 dark:bg-[#0b1628] p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShortSourceMode('file')}
              className={`min-h-[38px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                shortSourceMode === 'file'
                  ? 'bg-[#1877f2] text-white border-[#1877f2]'
                  : 'bg-white dark:bg-[#142338] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('shortFileTab')}</span>
            </button>
            <button
              type="button"
              onClick={() => setShortSourceMode('url')}
              className={`min-h-[38px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                shortSourceMode === 'url'
                  ? 'bg-[#1877f2] text-white border-[#1877f2]'
                  : 'bg-white dark:bg-[#142338] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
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
                className="w-full min-h-[76px] rounded-xl border-2 border-dashed border-blue-300 dark:border-[#224675] bg-blue-50/40 dark:bg-[#122b4d]/40 hover:bg-blue-50 dark:hover:bg-[#122b4d]/60 p-3 flex flex-col items-center justify-center gap-1 text-blue-700 dark:text-[#60a5fa]"
              >
                <Film className="w-5 h-5" />
                <span className="text-xs font-semibold">
                  {shortFile ? shortFile.name : t('shortPickFileBtn')}
                </span>
              </button>
              {submitting === 'short' && uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-[#142338] overflow-hidden">
                    <div
                      className="h-full bg-[#1877f2] transition-all"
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
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#142338] border border-slate-200 dark:border-[#243652] px-3.5 text-sm text-slate-900 dark:text-slate-100"
            />
          )}
        </div>
      )}

      {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}

      {/* Colored Action Chips Row (matching 11.png) */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-[#1c2c42] flex flex-wrap items-center gap-1 sm:gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            fileRef.current?.click();
          }}
          className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <ImagePlus className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'ছবি' : 'Photo'}</span>
        </button>

        {onCreateShort && !community && (
          <>
            <button
              type="button"
              onClick={() => {
                setComposerMode('short');
                setShortSourceMode('file');
                setErrorMsg('');
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                composerMode === 'short' && shortSourceMode === 'file'
                  ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
              }`}
            >
              <Video className="w-4 h-4 shrink-0" />
              <span>{isBn ? 'ভিডিও' : 'Video'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setComposerMode('short');
                setShortSourceMode('url');
                setErrorMsg('');
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                composerMode === 'short' && shortSourceMode === 'url'
                  ? 'bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400'
                  : 'text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-500/10'
              }`}
            >
              <Film className="w-4 h-4 shrink-0" />
              <span>{isBn ? 'শর্টস' : 'Shorts'}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setShowLinkInput((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            showLinkInput
              ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400'
              : 'text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-500/10'
          }`}
        >
          <Link2 className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'লিঙ্ক' : 'Link'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setIsBranded((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            isBranded
              ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
              : 'text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10'
          }`}
        >
          <Handshake className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'ব্র্যান্ড' : 'Brand'}</span>
        </button>

        <button
          type="button"
          onClick={triggerMentionPrefix}
          className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-[#3b82f6] hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors flex items-center gap-1 whitespace-nowrap"
        >
          <AtSign className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'মেনশন' : 'Tag / Mention'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setShowLocation((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
            showLocation
              ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
              : 'text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
          }`}
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'চেক-ইন' : 'Check-in'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setShowPoll((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
            showPoll
              ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
              : 'text-indigo-500 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
          }`}
        >
          <BarChart2 className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'পোল' : 'Poll'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setShowLifeEvent((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
            showLifeEvent
              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400'
              : 'text-amber-500 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'লাইফ ইভেন্ট' : 'Life Event'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setComposerMode('post');
            setShowJobPost((prev) => !prev);
          }}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
            showJobPost
              ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
              : 'text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-500/10'
          }`}
        >
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'চাকরি' : 'Job'}</span>
        </button>
      </div>

      {/* Bottom Controls Row: Feeling, Color, Privacy + Submit Button (matching 11.png) */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
        {composerMode === 'post' && (
          <>
            <select
              value={feeling}
              onChange={(e) => setFeeling(e.target.value)}
              aria-label={isBn ? 'অনুভূতি' : 'Feeling'}
              className="min-h-[34px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {FEELING_OPTIONS.map((opt) => (
                <option key={opt.id || 'none'} value={opt.id}>
                  {opt.emoji ? `${opt.emoji} ` : ''}
                  {isBn ? opt.labelBn : opt.labelEn}
                </option>
              ))}
            </select>

            <select
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              aria-label={isBn ? 'রং' : 'Background color'}
              className="min-h-[34px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {BG_COLOR_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isBn ? opt.labelBn : opt.labelEn}
                </option>
              ))}
            </select>

            {!community && (
              <div className="relative flex items-center">
                <Globe className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-2.5" />
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as 'public' | 'draft')}
                  aria-label={isBn ? 'প্রাইভেসি' : 'Privacy'}
                  className="min-h-[34px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] pl-7 pr-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  <option value="public">{isBn ? 'পাবলিক' : 'Public'}</option>
                  <option value="draft">{isBn ? 'খসড়া' : 'Draft'}</option>
                </select>
              </div>
            )}

            {!community && hasPostContent && privacy === 'public' && (
              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => submitPost('draft')}
                title={t('composeSaveDraftBtn')}
                className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#1b2f4b] flex items-center gap-1"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('composeSaveDraftBtn')}</span>
              </button>
            )}
          </>
        )}

        <button
          type="submit"
          disabled={
            submitting !== null ||
            (composerMode === 'post' ? !hasPostContent : !hasShortContent)
          }
          className="min-h-[36px] px-5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-55 whitespace-nowrap shadow-xs"
        >
          {submitting !== null && <Send className="w-3.5 h-3.5 animate-pulse" />}
          <span>
            {submitting !== null
              ? t('loading')
              : composerMode === 'short'
                ? t('uploadShortBtn')
                : isBn
                  ? 'পোস্ট করুন'
                  : t('composePublishBtn')}
          </span>
        </button>
      </div>
    </form>
  );
}
