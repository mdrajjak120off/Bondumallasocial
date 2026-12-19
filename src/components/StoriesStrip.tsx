import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  Plus,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { compressImageToDataUrl } from '../lib/bangla';
import { useLanguage } from '../lib/i18n';
import { UserProfile } from '../types/social';
import { UserAvatar, VerifiedBadge } from './Avatar';

const STORIES_STORAGE_KEY = 'bondhumela_stories_v1';
const STORY_TTL_MS = 24 * 60 * 60 * 1000;

const STORY_GRADIENTS = [
  'from-[#1e3a8a] via-[#1d4ed8] to-[#0ea5e9]',
  'from-[#4c1d95] via-[#6d28d9] to-[#ec4899]',
  'from-[#065f46] via-[#059669] to-[#14b8a6]',
  'from-[#9a3412] via-[#ea580c] to-[#f59e0b]',
  'from-[#881337] via-[#e11d48] to-[#fb7185]',
  'from-[#0f172a] via-[#1e293b] to-[#334155]',
];

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  authorVerified?: boolean;
  type: 'text' | 'image';
  text?: string;
  imageUrl?: string;
  gradientIndex: number;
  privacy?: 'public' | 'friends' | 'only_me';
  musicLabel?: string;
  filter?: 'none' | 'vivid' | 'bw' | 'warm';
  reactions?: Record<string, number>;
  createdAtMs: number;
}

const STORY_FILTER_CLASSES: Record<NonNullable<StoryItem['filter']>, string> = {
  none: '',
  vivid: 'contrast-125 saturate-150',
  bw: 'grayscale contrast-110',
  warm: 'sepia-[.35] saturate-125 brightness-105',
};

function loadActiveStories(): StoryItem[] {
  try {
    const raw = localStorage.getItem(STORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (s): s is StoryItem =>
        s &&
        typeof s.id === 'string' &&
        typeof s.authorId === 'string' &&
        typeof s.createdAtMs === 'number' &&
        now - s.createdAtMs < STORY_TTL_MS,
    );
  } catch {
    return [];
  }
}

function saveStories(stories: StoryItem[]) {
  try {
    localStorage.setItem(STORIES_STORAGE_KEY, JSON.stringify(stories));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function getSafeInitials(name: string, fallback: string): string {
  const clean = (name || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function StoryCardThumb({
  story,
  onClick,
}: {
  story: StoryItem;
  onClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const gradient = STORY_GRADIENTS[story.gradientIndex % STORY_GRADIENTS.length];

  useEffect(() => {
    setImgFailed(false);
  }, [story.imageUrl]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-[112px] sm:w-[118px] h-[178px] rounded-[14px] overflow-hidden shrink-0 border border-slate-200 dark:border-[#1c2c42] bg-[#0e1a2b] hover:border-blue-500/60 transition-all text-left"
    >
      {story.type === 'image' && story.imageUrl && !imgFailed ? (
        <img
          src={story.imageUrl}
          alt={story.authorName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${gradient} flex items-center justify-center p-2.5`}
        >
          {story.text ? (
            <p className="text-[11px] font-semibold text-white text-center line-clamp-5 leading-snug">
              {story.text}
            </p>
          ) : (
            <span className="text-xl font-bold text-white/90 select-none">
              {getSafeInitials(story.authorName, 'BM')}
            </span>
          )}
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 pointer-events-none" />

      <div className="absolute top-2.5 left-2.5 rounded-full p-0.5 bg-gradient-to-tr from-blue-500 to-cyan-400">
        <UserAvatar
          name={story.authorName}
          photoUrl={story.authorPhoto}
          size="xs"
          className="border-2 border-white dark:border-[#0e1a2b]"
        />
      </div>

      <div className="absolute bottom-2.5 left-2.5 right-2.5">
        <p className="text-[11px] font-semibold text-white truncate drop-shadow-xs">
          {story.authorName}
        </p>
      </div>
    </button>
  );
}

export function StoriesStrip({
  currentUser,
  usersMap,
}: {
  currentUser: UserProfile;
  usersMap?: Record<string, UserProfile>;
}) {
  const { language, formatNumber, formatTime } = useLanguage();
  const isBn = language === 'bn';
  const [stories, setStories] = useState<StoryItem[]>(() => loadActiveStories());
  const [createAvatarFailed, setCreateAvatarFailed] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [createMode, setCreateMode] = useState<'text' | 'image'>('text');
  const [storyText, setStoryText] = useState('');
  const [storyImage, setStoryImage] = useState('');
  const [gradientIndex, setGradientIndex] = useState(0);
  const [storyPrivacy, setStoryPrivacy] = useState<'public' | 'friends' | 'only_me'>('public');
  const [storyMusic, setStoryMusic] = useState('');
  const [storyFilter, setStoryFilter] = useState<NonNullable<StoryItem['filter']>>('none');
  const [formErr, setFormErr] = useState('');
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [viewerImgFailed, setViewerImgFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCreateAvatarFailed(false);
  }, [currentUser.photoUrl]);

  const activeStories = useMemo(() => {
    const now = Date.now();
    return stories
      .filter((s) => now - s.createdAtMs < STORY_TTL_MS)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [stories]);

  const viewingStory = viewingIndex !== null ? activeStories[viewingIndex] || null : null;

  useEffect(() => {
    setViewerImgFailed(false);
  }, [viewingStory?.id]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormErr('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setStoryImage(dataUrl);
    } catch (err) {
      setFormErr(
        err instanceof Error
          ? err.message
          : isBn
            ? 'ছবি লোড করা যায়নি।'
            : 'Could not load image.',
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePublishStory = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (createMode === 'text' && !storyText.trim()) {
      setFormErr(isBn ? 'স্টোরির টেক্সট লিখুন।' : 'Please enter story text.');
      return;
    }
    if (createMode === 'image' && !storyImage) {
      setFormErr(isBn ? 'একটি ছবি নির্বাচন করুন।' : 'Please select an image.');
      return;
    }
    const newStory: StoryItem = {
      id: `story_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      authorId: currentUser.uid,
      authorName: currentUser.displayName,
      authorPhoto: currentUser.photoUrl,
      authorVerified: currentUser.isVerified,
      type: createMode,
      text: storyText.trim().slice(0, 220),
      imageUrl: createMode === 'image' ? storyImage : undefined,
      gradientIndex,
      privacy: storyPrivacy,
      musicLabel: storyMusic.trim().slice(0, 60) || undefined,
      filter: storyFilter,
      reactions: {},
      createdAtMs: Date.now(),
    };
    const next = [newStory, ...activeStories];
    setStories(next);
    saveStories(next);
    setStoryText('');
    setStoryImage('');
    setStoryMusic('');
    setStoryFilter('none');
    setStoryPrivacy('public');
    setCreateMode('text');
    setCreatorOpen(false);
  };

  const handleReactStory = (storyId: string, emoji: string) => {
    const next = activeStories.map((s) => {
      if (s.id !== storyId) return s;
      const cur = s.reactions || {};
      return { ...s, reactions: { ...cur, [emoji]: (cur[emoji] || 0) + 1 } };
    });
    setStories(next);
    saveStories(next);
  };

  const handleDeleteStory = (id: string) => {
    const next = activeStories.filter((s) => s.id !== id);
    setStories(next);
    saveStories(next);
    setViewingIndex(null);
  };

  const resolvedViewerAuthor = viewingStory ? usersMap?.[viewingStory.authorId] : undefined;

  return (
    <>
      <section className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-3.5 sm:p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
            <Clock className="w-4 h-4 text-[#3b82f6] shrink-0" />
            <span>
              {isBn ? 'স্টোরিজ (২৪ ঘণ্টা)' : 'Stories (24h)'}
            </span>
            <span className="text-slate-400 font-normal">·</span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {isBn
                ? `সক্রিয় ${formatNumber(activeStories.length)}টি`
                : `${formatNumber(activeStories.length)} active`}
            </span>
          </div>
        </div>

        {/* Strip Content */}
        <div className="flex items-stretch gap-3 overflow-x-auto bm-scroll pb-0.5">
          {/* Create Story Card */}
          <button
            type="button"
            onClick={() => {
              setFormErr('');
              setCreatorOpen(true);
            }}
            className="group relative w-[112px] sm:w-[118px] h-[178px] rounded-[14px] overflow-hidden shrink-0 border border-slate-200 dark:border-[#1c2c42] bg-slate-100 dark:bg-[#132238] hover:border-blue-500/60 transition-colors flex flex-col"
          >
            {/* Safe Top Preview Area (never renders broken img) */}
            <div className="relative flex-1 w-full bg-gradient-to-br from-[#1b365d] via-[#172e4f] to-[#0e1f38] flex items-center justify-center overflow-hidden">
              {currentUser.photoUrl && !createAvatarFailed ? (
                <img
                  src={currentUser.photoUrl}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setCreateAvatarFailed(true)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 px-2 text-center">
                  <span className="w-11 h-11 rounded-full bg-[#24497a] text-blue-100 font-bold text-sm flex items-center justify-center border border-blue-400/25 select-none">
                    {getSafeInitials(currentUser.displayName, isBn ? 'ব' : 'BM')}
                  </span>
                  <span className="text-[11px] font-semibold text-blue-100/90 line-clamp-1">
                    {currentUser.displayName}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/15 pointer-events-none" />
            </div>

            {/* Bottom Label with Overlapping Blue Plus */}
            <div className="relative pt-5 pb-2.5 px-2 bg-white dark:bg-[#111f33] text-center">
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#1877f2] text-white border-[3px] border-white dark:border-[#111f33] flex items-center justify-center shadow-sm group-hover:bg-[#166fe5] transition-colors">
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 block leading-tight">
                {isBn ? 'স্টোরি তৈরি করুন' : 'Create Story'}
              </span>
            </div>
          </button>

          {/* Active Stories OR Empty State */}
          {activeStories.length > 0 ? (
            activeStories.map((story, idx) => (
              <StoryCardThumb
                key={story.id}
                story={story}
                onClick={() => setViewingIndex(idx)}
              />
            ))
          ) : (
            <div className="flex-1 min-w-[210px] min-h-[178px] rounded-[14px] border border-dashed border-slate-300 dark:border-[#243652] bg-slate-50/70 dark:bg-[#0a1424]/70 flex flex-col items-center justify-center text-center px-5 py-4 gap-1.5">
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                {isBn ? 'এখনো কোনো সক্রিয় স্টোরি নেই' : 'No active stories yet'}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                {isBn
                  ? 'ছবি, ভিডিও বা টেক্সট দিয়ে আপনার প্রথম ২৪ ঘণ্টার স্টোরি শেয়ার করুন।'
                  : 'Share your first 24-hour story with a photo or text.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Story Creator Modal */}
      {creatorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handlePublishStory}
            className="w-full max-w-md bg-white dark:bg-[#0e1a2b] border border-slate-200 dark:border-[#1c2c42] rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#1c2c42] flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'নতুন ২৪ ঘণ্টার স্টোরি' : 'Create 24-Hour Story'}
              </h3>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-[#142338] text-slate-500 dark:text-slate-400 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCreateMode('text')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                    createMode === 'text'
                      ? 'bg-[#122b4d] text-[#3b82f6] border-[#224675] dark:bg-[#122b4d] dark:text-[#60a5fa]'
                      : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>{isBn ? 'টেক্সট স্টোরি' : 'Text Story'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode('image')}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                    createMode === 'image'
                      ? 'bg-[#122b4d] text-[#3b82f6] border-[#224675] dark:bg-[#122b4d] dark:text-[#60a5fa]'
                      : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                  }`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ছবির স্টোরি' : 'Photo Story'}</span>
                </button>
              </div>

              {createMode === 'text' ? (
                <div className="space-y-3">
                  <div
                    className={`min-h-[200px] rounded-2xl bg-gradient-to-br ${STORY_GRADIENTS[gradientIndex]} p-5 flex items-center justify-center`}
                  >
                    <textarea
                      value={storyText}
                      onChange={(e) => setStoryText(e.target.value)}
                      maxLength={220}
                      rows={4}
                      placeholder={
                        isBn
                          ? 'আজকের বিশেষ মুহূর্ত বা ভাবনা লিখুন...'
                          : 'Share a thought or moment...'
                      }
                      className="w-full bg-transparent text-white placeholder:text-white/70 text-center text-lg font-bold resize-none focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 justify-center">
                    {STORY_GRADIENTS.map((grad, idx) => (
                      <button
                        key={grad}
                        type="button"
                        onClick={() => setGradientIndex(idx)}
                        aria-label={`Color ${idx + 1}`}
                        className={`w-7 h-7 rounded-full bg-gradient-to-br ${grad} border-2 transition-transform ${
                          gradientIndex === idx
                            ? 'border-white scale-110 ring-2 ring-blue-500'
                            : 'border-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                  {storyImage ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1c2c42] bg-slate-900">
                      <img
                        src={storyImage}
                        alt="Story preview"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full max-h-[260px] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setStoryImage('')}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[170px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#243652] bg-slate-50 dark:bg-[#0a1424] hover:border-blue-500/60 flex flex-col items-center justify-center gap-2 text-slate-600 dark:text-slate-300"
                    >
                      <ImagePlus className="w-7 h-7 text-emerald-500" />
                      <span className="text-xs font-semibold">
                        {isBn ? 'ছবি নির্বাচন করুন' : 'Choose a photo'}
                      </span>
                    </button>
                  )}
                  <input
                    type="text"
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    maxLength={140}
                    placeholder={isBn ? 'ক্যাপশন (ঐচ্ছিক)...' : 'Caption (optional)...'}
                    className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#142338] border border-slate-200 dark:border-[#1c2c42] px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(['none', 'vivid', 'bw', 'warm'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStoryFilter(f)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border capitalize ${
                          storyFilter === f
                            ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                            : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
                        }`}
                      >
                        {f === 'none' ? (isBn ? 'স্বাভাবিক' : 'Normal') : f === 'bw' ? 'B&W' : f}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={storyMusic}
                  onChange={(e) => setStoryMusic(e.target.value)}
                  maxLength={60}
                  placeholder={isBn ? '♫ মিউজিক / মুড (ঐচ্ছিক)' : '♫ Music tag (optional)'}
                  className="min-h-[36px] rounded-xl bg-slate-50 dark:bg-[#142338] border border-slate-200 dark:border-[#1c2c42] px-3 text-xs text-slate-900 dark:text-slate-100"
                />
                <select
                  value={storyPrivacy}
                  onChange={(e) => setStoryPrivacy(e.target.value as 'public' | 'friends' | 'only_me')}
                  className="min-h-[36px] rounded-xl bg-slate-50 dark:bg-[#142338] border border-slate-200 dark:border-[#1c2c42] px-2.5 text-xs font-medium text-slate-900 dark:text-slate-100"
                >
                  <option value="public">{isBn ? 'পাবলিক' : 'Public'}</option>
                  <option value="friends">{isBn ? 'বন্ধুরা' : 'Friends'}</option>
                  <option value="only_me">{isBn ? 'শুধু আমি' : 'Only Me'}</option>
                </select>
              </div>

              {formErr && <p className="text-xs text-rose-500 font-medium">{formErr}</p>}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreatorOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#142338] text-slate-700 dark:text-slate-300 text-xs font-semibold"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-semibold transition-colors"
                >
                  {isBn ? 'স্টোরি প্রকাশ করুন' : 'Share Story'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Story Viewer Modal */}
      {viewingStory && viewingIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm h-[76vh] max-h-[640px] rounded-2xl overflow-hidden bg-[#0e1a2b] border border-[#1c2c42] shadow-2xl flex flex-col">
            {/* Background */}
            {viewingStory.type === 'image' && viewingStory.imageUrl && !viewerImgFailed ? (
              <img
                src={viewingStory.imageUrl}
                alt={viewingStory.authorName}
                referrerPolicy="no-referrer"
                onError={() => setViewerImgFailed(true)}
                className={`absolute inset-0 w-full h-full object-cover ${
                  STORY_FILTER_CLASSES[viewingStory.filter || 'none']
                }`}
              />
            ) : (
              <div
                className={`absolute inset-0 bg-gradient-to-br ${STORY_GRADIENTS[viewingStory.gradientIndex % STORY_GRADIENTS.length]} flex items-center justify-center p-6`}
              >
                <p className="text-xl font-bold text-white text-center leading-relaxed break-words">
                  {viewingStory.text || viewingStory.authorName}
                </p>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/60 pointer-events-none" />

            {/* Top Header */}
            <div className="relative z-10 p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar
                  name={resolvedViewerAuthor?.displayName || viewingStory.authorName}
                  photoUrl={resolvedViewerAuthor?.photoUrl || viewingStory.authorPhoto}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate flex items-center gap-1">
                    <span className="truncate">
                      {resolvedViewerAuthor?.displayName || viewingStory.authorName}
                    </span>
                    {(resolvedViewerAuthor?.isVerified || viewingStory.authorVerified) && (
                      <VerifiedBadge size="xs" />
                    )}
                  </p>
                  <p className="text-[11px] text-white/75">{formatTime(viewingStory.createdAtMs)}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {viewingStory.authorId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={() => handleDeleteStory(viewingStory.id)}
                    aria-label={isBn ? 'স্টোরি মুছুন' : 'Delete story'}
                    className="w-8 h-8 rounded-full bg-black/50 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingIndex(null)}
                  aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                  className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bottom Caption, Music & Quick Reactions */}
            <div className="relative z-10 mt-auto p-4 space-y-2.5 text-center">
              {viewingStory.musicLabel && (
                <span className="inline-block rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white">
                  ♫ {viewingStory.musicLabel}
                </span>
              )}
              {viewingStory.type === 'image' && viewingStory.text && (
                <p className="text-sm font-medium text-white drop-shadow">{viewingStory.text}</p>
              )}
              <div className="flex items-center justify-center gap-1.5 pt-1">
                {['❤️', '😂', '😮', '👏', '🔥'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleReactStory(viewingStory.id, emoji)}
                    className="px-2.5 py-1 rounded-full bg-black/50 hover:bg-black/80 text-white text-sm transition-transform hover:scale-110 flex items-center gap-1"
                  >
                    <span>{emoji}</span>
                    {viewingStory.reactions?.[emoji] ? (
                      <span className="text-[11px] font-bold">
                        {formatNumber(viewingStory.reactions[emoji])}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Arrows */}
            {viewingIndex > 0 && (
              <button
                type="button"
                onClick={() => setViewingIndex(viewingIndex - 1)}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {viewingIndex < activeStories.length - 1 && (
              <button
                type="button"
                onClick={() => setViewingIndex(viewingIndex + 1)}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
