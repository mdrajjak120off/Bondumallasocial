import React, { useMemo, useState } from 'react';
import {
  Droplets,
  HeartHandshake,
  Leaf,
  LifeBuoy,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { FundraiserCategory, FundraiserItem, UserProfile } from '../types/social';
import { useLanguage } from '../lib/i18n';

export interface CreateFundraiserPayload {
  title: string;
  description: string;
  category: FundraiserCategory;
  location: string;
  contactInfo: string;
  bloodGroup: string;
  targetAmount: number;
}

interface SocialGoodViewProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  fundraisers: FundraiserItem[];
  onCreateFundraiser: (payload: CreateFundraiserPayload) => Promise<void>;
  onPledgeSupport: (item: FundraiserItem, amount: number) => Promise<void>;
  onDeleteFundraiser: (item: FundraiserItem) => Promise<void>;
}

const CATEGORY_META: Record<
  FundraiserCategory,
  { en: string; bn: string; colorClass: string }
> = {
  crisis_response: {
    en: 'Crisis Response',
    bn: 'জরুরি সহায়তা',
    colorClass: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300',
  },
  blood_donation: {
    en: 'Blood Donation',
    bn: 'রক্তদান',
    colorClass: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300',
  },
  community_help: {
    en: 'Community Help',
    bn: 'কমিউনিটি সহায়তা',
    colorClass: 'bg-blue-50 dark:bg-[#122b4d] text-blue-700 dark:text-[#60a5fa]',
  },
  education: {
    en: 'Education',
    bn: 'শিক্ষা সহায়তা',
    colorClass: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300',
  },
  medical: {
    en: 'Medical Aid',
    bn: 'চিকিৎসা সহায়তা',
    colorClass: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300',
  },
  climate: {
    en: 'Climate Science',
    bn: 'পরিবেশ ও জলবায়ু',
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
  },
};

export function SocialGoodView({
  currentUser,
  isAdmin,
  fundraisers,
  onCreateFundraiser,
  onPledgeSupport,
  onDeleteFundraiser,
}: SocialGoodViewProps) {
  const { language, formatNumber } = useLanguage();
  const isBn = language === 'bn';
  const [filter, setFilter] = useState<'all' | FundraiserCategory>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [markedSafe, setMarkedSafe] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`bm_safe_${currentUser.uid}`) === '1';
    } catch {
      return false;
    }
  });
  const [pledgeDrafts, setPledgeDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<FundraiserCategory>('community_help');
  const [location, setLocation] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [targetAmount, setTargetAmount] = useState('10000');

  const filtered = useMemo(() => {
    return fundraisers.filter((f) => (filter === 'all' ? true : f.category === filter));
  }, [fundraisers, filter]);

  const handleToggleSafe = () => {
    setMarkedSafe((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`bm_safe_${currentUser.uid}`, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg(isBn ? 'শিরোনাম লিখুন।' : 'Please enter a title.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateFundraiser({
        title: title.trim().slice(0, 140),
        description: description.trim().slice(0, 1200),
        category,
        location: location.trim().slice(0, 120),
        contactInfo: contactInfo.trim().slice(0, 120),
        bloodGroup: category === 'blood_donation' ? bloodGroup.trim().slice(0, 16) : '',
        targetAmount: category === 'blood_donation' ? 0 : Math.max(0, Number(targetAmount) || 0),
      });
      setTitle('');
      setDescription('');
      setLocation('');
      setContactInfo('');
      setBloodGroup('');
      setCreateOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : isBn ? 'সংরক্ষণ করা যায়নি।' : 'Could not publish.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSupport = async (item: FundraiserItem) => {
    const raw = Number(pledgeDrafts[item.id] ?? (item.category === 'blood_donation' ? '0' : '100'));
    const amount = item.category === 'blood_donation' ? 0 : Math.max(0, Math.round(raw || 0));
    setBusyId(item.id);
    try {
      await onPledgeSupport(item, amount);
      setPledgeDrafts((prev) => ({ ...prev, [item.id]: '' }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Safety Check */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'ফান্ডরেইজার ও সোশ্যাল গুড' : 'Fundraisers & Social Good'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBn
                  ? 'জরুরি সহায়তা, রক্তদান, ক্রাইসিস রেসপন্স ও পরিবেশ উদ্যোগ'
                  : 'Crisis Response, Blood Donations, Community Help & Climate Science'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-[36px] px-4 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'সহায়তা পোস্ট / ফান্ডরেইজার' : 'Create Fundraiser'}</span>
          </button>
        </div>

        {/* Quick Safety Check Strip */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#142338] border border-slate-200/80 dark:border-[#1c2c42] p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs">
            <ShieldCheck className={`w-4 h-4 ${markedSafe ? 'text-emerald-500' : 'text-amber-500'}`} />
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'সেফটি চেক ও ক্রাইসিস রেসপন্স' : 'Safety Check & Crisis Response'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {markedSafe
                  ? isBn
                    ? 'আপনি নিজেকে নিরাপদ হিসেবে চিহ্নিত করেছেন।'
                    : 'You marked yourself safe for your local check-in.'
                  : isBn
                    ? 'জরুরি পরিস্থিতিতে আপনার অবস্থান সম্পর্কে নিশ্চিত করুন।'
                    : 'Let friends know you are safe during local alerts.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleSafe}
            className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold ${
              markedSafe
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {markedSafe ? (isBn ? 'নিরাপদ ✓' : "I'm Safe ✓") : isBn ? 'নিরাপদ চিহ্নিত করুন' : "Mark I'm Safe"}
          </button>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap ${
              filter === 'all'
                ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
            }`}
          >
            {isBn ? 'সব' : 'All'}
          </button>
          {(Object.keys(CATEGORY_META) as FundraiserCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap ${
                filter === cat
                  ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-600 dark:text-[#60a5fa] border-blue-200 dark:border-[#224675]'
                  : 'bg-slate-50 dark:bg-[#142338] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1c2c42]'
              }`}
            >
              {isBn ? CATEGORY_META[cat].bn : CATEGORY_META[cat].en}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-3.5 flex items-start gap-2.5">
          <Droplets className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'রক্তদান নেটওয়ার্ক' : 'Blood Donations'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'রক্তের গ্রুপ ও হাসপাতাল লিখে পোস্ট করুন।' : 'Post urgent blood group requests safely.'}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-3.5 flex items-start gap-2.5">
          <LifeBuoy className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'কমিউনিটি হেল্প' : 'Community Help'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'দুর্যোগ বা জরুরি প্রয়োজনে পাশে দাঁড়ান।' : 'Request or offer local assistance.'}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-3.5 flex items-start gap-2.5">
          <Leaf className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isBn ? 'জলবায়ু ও পরিবেশ' : 'Climate Science'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isBn ? 'বৃক্ষরোপণ ও সচেতনতা উদ্যোগ।' : 'Support green & sustainability drives.'}
            </p>
          </div>
        </div>
      </div>

      {/* Campaign List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-8 text-center space-y-1.5">
          <HeartHandshake className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {isBn ? 'কোনো ফান্ডরেইজার বা সহায়তার পোস্ট নেই' : 'No active fundraisers or requests'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn ? 'নতুন একটি উদ্যোগ শুরু করতে উপরের বাটনে ক্লিক করুন।' : 'Click Create Fundraiser above to launch a campaign.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category];
            const pct =
              item.targetAmount > 0
                ? Math.min(100, Math.round((item.raisedAmount / item.targetAmount) * 100))
                : 0;
            const canDelete = isAdmin || item.creatorId === currentUser.uid;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.colorClass}`}>
                        {isBn ? meta.bn : meta.en}
                      </span>
                      {item.bloodGroup && (
                        <span className="rounded-full bg-rose-600 text-white px-2.5 py-0.5 text-[11px] font-bold">
                          {item.bloodGroup}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h3>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteFundraiser(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {item.description && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                    {item.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                  {item.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location}
                    </span>
                  )}
                  {item.contactInfo && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {item.contactInfo}
                    </span>
                  )}
                  <span>
                    {isBn ? 'শুরু করেছেন:' : 'By'} <strong>{item.creatorName}</strong>
                  </span>
                </div>

                {item.targetAmount > 0 && (
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#142338] overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 flex justify-between">
                      <span>
                        <strong>৳{formatNumber(item.raisedAmount)}</strong>{' '}
                        {isBn ? 'প্রতিশ্রুত' : 'pledged'} ({formatNumber(pct)}%)
                      </span>
                      <span>
                        {isBn ? 'লক্ষ্য:' : 'Goal:'} ৳{formatNumber(item.targetAmount)} ·{' '}
                        {formatNumber(item.supportersCount)} {isBn ? 'সমর্থক' : 'supporters'}
                      </span>
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {item.category !== 'blood_donation' && (
                    <input
                      type="number"
                      min="1"
                      value={pledgeDrafts[item.id] ?? '100'}
                      onChange={(e) =>
                        setPledgeDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="w-28 min-h-[34px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs font-bold text-slate-900 dark:text-slate-100"
                    />
                  )}
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleSupport(item)}
                    className="min-h-[34px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {item.category === 'blood_donation'
                      ? isBn
                        ? `রক্তদানে আগ্রহী (${formatNumber(item.supportersCount)})`
                        : `Offer to Donate (${formatNumber(item.supportersCount)})`
                      : isBn
                        ? 'সহায়তার প্রতিশ্রুতি দিন'
                        : 'Pledge Support'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto bm-scroll"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'ফান্ডরেইজার বা সহায়তার আবেদন' : 'Create Fundraiser / Request'}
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

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FundraiserCategory)}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(CATEGORY_META) as FundraiserCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {isBn ? CATEGORY_META[cat].bn : CATEGORY_META[cat].en}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder={isBn ? 'শিরোনাম *' : 'Title *'}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-sm text-slate-900 dark:text-slate-100"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1200}
              rows={3}
              placeholder={isBn ? 'বিস্তারিত তথ্য...' : 'Describe how people can help...'}
              className="w-full rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] p-3 text-sm text-slate-900 dark:text-slate-100 resize-none"
            />

            {category === 'blood_donation' ? (
              <input
                type="text"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                maxLength={16}
                placeholder={isBn ? 'রক্তের গ্রুপ (যেমন: O+, A-)' : 'Blood Group (e.g. O+, A-)'}
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
              />
            ) : (
              <input
                type="number"
                min="0"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder={isBn ? 'লক্ষ্যমাত্রা (৳)' : 'Target Amount (৳)'}
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
              />
            )}

            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={120}
              placeholder={isBn ? 'এলাকা / হাসপাতাল' : 'Location / Hospital'}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-[#243652] bg-slate-50 dark:bg-[#142338] px-3 text-xs text-slate-900 dark:text-slate-100"
            />

            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              maxLength={120}
              placeholder={isBn ? 'যোগাযোগ (ফোন/মেসেজ)' : 'Contact note (optional)'}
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
                className="min-h-[38px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? (isBn ? 'প্রকাশ হচ্ছে...' : 'Publishing...') : isBn ? 'প্রকাশ করুন' : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
