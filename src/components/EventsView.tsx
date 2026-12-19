import React, { useMemo, useState } from 'react';
import {
  Cake,
  Calendar,
  Check,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  Plus,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { EventCategory, EventVisibility, SocialEvent, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';
import { toSafeHttpUrl } from '../lib/bangla';
import { UserAvatar } from './Avatar';

export interface CreateEventPayload {
  title: string;
  description: string;
  location: string;
  meetingLink: string;
  startDateIso: string;
  visibility: EventVisibility;
  category: EventCategory;
}

interface EventsViewProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  events: SocialEvent[];
  friends: UserProfile[];
  onCreateEvent: (payload: CreateEventPayload) => Promise<void>;
  onToggleRsvp: (event: SocialEvent, status: 'going' | 'interested') => Promise<void>;
  onDeleteEvent: (event: SocialEvent) => Promise<void>;
  onOpenProfile: (uid: string) => void;
}

type EventsTab = 'discover' | 'going' | 'interested' | 'online' | 'birthdays';

export function EventsView({
  currentUser,
  isAdmin,
  events,
  friends,
  onCreateEvent,
  onToggleRsvp,
  onDeleteEvent,
  onOpenProfile,
}: EventsViewProps) {
  const { language, formatNumber } = useLanguage();
  const isBn = language === 'bn';
  const [tab, setTab] = useState<EventsTab>('discover');
  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [startDateIso, setStartDateIso] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [visibility, setVisibility] = useState<EventVisibility>('public');
  const [category, setCategory] = useState<EventCategory>('community');

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (tab === 'going') return ev.goingIds.includes(currentUser.uid);
      if (tab === 'interested') return ev.interestedIds.includes(currentUser.uid);
      if (tab === 'online') return ev.visibility === 'online';
      return true;
    });
  }, [events, tab, currentUser.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg(isBn ? 'ইভেন্টের শিরোনাম লিখুন।' : 'Please enter an event title.');
      return;
    }
    if (meetingLink.trim() && !toSafeHttpUrl(meetingLink.trim())) {
      setErrorMsg(
        isBn ? 'সঠিক http/https মিটিং লিংক দিন।' : 'Please enter a valid http:// or https:// URL.',
      );
      return;
    }
    setSubmitting(true);
    try {
      await onCreateEvent({
        title: title.trim().slice(0, 120),
        description: description.trim().slice(0, 1000),
        location: location.trim().slice(0, 160),
        meetingLink: meetingLink.trim().slice(0, 600),
        startDateIso: startDateIso || new Date().toISOString().slice(0, 16),
        visibility,
        category,
      });
      setTitle('');
      setDescription('');
      setLocation('');
      setMeetingLink('');
      setCreateOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : isBn ? 'ইভেন্ট তৈরি হয়নি।' : 'Could not create event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRsvp = async (ev: SocialEvent, status: 'going' | 'interested') => {
    setBusyId(ev.id);
    try {
      await onToggleRsvp(ev, status);
    } finally {
      setBusyId(null);
    }
  };

  const formatEventDate = (iso: string) => {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleString(isBn ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const tabs: { id: EventsTab; label: string }[] = [
    { id: 'discover', label: isBn ? 'সব ইভেন্ট' : 'Discover' },
    { id: 'online', label: isBn ? 'অনলাইন' : 'Online' },
    { id: 'going', label: isBn ? 'যাচ্ছি' : 'Going' },
    { id: 'interested', label: isBn ? 'আগ্রহী' : 'Interested' },
    { id: 'birthdays', label: isBn ? 'জন্মদিন' : 'Birthdays' },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 dark:text-rose-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'ইভেন্টস ও জন্মদিন' : 'Events & Birthdays'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'পাবলিক, প্রাইভেট বা অনলাইন ইভেন্ট তৈরি করুন এবং RSVP দিন'
                  : 'Create public, private, or online events and RSVP with friends'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-[36px] px-4 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'ইভেন্ট তৈরি' : 'Create Event'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                tab === item.id
                  ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                  : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'birthdays' ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Cake className="w-4 h-4 text-pink-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'বন্ধুদের সাথে শুভেচ্ছা বিনিময়' : 'Friends Directory & Celebrations'}
            </h2>
          </div>
          {friends.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              {isBn ? 'এখনো কোনো বন্ধু যুক্ত নেই।' : 'Add friends to see their birthdays and updates.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1c2c42]">
              {friends.slice(0, 12).map((f) => (
                <div key={f.uid} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(f.uid)}
                    className="flex items-center gap-2.5 text-left min-w-0"
                  >
                    <UserAvatar name={f.displayName} photoUrl={f.photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {f.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {f.city || (isBn ? 'প্রোফাইলে গিয়ে শুভেচ্ছা জানান' : 'Visit profile to wish them')}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfile(f.uid)}
                    className="min-h-[32px] px-3 rounded-lg bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-300 text-xs font-semibold shrink-0"
                  >
                    {isBn ? 'শুভেচ্ছা' : 'Send Wish'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center space-y-2">
          <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {isBn ? 'কোনো ইভেন্ট পাওয়া যায়নি' : 'No events found yet'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? 'প্রথম ইভেন্ট তৈরি করে বন্ধুদের আমন্ত্রণ জানান।'
              : 'Create the first event and invite the community.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((ev) => {
            const isGoing = ev.goingIds.includes(currentUser.uid);
            const isInterested = ev.interestedIds.includes(currentUser.uid);
            const safeLink = ev.meetingLink ? toSafeHttpUrl(ev.meetingLink) : '';
            const canDelete = isAdmin || ev.creatorId === currentUser.uid;
            return (
              <div
                key={ev.id}
                className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 px-2.5 py-0.5 text-[11px] font-bold">
                      {ev.visibility === 'online' ? (
                        <Video className="w-3 h-3" />
                      ) : ev.visibility === 'private' ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <Globe className="w-3 h-3" />
                      )}
                      <span className="capitalize">{ev.visibility}</span> ·{' '}
                      <span className="capitalize">{ev.category}</span>
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title={isBn ? 'মুছুন' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-blue-600 dark:text-[#60a5fa]">
                      {formatEventDate(ev.startDateIso)}
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {ev.title}
                    </h3>
                  </div>

                  {ev.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                      {ev.description}
                    </p>
                  )}

                  {ev.location && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{ev.location}</span>
                    </p>
                  )}

                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-[#60a5fa] hover:underline break-all"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{isBn ? 'অনলাইন লিংক খুলুন' : 'Join / Event Link'}</span>
                    </a>
                  )}

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isBn ? 'আয়োজক:' : 'Hosted by'}{' '}
                    <button
                      type="button"
                      onClick={() => onOpenProfile(ev.creatorId)}
                      className="font-semibold text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      {ev.creatorName}
                    </button>{' '}
                    · {formatNumber(ev.goingIds.length)} {isBn ? 'যাচ্ছেন' : 'going'} ·{' '}
                    {formatNumber(ev.interestedIds.length)} {isBn ? 'আগ্রহী' : 'interested'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1c2c42]">
                  <button
                    type="button"
                    disabled={busyId === ev.id}
                    onClick={() => handleRsvp(ev, 'going')}
                    className={`flex-1 min-h-[34px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-colors ${
                      isGoing
                        ? 'bg-[#1877f2] text-white border-[#1877f2]'
                        : 'bg-slate-50 dark:bg-[#142338] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1c2c42]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isBn ? 'যাচ্ছি' : 'Going'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === ev.id}
                    onClick={() => handleRsvp(ev, 'interested')}
                    className={`flex-1 min-h-[34px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-colors ${
                      isInterested
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-50 dark:bg-[#142338] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1c2c42]'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>{isBn ? 'আগ্রহী' : 'Interested'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto bm-scroll"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'নতুন ইভেন্ট তৈরি করুন' : 'Create Event'}
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-[#142338] flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-950/40 rounded-xl p-2.5">
                {errorMsg}
              </p>
            )}

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder={isBn ? 'ইভেন্টের নাম *' : 'Event title *'}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-sm text-slate-900 dark:text-slate-100"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={isBn ? 'বিস্তারিত লিখুন...' : 'Event description...'}
              className="w-full rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] p-3 text-sm text-slate-900 dark:text-slate-100 resize-none"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as EventVisibility)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-2.5 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="public">{isBn ? 'পাবলিক' : 'Public'}</option>
                <option value="private">{isBn ? 'প্রাইভেট' : 'Private'}</option>
                <option value="online">{isBn ? 'অনলাইন' : 'Online'}</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-2.5 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                <option value="community">Community</option>
                <option value="gaming">Gaming</option>
                <option value="music">Music</option>
                <option value="business">Business</option>
                <option value="education">Education</option>
                <option value="sports">Sports</option>
                <option value="other">Other</option>
              </select>
            </div>

            <input
              type="datetime-local"
              value={startDateIso}
              onChange={(e) => setStartDateIso(e.target.value)}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
            />

            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={160}
              placeholder={isBn ? 'স্থান / ঠিকানা' : 'Location (optional)'}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
            />

            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              maxLength={600}
              placeholder={isBn ? 'অনলাইন মিটিং / টিকিট লিংক (ঐচ্ছিক)' : 'Meeting or ticket URL (optional)'}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-[#142338] text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[38px] px-5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? (isBn ? 'তৈরি হচ্ছে...' : 'Creating...') : isBn ? 'প্রকাশ করুন' : 'Publish Event'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
