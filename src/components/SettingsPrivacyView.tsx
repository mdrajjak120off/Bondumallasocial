import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  BadgeCheck,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Film,
  Globe,
  GraduationCap,
  Heart,
  HelpCircle,
  KeyRound,
  Languages,
  LayoutGrid,
  Lock,
  Moon,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  AudienceVisibility,
  Community,
  DarkModePreference,
  DEFAULT_USER_SETTINGS,
  LIMITS,
  UserBlock,
  UserPrivateInfo,
  UserProfile,
  UserSettings,
  WithdrawalRequest,
} from '../types/social';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';
import { AccountsCenterPanel } from './AccountsCenterPanel';

interface SettingsPrivacyViewProps {
  currentUser: UserProfile;
  userPrivateInfo: UserPrivateInfo | null;
  blockedUsers: UserBlock[];
  withdrawalRequests: WithdrawalRequest[];
  postsCount: number;
  friendsCount: number;
  sessionMinutesToday: number;
  onSaveSettings: (nextSettings: UserSettings) => Promise<void>;
  onSavePrivateInfo: (updates: {
    contactEmail: string;
    phone: string;
    birthday: string;
    country: string;
  }) => Promise<void>;
  onSaveProfileMeta: (updates: {
    isProfileLocked?: boolean;
    isPictureGuardOn?: boolean;
    work?: string;
    education?: string;
    relationshipStatus?: string;
  }) => Promise<void>;
  onChangePassword: (newPassword: string) => Promise<void>;
  onDownloadMyData: () => void;
  onUnblockUser: (uid: string) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onNavigateVerification: () => void;
  onNavigateHelp: () => void;
  onBack: () => void;
  myPages?: Community[];
  onOpenProfile?: (uid: string) => void;
  initialCategory?: SettingsCategory;
}

export type SettingsCategory =
  | 'accounts-center'
  | 'accounts'
  | 'public-content'
  | 'tools'
  | 'preferences'
  | 'audience';

function mergeSettings(raw?: UserSettings): Required<UserSettings> {
  return {
    security: { ...DEFAULT_USER_SETTINGS.security, ...(raw?.security || {}) },
    preferences: { ...DEFAULT_USER_SETTINGS.preferences, ...(raw?.preferences || {}) },
    audience: { ...DEFAULT_USER_SETTINGS.audience, ...(raw?.audience || {}) },
    publicContent: { ...DEFAULT_USER_SETTINGS.publicContent, ...(raw?.publicContent || {}) },
    accountsCenter: { ...DEFAULT_USER_SETTINGS.accountsCenter, ...(raw?.accountsCenter || {}) },
  };
}

function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-2.5 cursor-pointer">
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
          {label}
        </p>
        {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded text-blue-600 shrink-0"
      />
    </label>
  );
}

export function SettingsPrivacyView({
  currentUser,
  userPrivateInfo,
  blockedUsers,
  withdrawalRequests,
  postsCount,
  friendsCount,
  sessionMinutesToday,
  onSaveSettings,
  onSavePrivateInfo,
  onSaveProfileMeta,
  onChangePassword,
  onDownloadMyData,
  onUnblockUser,
  onDeleteAccount,
  onNavigateVerification,
  onNavigateHelp,
  onBack,
  myPages = [],
  onOpenProfile,
  initialCategory = 'accounts-center',
}: SettingsPrivacyViewProps) {
  const { language, setLanguage, t, formatNumber, formatTime } = useLanguage();
  const [category, setCategory] = useState<SettingsCategory>(initialCategory);
  const [saving, setSaving] = useState(false);

  const settings = useMemo(() => mergeSettings(currentUser.settings), [currentUser.settings]);

  // Personal private details
  const [contactEmail, setContactEmail] = useState(userPrivateInfo?.contactEmail || userPrivateInfo?.email || '');
  const [phone, setPhone] = useState(userPrivateInfo?.phone || '');
  const [birthday, setBirthday] = useState(userPrivateInfo?.birthday || '');
  const [country, setCountry] = useState(
    userPrivateInfo?.country || (language === 'bn' ? 'বাংলাদেশ' : 'Bangladesh'),
  );

  // Password update
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState('');

  // Profile intro & lock
  const [work, setWork] = useState(currentUser.work || '');
  const [education, setEducation] = useState(currentUser.education || '');
  const [relationshipStatus, setRelationshipStatus] = useState(currentUser.relationshipStatus || '');

  // Delete account modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    setContactEmail(userPrivateInfo?.contactEmail || userPrivateInfo?.email || '');
    setPhone(userPrivateInfo?.phone || '');
    setBirthday(userPrivateInfo?.birthday || '');
    setCountry(userPrivateInfo?.country || (language === 'bn' ? 'বাংলাদেশ' : 'Bangladesh'));
  }, [userPrivateInfo, language]);

  useEffect(() => {
    setWork(currentUser.work || '');
    setEducation(currentUser.education || '');
    setRelationshipStatus(currentUser.relationshipStatus || '');
  }, [currentUser.work, currentUser.education, currentUser.relationshipStatus]);

  const updateSecurity = async (patch: Partial<NonNullable<UserSettings['security']>>) => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        security: { ...settings.security, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePreferences = async (patch: Partial<NonNullable<UserSettings['preferences']>>) => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        preferences: { ...settings.preferences, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const updateAudience = async (patch: Partial<NonNullable<UserSettings['audience']>>) => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        audience: { ...settings.audience, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePublicContent = async (
    patch: Partial<NonNullable<UserSettings['publicContent']>>,
  ) => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        publicContent: { ...settings.publicContent, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const updateAccountsCenter = async (
    patch: Partial<NonNullable<UserSettings['accountsCenter']>>,
  ) => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        accountsCenter: { ...settings.accountsCenter, ...patch },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSavePrivateInfo({
        contactEmail: contactEmail.trim().slice(0, 120),
        phone: phone.trim().slice(0, 40),
        birthday: birthday.trim().slice(0, 30),
        country: country.trim().slice(0, 60),
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus('');
    if (newPassword.length < 6) {
      setPasswordStatus(t('authWeakPassword'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus(t('errorGeneric'));
      return;
    }
    setSaving(true);
    try {
      await onChangePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus(t('savedToast'));
    } catch (err) {
      setPasswordStatus(err instanceof Error ? err.message : t('errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIntroSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfileMeta({
        work: work.trim().slice(0, LIMITS.WORK_MAX),
        education: education.trim().slice(0, LIMITS.EDUCATION_MAX),
        relationshipStatus: relationshipStatus.trim().slice(0, LIMITS.RELATIONSHIP_MAX),
      });
    } finally {
      setSaving(false);
    }
  };

  const privacyCheckupScore = useMemo(() => {
    let score = 0;
    if (currentUser.isProfileLocked) score += 25;
    if (settings.security.twoFactorEnabled) score += 25;
    if (settings.security.loginAlerts) score += 25;
    if (settings.audience.tagReviewEnabled || settings.audience.defaultPostAudience !== 'public') {
      score += 25;
    }
    return score;
  }, [currentUser.isProfileLocked, settings]);

  const categories: { id: SettingsCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'accounts-center', label: t('acTitle'), icon: Shield },
    { id: 'accounts', label: t('settingsCatAccounts'), icon: ShieldCheck },
    { id: 'public-content', label: t('publicContentNavLabel'), icon: Globe },
    { id: 'tools', label: t('settingsCatTools'), icon: SlidersHorizontal },
    { id: 'preferences', label: t('settingsCatPreferences'), icon: Moon },
    { id: 'audience', label: t('settingsCatAudience'), icon: Lock },
  ];

  const deviceSummary = useMemo(() => {
    if (typeof navigator === 'undefined') return 'Web Browser';
    return `${navigator.platform || 'Web'} · ${navigator.language || language}`;
  }, [language]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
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
              {t('settingsTitle')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('settingsSubtitle')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateHelp}
          className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center gap-1.5"
        >
          <HelpCircle className="w-4 h-4" />
          <span>{t('helpTitle')}</span>
        </button>
      </div>

      {/* Category Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
        <aside className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 flex lg:flex-col gap-1 overflow-x-auto">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="space-y-4">
          {/* CATEGORY 0: ACCOUNTS CENTER (META STYLE) */}
          {category === 'accounts-center' && (
            <AccountsCenterPanel
              currentUser={currentUser}
              userPrivateInfo={userPrivateInfo}
              myPages={myPages}
              settings={settings}
              saving={saving}
              onUpdateSecurity={updateSecurity}
              onUpdateAccountsCenter={updateAccountsCenter}
              onSavePrivateInfo={onSavePrivateInfo}
              onChangePassword={onChangePassword}
              onDownloadMyData={onDownloadMyData}
              onRequestDelete={() => setShowDeleteConfirm(true)}
              onNavigateVerification={onNavigateVerification}
              onOpenProfile={onOpenProfile}
            />
          )}

          {/* CATEGORY: FOLLOWERS & PUBLIC CONTENT */}
          {category === 'public-content' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('publicContentTitle')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('publicContentDesc')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('whoCanFollowLabel')}
                  </label>
                  <select
                    value={settings.publicContent.whoCanFollow}
                    disabled={saving}
                    onChange={(e) =>
                      updatePublicContent({
                        whoCanFollow: e.target.value as 'public' | 'friends',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="public">{t('audiencePublic')}</option>
                    <option value="friends">{t('audienceFriends')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('publicPostCommentsLabel')}
                  </label>
                  <select
                    value={settings.publicContent.publicPostComments}
                    disabled={saving}
                    onChange={(e) =>
                      updatePublicContent({
                        publicPostComments: e.target.value as 'public' | 'friends' | 'mentioned',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="public">{t('audiencePublic')}</option>
                    <option value="friends">{t('audienceFriends')}</option>
                    <option value="mentioned">{t('audienceMentioned')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('publicPostNotifsLabel')}
                  </label>
                  <select
                    value={settings.publicContent.publicPostNotifications}
                    disabled={saving}
                    onChange={(e) =>
                      updatePublicContent({
                        publicPostNotifications: e.target.value as 'public' | 'friends',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="public">{t('audiencePublic')}</option>
                    <option value="friends">{t('audienceFriends')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('publicProfileInfoLabel')}
                  </label>
                  <select
                    value={settings.publicContent.publicProfileInfo}
                    disabled={saving}
                    onChange={(e) =>
                      updatePublicContent({
                        publicProfileInfo: e.target.value as AudienceVisibility,
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="public">{t('audiencePublic')}</option>
                    <option value="friends">{t('audienceFriends')}</option>
                    <option value="only_me">{t('audienceOnlyMe')}</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 1: ACCOUNTS & SECURITY */}
          {category === 'accounts' && (
            <div className="space-y-4">
              {/* Personal Private Details */}
              <form
                onSubmit={handleSavePrivateSubmit}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('personalInfoTitle')}
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('contactEmailLabel')}
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      maxLength={120}
                      placeholder="name@example.com"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('mobileNumberLabel')}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={40}
                      placeholder="+8801XXXXXXXXX"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('birthdayLabel')}
                    </label>
                    <input
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('countryRegionLabel')}
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      maxLength={60}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {t('savePersonalInfoBtn')}
                  </button>
                </div>
              </form>

              {/* Password & Security */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('passwordSecurityTitle')}
                  </h2>
                </div>

                <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('newPasswordInputPlaceholder')}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('confirmPasswordInputPlaceholder')}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={saving || !newPassword}
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
                  >
                    {t('changePasswordBtn')}
                  </button>
                </form>
                {passwordStatus && (
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                    {passwordStatus}
                  </p>
                )}

                <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
                  <ToggleRow
                    label={t('twoFactorLabel')}
                    hint={t('twoFactorHint')}
                    checked={Boolean(settings.security.twoFactorEnabled)}
                    disabled={saving}
                    onChange={(v) => updateSecurity({ twoFactorEnabled: v })}
                  />
                  <ToggleRow
                    label={t('savedLoginLabel')}
                    hint={t('savedLoginHint')}
                    checked={Boolean(settings.security.savedLogin)}
                    disabled={saving}
                    onChange={(v) => updateSecurity({ savedLogin: v })}
                  />
                  <ToggleRow
                    label={t('loginAlertsLabel')}
                    hint={t('loginAlertsHint')}
                    checked={Boolean(settings.security.loginAlerts)}
                    disabled={saving}
                    onChange={(v) => updateSecurity({ loginAlerts: v })}
                  />
                  <ToggleRow
                    label={t('offSiteActivityLabel')}
                    hint={t('offSiteActivityHint')}
                    checked={Boolean(settings.security.offSiteActivity)}
                    disabled={saving}
                    onChange={(v) => updateSecurity({ offSiteActivity: v })}
                  />
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {t('currentActiveDevice')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{deviceSummary}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">{t('activeCheck')}</span>
                </div>
              </div>

              {/* Ad Preferences, Verification, Payments, Data Export, Delete Account */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('adVerifPayExportTitle')}
                </h2>

                <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('adPrefsTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('adPrefsDesc')}
                    </p>
                  </div>
                  <select
                    value={settings.security.adTopicsPreference}
                    onChange={(e) =>
                      updateSecurity({
                        adTopicsPreference: e.target.value as 'personalized' | 'general',
                      })
                    }
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="personalized">{t('adPrefPersonalized')}</option>
                    <option value="general">{t('adPrefGeneral')}</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onNavigateVerification}
                    className="min-h-[44px] px-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-xs font-semibold flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <BadgeCheck className="w-4 h-4 text-blue-600" />
                      <span>{t('blueBadgeLabel')}</span>
                    </span>
                    <span>{currentUser.isVerified ? `${t('verifiedLabel')} ✓` : t('applyNow')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDownloadMyData}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-emerald-600" />
                      <span>{t('downloadDataJson')}</span>
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{t('exportBtn')}</span>
                  </button>
                </div>

                {/* Withdrawal & Wallet Summary */}
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                      <span>{t('paymentWithdrawalSummary')}</span>
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {t('balanceShort')} ৳{formatNumber(Number((currentUser.walletBalance || 0).toFixed(2)))}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('totalWithdrawalRequests', { count: formatNumber(withdrawalRequests.length) })}
                    {withdrawalRequests[0]
                      ? ` · ৳${formatNumber(withdrawalRequests[0].amount)} (${formatTime(withdrawalRequests[0].createdAtMs)})`
                      : ''}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-400">{t('deleteAccountTitle')}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('deleteAccountDesc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="min-h-[40px] px-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('deleteAccountShortBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 2: TOOLS & RESOURCES */}
          {category === 'tools' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-600" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('privacyCheckupTitle')}
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {t('securityScoreLabel', { score: formatNumber(privacyCheckupScore) })}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${privacyCheckupScore}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{t('profileLockStatusLabel')}</span>
                    <strong className={currentUser.isProfileLocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}>
                      {currentUser.isProfileLocked ? t('statusLockedCheck') : t('statusOpenLabel')}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{t('twoFaStatusLabel')}</span>
                    <strong className={settings.security.twoFactorEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                      {settings.security.twoFactorEnabled ? t('statusOnCheck') : t('statusOffLabel')}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{t('publishedPostsFriendsLabel')}</span>
                    <strong className="tabular-nums">
                      {t('postsFriendsValue', {
                        posts: formatNumber(postsCount),
                        friends: formatNumber(friendsCount),
                      })}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{t('blockedUsersTitle')}</span>
                    <strong className="tabular-nums">
                      {t('blockedListCountLabel', { count: formatNumber(blockedUsers.length) })}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('supervisionDefaultsTitle')}
                </h2>
                <ToggleRow
                  label={t('parentalSupervisionLabel')}
                  hint={t('parentalSupervisionHint')}
                  checked={Boolean(settings.security.supervisionEnabled)}
                  disabled={saving}
                  onChange={(v) => updateSecurity({ supervisionEnabled: v })}
                />
                {settings.security.supervisionEnabled && (
                  <div className="flex items-center justify-between gap-3 py-1">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      {t('supervisionDailyLimitLabel')}
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={600}
                      value={settings.security.supervisionDailyLimitMins}
                      onChange={(e) =>
                        updateSecurity({
                          supervisionDailyLimitMins: Math.max(15, Number(e.target.value) || 60),
                        })
                      }
                      className="w-24 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('defaultPostAudienceLabel')}
                    </label>
                    <select
                      value={settings.audience.defaultPostAudience}
                      onChange={(e) =>
                        updateAudience({
                          defaultPostAudience: e.target.value as AudienceVisibility,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('audPublic')}</option>
                      <option value="friends">{t('audFriends')}</option>
                      <option value="only_me">{t('audOnlyMe')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('defaultShortsAudienceLabel')}
                    </label>
                    <select
                      value={settings.audience.defaultReelAudience}
                      onChange={(e) =>
                        updateAudience({
                          defaultReelAudience: e.target.value as AudienceVisibility,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('audPublic')}</option>
                      <option value="friends">{t('audFriends')}</option>
                      <option value="only_me">{t('audOnlyMe')}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 3: PREFERENCES */}
          {category === 'preferences' && (
            <div className="space-y-4">
              {/* Language & Dark Mode */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Languages className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('langDisplayThemeTitle')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('appLanguageLabel')}
                    </label>
                    <select
                      value={language}
                      onChange={async (e) => {
                        const nextLang = e.target.value as typeof language;
                        setLanguage(nextLang);
                        await updatePreferences({ language: nextLang });
                      }}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.nativeLabel} ({opt.englishLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('darkModeLabel')}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                      {(
                        [
                          { id: 'light', labelKey: 'themeLight', icon: Sun },
                          { id: 'dark', labelKey: 'themeDark', icon: Moon },
                          { id: 'system', labelKey: 'themeSystem', icon: Globe },
                        ] as const
                      ).map((mode) => {
                        const Icon = mode.icon;
                        const active = settings.preferences.darkMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => updatePreferences({ darkMode: mode.id as DarkModePreference })}
                            className={`min-h-[34px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                              active
                                ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{t(mode.labelKey)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
                  <ToggleRow
                    label={t('hideReactionsLabel')}
                    hint={t('hideReactionsHint')}
                    checked={Boolean(settings.preferences.hideReactionCounts)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ hideReactionCounts: v })}
                  />
                  <ToggleRow
                    label={t('showShortcutsBarLabel')}
                    hint={t('showShortcutsBarHint')}
                    checked={Boolean(settings.preferences.showShortcutsBar)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ showShortcutsBar: v })}
                  />
                </div>
              </div>

              {/* Notifications & Media */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('notificationsMediaTitle')}
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <ToggleRow
                    label={t('pushNotifLabel')}
                    checked={Boolean(settings.preferences.pushNotifications)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ pushNotifications: v })}
                  />
                  <ToggleRow
                    label={t('emailNotifLabel')}
                    checked={Boolean(settings.preferences.emailNotifications)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ emailNotifications: v })}
                  />
                  <ToggleRow
                    label={t('commentNotifLabel')}
                    checked={Boolean(settings.preferences.commentNotifications)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ commentNotifications: v })}
                  />
                  <ToggleRow
                    label={t('tagNotifLabel')}
                    checked={Boolean(settings.preferences.tagNotifications)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ tagNotifications: v })}
                  />
                  <ToggleRow
                    label={t('autoplayVideosLabel')}
                    checked={Boolean(settings.preferences.autoplayVideos)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ autoplayVideos: v })}
                  />
                  <ToggleRow
                    label={t('videoSoundDefaultLabel')}
                    checked={Boolean(settings.preferences.videoSoundDefault)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ videoSoundDefault: v })}
                  />
                  <ToggleRow
                    label={t('uploadHdMediaLabel')}
                    checked={Boolean(settings.preferences.uploadHdMedia)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ uploadHdMedia: v })}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Film className="w-4 h-4 text-rose-500" />
                    <span>{t('videoQualityLabel')}</span>
                  </span>
                  <select
                    value={settings.preferences.videoQuality}
                    onChange={(e) =>
                      updatePreferences({
                        videoQuality: e.target.value as 'auto' | 'hd' | 'data_saver',
                      })
                    }
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="auto">{t('videoQualityAuto')}</option>
                    <option value="hd">{t('videoQualityHd')}</option>
                    <option value="data_saver">{t('videoQualityDataSaver')}</option>
                  </select>
                </div>
              </div>

              {/* Your Time on Bondhumela + Browser & Accessibility */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('yourTimeTitle')}
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {t('usageTodayMins', { minutes: formatNumber(sessionMinutesToday) })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                  <div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {t('dailyTimeReminderLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('dailyTimeReminderHint')}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    step={5}
                    value={settings.preferences.dailyTimeLimitMins}
                    onChange={(e) =>
                      updatePreferences({
                        dailyTimeLimitMins: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-24 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  <ToggleRow
                    label={t('quietModeLabel')}
                    hint={t('quietModeHint')}
                    checked={Boolean(settings.preferences.quietModeEnabled)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ quietModeEnabled: v })}
                  />
                  <ToggleRow
                    label={t('openLinksExternalLabel')}
                    checked={Boolean(settings.preferences.openLinksExternally)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ openLinksExternally: v })}
                  />
                  <ToggleRow
                    label={t('autoCaptionsLabel')}
                    checked={Boolean(settings.preferences.autoCaptions)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ autoCaptions: v })}
                  />
                  <ToggleRow
                    label={t('reducedMotionLabel')}
                    checked={Boolean(settings.preferences.reducedMotion)}
                    disabled={saving}
                    onChange={(v) => updatePreferences({ reducedMotion: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* CATEGORY 4: AUDIENCE & VISIBILITY */}
          {category === 'audience' && (
            <div className="space-y-4">
              {/* Profile Locking */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    {currentUser.isProfileLocked ? (
                      <Lock className="w-5 h-5" />
                    ) : (
                      <Unlock className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('profileLockingTitle')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('profileLockingDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onSaveProfileMeta({ isProfileLocked: !currentUser.isProfileLocked });
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                    currentUser.isProfileLocked
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/60'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {currentUser.isProfileLocked ? t('unlockProfileBtn') : t('lockProfileBtn')}
                </button>
              </div>

              {/* Profile Picture Shield */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('profileShieldTitle')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('profileShieldDesc')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onSaveProfileMeta({ isPictureGuardOn: !currentUser.isPictureGuardOn });
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                    currentUser.isPictureGuardOn
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                  }`}
                >
                  {currentUser.isPictureGuardOn ? t('turnOffShieldBtn') : t('turnOnShieldBtn')}
                </button>
              </div>

              {/* Work / Education / Relationship */}
              <form
                onSubmit={handleSaveIntroSubmit}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('profileIntroTitle')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                      <span>{t('profileWorkFieldLabel')}</span>
                    </label>
                    <input
                      type="text"
                      value={work}
                      onChange={(e) => setWork(e.target.value)}
                      maxLength={LIMITS.WORK_MAX}
                      placeholder={t('workPlaceholder')}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t('profileEduFieldLabel')}</span>
                    </label>
                    <input
                      type="text"
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      maxLength={LIMITS.EDUCATION_MAX}
                      placeholder={t('eduPlaceholder')}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      <span>{t('profileRelFieldLabel')}</span>
                    </label>
                    <select
                      value={relationshipStatus}
                      onChange={(e) => setRelationshipStatus(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="">{t('selectOption')}</option>
                      <option value="অবিবাহিত">{t('relSingle')}</option>
                      <option value="সম্পর্কে আছেন">{t('relInRelationship')}</option>
                      <option value="বিবাহিত">{t('relMarried')}</option>
                      <option value="জটিল">{t('relComplicated')}</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    {t('saveIntroBtn')}
                  </button>
                </div>
              </form>

              {/* How People Find You & Stories & Tagging & Active Status */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {t('audiencePrivacyTitle')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('whoCanFriendRequestLabel')}
                    </label>
                    <select
                      value={settings.audience.whoCanFriendRequest}
                      onChange={(e) =>
                        updateAudience({
                          whoCanFriendRequest: e.target.value as 'everyone' | 'friends_of_friends',
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="everyone">{t('everyoneOption')}</option>
                      <option value="friends_of_friends">{t('fofOption')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('whoCanSeeFriendsLabel')}
                    </label>
                    <select
                      value={settings.audience.friendsVisibility || settings.audience.friendsListVisibility}
                      onChange={(e) =>
                        updateAudience({
                          friendsListVisibility: e.target.value as AudienceVisibility,
                          friendsVisibility: e.target.value as AudienceVisibility,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('publicShortOption')}</option>
                      <option value="friends">{t('onlyFriendsOption')}</option>
                      <option value="only_me">{t('onlyMeOption')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('whoCanSeeFollowersLabel')}
                    </label>
                    <select
                      value={settings.audience.followersVisibility || 'public'}
                      onChange={(e) =>
                        updateAudience({
                          followersVisibility: e.target.value as AudienceVisibility,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('publicShortOption')}</option>
                      <option value="friends">{t('onlyFriendsOption')}</option>
                      <option value="only_me">{t('onlyMeOption')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('whoCanSeeFollowingLabel')}
                    </label>
                    <select
                      value={settings.audience.followingVisibility || 'public'}
                      onChange={(e) =>
                        updateAudience({
                          followingVisibility: e.target.value as AudienceVisibility,
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('publicShortOption')}</option>
                      <option value="friends">{t('onlyFriendsOption')}</option>
                      <option value="only_me">{t('onlyMeOption')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('emailLookupLabel')}
                    </label>
                    <select
                      value={settings.audience.emailLookup}
                      onChange={(e) =>
                        updateAudience({
                          emailLookup: e.target.value as 'everyone' | 'friends' | 'only_me',
                        })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="everyone">{t('publicShortOption')}</option>
                      <option value="friends">{t('onlyFriendsOption')}</option>
                      <option value="only_me">{t('nobodyOption')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('storyPrivacyLabel')}
                    </label>
                    <select
                      value={settings.audience.storyPrivacy}
                      onChange={(e) =>
                        updateAudience({ storyPrivacy: e.target.value as AudienceVisibility })
                      }
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      <option value="public">{t('publicShortOption')}</option>
                      <option value="friends">{t('onlyFriendsOption')}</option>
                      <option value="only_me">{t('onlyMeOption')}</option>
                    </select>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
                  <ToggleRow
                    label={t('activeStatusToggleLabel')}
                    hint={t('activeStatusToggleHint')}
                    checked={Boolean(settings.audience.showActiveStatus)}
                    disabled={saving}
                    onChange={(v) => updateAudience({ showActiveStatus: v })}
                  />
                  <ToggleRow
                    label={t('tagReviewToggleLabel')}
                    hint={t('tagReviewToggleHint')}
                    checked={Boolean(settings.audience.tagReviewEnabled)}
                    disabled={saving}
                    onChange={(v) => updateAudience({ tagReviewEnabled: v })}
                  />
                  <ToggleRow
                    label={t('searchIndexingToggleLabel')}
                    checked={Boolean(settings.audience.searchEngineIndexing)}
                    disabled={saving}
                    onChange={(v) => updateAudience({ searchEngineIndexing: v })}
                  />
                  <ToggleRow
                    label={t('storyReshareToggleLabel')}
                    checked={Boolean(settings.audience.storyReshare)}
                    disabled={saving}
                    onChange={(v) => updateAudience({ storyReshare: v })}
                  />
                </div>
              </div>

              {/* Blocking Management */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserX className="w-4 h-4 text-rose-600" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {t('blockedUsersListCountTitle', { count: formatNumber(blockedUsers.length) })}
                    </h2>
                  </div>
                </div>
                {blockedUsers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('menuNoBlockedUsers')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {blockedUsers.map((b) => (
                      <div key={b.blockedUserId} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {b.blockedName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t('blockDatePrefix')} {formatTime(b.createdAtMs)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUnblockUser(b.blockedUserId)}
                          className="min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300"
                        >
                          {t('unblockBtn')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Account Modal */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('confirmDeleteModalTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('confirmDeleteModalDesc')}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowDeleteConfirm(false);
                  await onDeleteAccount();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                {t('confirmDeleteModalYes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
