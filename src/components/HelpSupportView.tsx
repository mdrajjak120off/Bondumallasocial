import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  HelpCircle,
  Inbox,
  LifeBuoy,
  Search,
  Send,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  LIMITS,
  ReportItem,
  SupportTicket,
  SupportTicketCategory,
  UserProfile,
} from '../types/social';
import { compressImageToDataUrl } from '../lib/bangla';
import { TranslationKey } from '../lib/translations';
import { useLanguage } from '../lib/i18n';

interface HelpSupportViewProps {
  currentUser: UserProfile;
  supportTickets: SupportTicket[];
  myReports: ReportItem[];
  onSubmitTicket: (payload: {
    category: SupportTicketCategory;
    subject: string;
    message: string;
    screenshotUrl?: string;
  }) => Promise<void>;
  onBack: () => void;
}

type HelpTab = 'center' | 'inbox' | 'report' | 'policies';

const CATEGORY_KEYS: Record<SupportTicketCategory, TranslationKey> = {
  technical: 'settingsCatTools',
  account: 'settingsCatAccounts',
  monetization: 'monetizationLabel',
  page: 'navPages',
  ads: 'navAds',
  policy: 'policiesTermsTab',
  other: 'catOther',
};

const FAQ_ITEMS_BN = [
  {
    id: 'faq-lock',
    category: 'প্রাইভেসি',
    q: 'কীভাবে আমার প্রোফাইল লক (Lock Profile) করবো?',
    a: 'সেটিংস ও প্রাইভেসি > দর্শক ও প্রাইভেসি বিভাগে গিয়ে "প্রোফাইল লক করুন" বাটনে ক্লিক করুন। লক করলে কেবল আপনার বন্ধুরাই আপনার পোস্ট, শর্টস এবং ব্যক্তিগত পরিচিতি দেখতে পারবেন।',
  },
  {
    id: 'faq-verify',
    category: 'ভেরিফিকেশন',
    q: 'ব্লু ব্যাজ ভেরিফিকেশনের জন্য কীভাবে আবেদন করবো?',
    a: 'ক্রিয়েটর ও পেজ ড্যাশবোর্ডে গিয়ে "ব্লু ব্যাজ ভেরিফিকেশন" টুলটি খুলুন। আপনার প্রোফাইল বা পেজ নির্বাচন করে জাতীয় পরিচয়পত্র, পাসপোর্ট বা ড্রাইভিং লাইসেন্সের পরিষ্কার ছবি জমা দিন।',
  },
  {
    id: 'faq-monetization',
    category: 'মনিটাইজেশন',
    q: 'মনিটাইজেশন ও টাকা উত্তোলনের নিয়ম কী?',
    a: 'অ্যাডমিন নির্ধারিত ফলোয়ার, ভিউ ও পোস্টের লক্ষ্যমাত্রা পূরণ হলে আবেদন করুন। অনুমোদনের পর আপনার কনটেন্টের যোগ্য বিজ্ঞাপন আয় সরাসরি ওয়ালেটে যুক্ত হবে এবং বিকাশ, নগদ, রকেট, উপায় বা ব্যাংকে উত্তোলন করতে পারবেন।',
  },
  {
    id: 'faq-roles',
    category: 'পেজ ও গ্রুপ',
    q: 'পেজ বা গ্রুপে একাধিক অ্যাডমিন ও মডারেটর কীভাবে যুক্ত করবো?',
    a: 'যেকোনো পেজ বা গ্রুপের ভেতরে "অ্যাডমিন ও মডারেটর" বাটনে ক্লিক করে আপনি অন্য ব্যবহারকারীদের অ্যাডমিন, মডারেটর বা এডিটর হিসেবে যুক্ত করতে পারবেন।',
  },
  {
    id: 'faq-ads',
    category: 'বিজ্ঞাপন',
    q: 'বিকাশ বা নগদ দিয়ে কীভাবে পোস্ট বুস্ট করবো?',
    a: 'অ্যাডস ম্যানেজারে গিয়ে আপনার পছন্দের প্যাকেজ নির্বাচন করুন, বিকাশ/নগদ/রকেট/উপায় বা কার্ড দিয়ে পেমেন্ট সম্পন্ন করে ট্রানজেকশন আইডি জমা দিন।',
  },
];

const FAQ_ITEMS_EN = [
  {
    id: 'faq-lock',
    category: 'Privacy',
    q: 'How do I lock my profile?',
    a: 'Go to Settings & Privacy > Audience & Privacy and click "Lock Profile". Only your friends will be able to see your posts, shorts, and personal intro.',
  },
  {
    id: 'faq-verify',
    category: 'Verification',
    q: 'How do I apply for Blue Badge verification?',
    a: 'Open "Blue Badge Verification" inside Creator Dashboard, select your profile or page, and submit a clear photo of your NID, Passport, or Driving License.',
  },
  {
    id: 'faq-monetization',
    category: 'Monetization',
    q: 'How do creator monetization and withdrawals work?',
    a: 'Once you meet the Admin-configured targets for followers, views, and posts, apply from the Creator Dashboard. After approval, eligible ad earnings are credited to your wallet and can be withdrawn via bKash, Nagad, Rocket, Upay, or Bank.',
  },
  {
    id: 'faq-roles',
    category: 'Pages & Groups',
    q: 'How can I add admins and moderators to my Page or Group?',
    a: 'Inside any Page or Group you manage, click "Admins & Moderators" to assign Admin, Editor, or Moderator roles to members.',
  },
  {
    id: 'faq-ads',
    category: 'Ads Manager',
    q: 'How do I boost a post or page using bKash or Nagad?',
    a: 'Open Ads Manager, choose an ad package or custom budget, complete payment using bKash, Nagad, Rocket, Upay, or Card/Bank, and submit the Transaction ID.',
  },
];

export function HelpSupportView({
  currentUser,
  supportTickets,
  myReports,
  onSubmitTicket,
  onBack,
}: HelpSupportViewProps) {
  const { language, t, formatNumber, formatTime } = useLanguage();
  const [tab, setTab] = useState<HelpTab>('center');
  const [faqQuery, setFaqQuery] = useState('');

  // Report a Problem form
  const [category, setCategory] = useState<SupportTicketCategory>('technical');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const faqItems = language === 'bn' ? FAQ_ITEMS_BN : FAQ_ITEMS_EN;

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqItems;
    return faqItems.filter((item) =>
      `${item.category} ${item.q} ${item.a}`.toLowerCase().includes(q),
    );
  }, [faqQuery, faqItems]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!subject.trim() || !message.trim()) {
      setErrorMsg(t('errorGeneric'));
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitTicket({
        category,
        subject: subject.trim().slice(0, LIMITS.TICKET_SUBJECT_MAX),
        message: message.trim().slice(0, LIMITS.TICKET_MESSAGE_MAX),
        screenshotUrl: screenshotUrl || undefined,
      });
      setSubject('');
      setMessage('');
      setScreenshotUrl('');
      setTab('inbox');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700"
            aria-label={t('back')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('helpTitle')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('helpSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'center', label: t('helpCenterTab'), icon: HelpCircle },
              {
                id: 'inbox',
                label: t('supportInboxTabCount', {
                  count: formatNumber(supportTickets.length + myReports.length),
                }),
                icon: Inbox,
              },
              { id: 'report', label: t('reportProblemTab'), icon: LifeBuoy },
              { id: 'policies', label: t('policiesTermsTab'), icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Help Center */}
      {tab === 'center' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={t('faqSearchPlaceholder')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-3">
            {filteredFaqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-1.5"
              >
                <span className="text-[11px] font-bold text-blue-700 dark:text-blue-300">
                  {faq.category}
                </span>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{faq.q}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{faq.a}</p>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('faqNoMatch')}</p>
                <button
                  type="button"
                  onClick={() => setTab('report')}
                  className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  {t('contactSupportTeamBtn')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Support Inbox */}
      {tab === 'inbox' && (
        <div className="space-y-4">
          {/* Account Safety Status */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {t('accountSafetyTitle')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {currentUser.isBlocked ? t('accountSafetyRestricted') : t('accountSafetyGood')}
              </p>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                currentUser.isBlocked
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {currentUser.isBlocked ? t('statusRestricted') : t('statusSafe')}
            </span>
          </div>

          {/* Support Tickets */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('yourSupportTicketsCount', { count: formatNumber(supportTickets.length) })}
            </h2>
            {supportTickets.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('noSupportTickets')}</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {supportTickets.map((ticket) => (
                  <div key={ticket.id} className="py-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                        {ticket.subject}{' '}
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          · {t(CATEGORY_KEYS[ticket.category])}
                        </span>
                      </p>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                          ticket.status === 'resolved'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : ticket.status === 'in_review'
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {ticket.status === 'resolved'
                          ? t('statusSolved')
                          : ticket.status === 'in_review'
                            ? t('statusInReview')
                            : t('pending')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{ticket.message}</p>
                    {ticket.screenshotUrl && (
                      <img
                        src={ticket.screenshotUrl}
                        alt={t('addScreenshotOptional')}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-24 rounded-xl border border-slate-200 dark:border-slate-700 object-cover mt-1"
                      />
                    )}
                    <p className="text-[11px] text-slate-400">
                      {t('submittedPrefix')} {formatTime(ticket.createdAtMs)}
                    </p>
                    {ticket.adminReply && (
                      <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 p-2.5 text-xs text-blue-900 dark:text-blue-200">
                        <strong>{t('adminReplyPrefix')}</strong> {ticket.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Content/User Reports */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('yourReportsCount', { count: formatNumber(myReports.length) })}
            </h2>
            {myReports.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('noSubmittedReports')}</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {myReports.map((rep) => (
                  <div key={rep.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {t('reasonPrefix')} {rep.reason}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {rep.targetPreview || rep.targetType} · {formatTime(rep.createdAtMs)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                        rep.status === 'resolved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : rep.status === 'dismissed'
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {rep.status === 'resolved'
                        ? t('reportStatusActionTaken')
                        : rep.status === 'dismissed'
                          ? t('dismissed')
                          : t('reportStatusUnderReview')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Report a Problem */}
      {tab === 'report' && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5"
        >
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('reportProblemTab')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('reportProblemDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('issueTypeLabel')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(CATEGORY_KEYS) as SupportTicketCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {t(CATEGORY_KEYS[k])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t('subjectTitleLabel')}
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={LIMITS.TICKET_SUBJECT_MAX}
                placeholder={t('subjectTitleLabel')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t('detailsDescLabel')}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              maxLength={LIMITS.TICKET_MESSAGE_MAX}
              placeholder={t('detailsDescLabel')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? t('uploadingLabel') : t('addScreenshotOptional')}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  setErrorMsg('');
                  try {
                    const dataUrl = await compressImageToDataUrl(file, 900, 0.7);
                    if (dataUrl.length > 215000) {
                      setErrorMsg(t('errorGeneric'));
                    } else {
                      setScreenshotUrl(dataUrl);
                    }
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>

            {screenshotUrl && (
              <div className="relative inline-block ml-3">
                <img
                  src={screenshotUrl}
                  alt={t('addScreenshotOptional')}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="h-20 rounded-xl border border-slate-200 dark:border-slate-700 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setScreenshotUrl('')}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="min-h-[42px] px-5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? t('sendingLabel') : t('sendReportBtn')}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: Policies & Terms */}
      {tab === 'policies' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('policiesPageTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{language === 'bn' ? 'কমিউনিটি স্ট্যান্ডার্ডস' : 'Community Standards'}</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? 'সকল ব্যবহারকারীর প্রতি সম্মান প্রদর্শন করুন। ঘৃণাত্মক বক্তব্য, গুজব, স্প্যাম বা প্রতারণামূলক লিঙ্ক প্রকাশ করলে অ্যাকাউন্ট সাময়িক বা স্থায়ীভাবে সীমাবদ্ধ হতে পারে।'
                  : 'Treat everyone with respect. Hate speech, misinformation, spam, or deceptive links may result in temporary or permanent account restriction.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>{language === 'bn' ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? 'আপনার ইমেইল, ফোন ও জন্মতারিখের মতো সংবেদনশীল তথ্য আলাদা সুরক্ষিত ভল্টে সংরক্ষিত থাকে। ব্যক্তিগত চ্যাট শুধুমাত্র প্রেরক ও প্রাপকের জন্যই দৃশ্যমান।'
                  : 'Sensitive personal details like email, phone, and birthday are stored securely. Private 1-to-1 chats are visible only to the participants.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {language === 'bn' ? 'ব্যবহারের শর্তাবলি (Terms of Service)' : 'Terms of Service'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? 'ব্যবহারকারী নিজে প্রকাশিত সকল পোস্ট, ছবি, শর্টস এবং মার্কেটপ্লেস পণ্যের সত্যতার জন্য দায়ী। কপিরাইটযুক্ত অবৈধ কনটেন্ট অপসারণ করা হবে।'
                  : 'Users are responsible for the authenticity of their posts, photos, shorts, and marketplace listings. Infringing or illegal content will be removed.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {language === 'bn' ? 'মনিটাইজেশন ও রেভিনিউ নীতি' : 'Monetization & Revenue Policy'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? 'ব্লু ব্যাজ বা মনিটাইজেশনের জন্য সঠিক পরিচয়পত্র ও মৌলিক কনটেন্ট আবশ্যক। কৃত্রিম ভিউ বা স্প্যাম ক্লিক শনাক্ত হলে আয় বাতিল হতে পারে।'
                  : 'Valid identity verification and original content are required for Blue Badge and Monetization. Artificial views or spam clicks may forfeit revenue.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

