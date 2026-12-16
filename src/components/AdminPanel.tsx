import React, { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Database,
  Megaphone,
  ShieldAlert,
  Trash2,
  Unlock,
} from 'lucide-react';
import { Announcement, LIMITS, Post, ReportItem, UserProfile } from '../types/social';
import { formatBanglaTime, toBanglaDigits } from '../lib/bangla';
import { UserAvatar } from './Avatar';

interface AdminPanelProps {
  currentUser: UserProfile;
  users: UserProfile[];
  posts: Post[];
  reports: ReportItem[];
  announcements: Announcement[];
  isSeeded: boolean;
  onBack: () => void;
  onSeedSampleData: () => Promise<void>;
  onPublishAnnouncement: (title: string, body: string) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onToggleBlockUser: (user: UserProfile) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onResolveReport: (report: ReportItem, action: 'delete_target' | 'dismiss') => Promise<void>;
}

export function AdminPanel({
  currentUser,
  users,
  posts,
  reports,
  announcements,
  isSeeded,
  onBack,
  onSeedSampleData,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  onToggleBlockUser,
  onDeletePost,
  onResolveReport,
}: AdminPanelProps) {
  const [tab, setTab] = useState<'overview' | 'reports' | 'users' | 'posts'>('overview');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const openReports = reports.filter((r) => r.status === 'open');
  const blockedCount = users.filter((u) => u.isBlocked).length;

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = annTitle.trim().slice(0, LIMITS.ANNOUNCEMENT_TITLE_MAX);
    const body = annBody.trim().slice(0, LIMITS.ANNOUNCEMENT_BODY_MAX);
    if (!title || !body) return;
    setBusy(true);
    setStatusMsg('');
    try {
      await onPublishAnnouncement(title, body);
      setAnnTitle('');
      setAnnBody('');
      setStatusMsg('ঘোষণাটি নিউজ ফিডের শীর্ষে প্রকাশ করা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      await onSeedSampleData();
      setStatusMsg('১০ জন নমুনা ব্যবহারকারী ও ১৫টি নমুনা পোস্ট ডাটাবেসে যুক্ত হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="ফিরে যান"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">অ্যাডমিন প্যানেল</h2>
              <p className="text-xs text-slate-500">সদস্য, পোস্ট, রিপোর্ট এবং ঘোষণা নিয়ন্ত্রণ</p>
            </div>
          </div>
          {!isSeeded && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>নমুনা ডেটা যুক্ত করুন</span>
            </button>
          )}
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 tabular-nums">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">মোট ব্যবহারকারী</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{toBanglaDigits(users.length)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">মোট পোস্ট</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{toBanglaDigits(posts.length)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">অপেক্ষমাণ রিপোর্ট</p>
            <p className="text-xl font-bold text-amber-600 mt-0.5">
              {toBanglaDigits(openReports.length)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">ব্লককৃত সদস্য</p>
            <p className="text-xl font-bold text-rose-600 mt-0.5">
              {toBanglaDigits(blockedCount)}
            </p>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
              tab === 'overview' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            ঘোষণা
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
              tab === 'reports' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            রিপোর্ট ({toBanglaDigits(openReports.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
              tab === 'users' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            ব্যবহারকারী
          </button>
          <button
            type="button"
            onClick={() => setTab('posts')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
              tab === 'posts' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            পোস্টসমূহ
          </button>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-700 font-medium">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Announcements Tab */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <form
            onSubmit={handlePublishAnnouncement}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-blue-700">
              <Megaphone className="w-4 h-4" />
              <h3 className="text-sm font-bold">ফিডের শীর্ষে নতুন ঘোষণা দিন</h3>
            </div>
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              maxLength={LIMITS.ANNOUNCEMENT_TITLE_MAX}
              placeholder="ঘোষণার শিরোনাম..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900"
            />
            <textarea
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              maxLength={LIMITS.ANNOUNCEMENT_BODY_MAX}
              rows={3}
              placeholder="সবার জন্য গুরুত্বপূর্ণ বার্তা লিখুন..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || !annTitle.trim() || !annBody.trim()}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                ঘোষণা প্রকাশ করুন
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">প্রকাশিত ঘোষণাসমূহ</h3>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500">কোনো ঘোষণা প্রকাশ করা হয়নি।</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {announcements.map((ann) => (
                  <div key={ann.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{ann.title}</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.body}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {formatBanglaTime(ann.createdAtMs)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      aria-label="ঘোষণা মুছুন"
                      className="min-w-[40px] min-h-[40px] rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {tab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">ব্যবহারকারীদের রিপোর্ট</h3>
          {reports.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <ShieldAlert className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">কোনো রিপোর্ট পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800">
                      রিপোর্টকারী: {rep.reporterName} ·{' '}
                      <span className="text-slate-500 font-normal">
                        {rep.targetType === 'post'
                          ? 'পোস্ট'
                          : rep.targetType === 'comment'
                            ? 'মন্তব্য'
                            : 'ব্যবহারকারী'}
                      </span>
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        rep.status === 'open'
                          ? 'text-amber-600'
                          : rep.status === 'resolved'
                            ? 'text-blue-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {rep.status === 'open'
                        ? 'অপেক্ষমাণ'
                        : rep.status === 'resolved'
                          ? 'সমাধানকৃত'
                          : 'বাতিল'}
                    </span>
                  </div>
                  <p className="text-xs text-rose-700 font-medium">কারণ: {rep.reason}</p>
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5">
                    {rep.targetPreview}
                  </p>
                  {rep.status === 'open' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep, 'delete_target')}
                        className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {rep.targetType === 'user' ? 'ব্যবহারকারী ব্লক' : 'বিষয়বস্তু মুছুন'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep, 'dismiss')}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>বাতিল বলে চিহ্নিত করুন</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">সকল ব্যবহারকারী</h3>
          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.uid === currentUser.uid;
              return (
                <div
                  key={u.uid}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {u.displayName} {isSelf ? '(আপনি)' : ''}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {u.city || 'বাংলাদেশ'} · {u.isBlocked ? 'ব্লককৃত' : 'সক্রিয়'}
                      </p>
                    </div>
                  </div>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => onToggleBlockUser(u)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                        u.isBlocked
                          ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {u.isBlocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>আনব্লক</span>
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          <span>ব্লক করুন</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Posts Tab */}
      {tab === 'posts' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">সকল পোস্ট পরিচালনা</h3>
          <div className="divide-y divide-slate-100">
            {posts.map((post) => (
              <div
                key={post.id}
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900">
                    {post.authorName}{' '}
                    <span className="text-slate-400 font-normal">
                      · {formatBanglaTime(post.createdAtMs)}
                    </span>
                  </p>
                  <p className="text-sm text-slate-700 mt-1 line-clamp-2">
                    {post.text || '(ছবির পোস্ট)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePost(post)}
                  className="min-h-[38px] px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
