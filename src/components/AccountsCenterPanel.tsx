import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Megaphone,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import {
  Community,
  DEFAULT_USER_SETTINGS,
  UserPrivateInfo,
  UserProfile,
  UserSettings,
} from '../types/social';
import { useLanguage } from '../lib/i18n';
import { UserAvatar } from './Avatar';

export type AccountsCenterSection =
  | 'profiles'
  | 'connected'
  | 'personal'
  | 'security'
  | 'info'
  | 'ads'
  | 'pay';

interface AccountsCenterPanelProps {
  currentUser: UserProfile;
  userPrivateInfo: UserPrivateInfo | null;
  myPages: Community[];
  settings: Required<UserSettings>;
  saving: boolean;
  onUpdateSecurity: (patch: Partial<NonNullable<UserSettings['security']>>) => Promise<void>;
  onUpdateAccountsCenter: (
    patch: Partial<NonNullable<UserSettings['accountsCenter']>>,
  ) => Promise<void>;
  onSavePrivateInfo: (updates: {
    contactEmail: string;
    phone: string;
    birthday: string;
    country: string;
  }) => Promise<void>;
  onChangePassword: (newPassword: string) => Promise<void>;
  onDownloadMyData: () => void;
  onRequestDelete: () => void;
  onNavigateVerification: () => void;
  onOpenProfile?: (uid: string) => void;
  onBackToSettings?: () => void;
}

const PAYMENT_WALLETS = [
  { id: 'bKash', label: 'bKash', color: 'text-pink-600 bg-pink-50 dark:bg-pink-950/40' },
  { id: 'Nagad', label: 'Nagad', color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40' },
  { id: 'Rocket', label: 'Rocket', color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40' },
  { id: 'Upay', label: 'Upay', color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40' },
  { id: 'Card', label: 'Debit / Credit Card', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' },
  { id: 'Bank', label: 'Bank Account', color: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800' },
];

const AD_TOPICS = ['Technology', 'Entertainment', 'Shopping', 'Sports', 'Travel', 'Education'];

export function AccountsCenterPanel({
  currentUser,
  userPrivateInfo,
  myPages,
  settings,
  saving,
  onUpdateSecurity,
  onUpdateAccountsCenter,
  onSavePrivateInfo,
  onChangePassword,
  onDownloadMyData,
  onRequestDelete,
  onNavigateVerification,
  onOpenProfile,
  onBackToSettings,
}: AccountsCenterPanelProps) {
  const { t, formatNumber, formatTime } = useLanguage();
  const [section, setSection] = useState<AccountsCenterSection>('profiles');

  const ac = {
    ...DEFAULT_USER_SETTINGS.accountsCenter,
    ...(settings.accountsCenter || {}),
  };

  // Personal details local state
  const [contactEmail, setContactEmail] = useState(
    userPrivateInfo?.contactEmail || userPrivateInfo?.email || '',
  );
  const [phone, setPhone] = useState(userPrivateInfo?.phone || '');
  const [birthday, setBirthday] = useState(userPrivateInfo?.birthday || '');
  const [country, setCountry] = useState(userPrivateInfo?.country || 'Bangladesh');
  const [memorialContact, setMemorialContact] = useState(ac.memorializationContact || '');

  // Password local state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  // Ensure current device session appears in active sessions list
  const sessions = useMemo(() => {
    const existing = Array.isArray(ac.activeSessions) ? ac.activeSessions : [];
    if (existing.length > 0) return existing;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Web Browser';
    const isMobile = /Mobile|Android|iPhone/i.test(ua);
    const browser = /Edg/i.test(ua)
      ? 'Edge'
      : /Chrome/i.test(ua)
        ? 'Chrome'
        : /Firefox/i.test(ua)
          ? 'Firefox'
          : /Safari/i.test(ua)
            ? 'Safari'
            : 'Browser';
    return [
      {
        id: 'current-device',
        device: `${browser} · ${isMobile ? 'Mobile Device' : 'Desktop'}`,
        location: userPrivateInfo?.country || 'Bangladesh',
        lastActiveMs: Date.now(),
        current: true,
      },
    ];
  }, [ac.activeSessions, userPrivateInfo?.country]);

  const navItems: {
    id: AccountsCenterSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'profiles', label: t('acProfilesTitle'), icon: User },
    { id: 'connected', label: t('acConnectedExpTitle'), icon: Layers },
    { id: 'personal', label: t('acPersonalDetailsTitle'), icon: ShieldCheck },
    { id: 'security', label: t('acPasswordSecurityTitle'), icon: KeyRound },
    { id: 'info', label: t('acInfoPermissionsTitle'), icon: Download },
    { id: 'ads', label: t('acAdPreferencesTitle'), icon: Megaphone },
    { id: 'pay', label: t('acBondhumelaPayTitle'), icon: Wallet },
  ];

  const handleToggleWallet = async (walletId: string) => {
    const current = Array.isArray(ac.linkedPaymentMethods) ? ac.linkedPaymentMethods : [];
    const next = current.includes(walletId)
      ? current.filter((w) => w !== walletId)
      : [...current, walletId];
    await onUpdateAccountsCenter({ linkedPaymentMethods: next });
  };

  const handleRemoteLogout = async (sessionId: string) => {
    const next = sessions.filter((s) => s.id !== sessionId);
    await onUpdateAccountsCenter({ activeSessions: next });
  };

  const handleRunSecurityCheckup = async () => {
    await onUpdateAccountsCenter({ securityCheckupDoneAtMs: Date.now() });
  };

  const handleToggleDeactivation = async () => {
    await onUpdateAccountsCenter({ deactivationRequested: !ac.deactivationRequested });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    if (newPassword.length < 6) {
      setPwMsg(t('authWeakPassword'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg(t('errorGeneric'));
      return;
    }
    try {
      await onChangePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg(t('savedToast'));
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : t('errorGeneric'));
    }
  };

  const handleToggleAdTopic = async (topic: string) => {
    const current = Array.isArray(ac.recentAdvertisers) ? ac.recentAdvertisers : [];
    const next = current.includes(topic)
      ? current.filter((item) => item !== topic)
      : [...current, topic];
    await onUpdateAccountsCenter({ recentAdvertisers: next });
  };

  return (
    <div className="bg-white dark:bg-[#111f33] rounded-2xl border border-slate-200 dark:border-[#1c2c42] shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#1c2c42] bg-gradient-to-r from-blue-50/70 via-white to-indigo-50/60 dark:from-[#0f1d32] dark:via-[#111f33] dark:to-[#13223b]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBackToSettings && (
              <button
                type="button"
                onClick={onBackToSettings}
                aria-label={t('back')}
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Bondhumela
              </p>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('acTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('acSubtitle')}</p>
            </div>
          </div>
          {ac.securityCheckupDoneAtMs ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('acCheckupPassed')}
            </span>
          ) : null}
        </div>
      </div>

      {/* Layout: left rail on desktop, horizontal chips on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
        <nav className="p-2.5 sm:p-3 border-b md:border-b-0 md:border-r border-slate-100 dark:border-[#1c2c42] flex md:flex-col gap-1 overflow-x-auto bg-slate-50/60 dark:bg-[#0d192b]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 sm:p-5 space-y-4">
          {/* 1. Profiles */}
          {section === 'profiles' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acProfilesTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('acProfilesDesc')}</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {currentUser.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acPrimaryProfile')} · ID: {currentUser.uid.slice(0, 10)}…
                    </p>
                  </div>
                </div>
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenProfile(currentUser.uid)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t('viewDetailsBtn')}
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t('acLinkedPages')} ({formatNumber(myPages.length)})
                </p>
                {myPages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center">
                    {t('acNoLinkedPages')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {myPages.map((pg) => (
                      <div
                        key={pg.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 flex items-center gap-2.5"
                      >
                        <UserAvatar name={pg.name} photoUrl={pg.profileUrl} size="xs" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {pg.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {pg.category || 'Page'} · {formatNumber(pg.memberCount)} {t('followersLabel')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. Connected Experiences */}
          {section === 'connected' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acConnectedExpTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acConnectedExpDesc')}
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5">
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t('acCrossAccountLogin')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acCrossAccountLoginHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(ac.crossAccountLogin)}
                    disabled={saving}
                    onChange={(e) => onUpdateAccountsCenter({ crossAccountLogin: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t('acShareAcrossProfiles')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acShareAcrossProfilesHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(ac.connectedExperiences)}
                    disabled={saving}
                    onChange={(e) =>
                      onUpdateAccountsCenter({ connectedExperiences: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 3. Personal Details */}
          {section === 'personal' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acPersonalDetailsTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acPersonalDetailsDesc')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {t('emailLabel')}
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {t('phoneLabel')}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {t('birthdayLabel')}
                  </label>
                  <input
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {t('countryLabel')}
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => onSavePrivateInfo({ contactEmail, phone, birthday, country })}
                className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                {t('saveChanges')}
              </button>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <BadgeCheck
                    className={`w-5 h-5 ${currentUser.isVerified ? 'text-blue-600' : 'text-slate-400'}`}
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acIdentityConfirmation')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {currentUser.isVerified ? t('verifiedLabel') : t('acNotVerifiedHint')}
                    </p>
                  </div>
                </div>
                {!currentUser.isVerified && (
                  <button
                    type="button"
                    onClick={onNavigateVerification}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold"
                  >
                    {t('applyNowBtn')}
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t('acMemorializationTitle')}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={memorialContact}
                    onChange={(e) => setMemorialContact(e.target.value)}
                    placeholder={t('acMemorializationPlaceholder')}
                    className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      onUpdateAccountsCenter({ memorializationContact: memorialContact.trim() })
                    }
                    className="min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
                  >
                    {t('saveChanges')}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    {t('acAccountOwnershipTitle')}
                  </p>
                  <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80">
                    {ac.deactivationRequested
                      ? t('acDeactivationPending')
                      : t('acAccountOwnershipHint')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleToggleDeactivation}
                    className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
                  >
                    {ac.deactivationRequested ? t('cancel') : t('acDeactivateBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={onRequestDelete}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('delete')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. Password and Security */}
          {section === 'security' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acPasswordSecurityTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acPasswordSecurityDesc')}
                </p>
              </div>

              <form
                onSubmit={handlePasswordChange}
                className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600" />
                  {t('acChangePassword')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('newPasswordPlaceholder')}
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('confirmPasswordPlaceholder')}
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                {pwMsg && <p className="text-xs font-semibold text-blue-600">{pwMsg}</p>}
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[36px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  {t('saveChanges')}
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5">
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acTwoFactorLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acTwoFactorHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.security.twoFactorEnabled)}
                    disabled={saving}
                    onChange={(e) => onUpdateSecurity({ twoFactorEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acLoginAlertsLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acLoginAlertsHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.security.loginAlerts)}
                    disabled={saving}
                    onChange={(e) => onUpdateSecurity({ loginAlerts: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acPasskeyLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acPasskeyHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(ac.passkeyEnabled)}
                    disabled={saving}
                    onChange={(e) => onUpdateAccountsCenter({ passkeyEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
              </div>

              {/* Where you're logged in */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                  {t('acActiveSessionsTitle')}
                </p>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {s.device}{' '}
                          {s.current && (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              · {t('acThisDevice')}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.location} · {formatTime(s.lastActiveMs)}
                        </p>
                      </div>
                      {!s.current && (
                        <button
                          type="button"
                          onClick={() => handleRemoteLogout(s.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1"
                        >
                          <LogOut className="w-3 h-3" />
                          {t('logout')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Security Checkup */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {ac.securityCheckupDoneAtMs ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acSecurityCheckupTitle')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ac.securityCheckupDoneAtMs
                        ? `${t('acCheckupPassed')} · ${formatTime(ac.securityCheckupDoneAtMs)}`
                        : t('acSecurityCheckupHint')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRunSecurityCheckup}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  {t('acRunCheckupBtn')}
                </button>
              </div>
            </div>
          )}

          {/* 5. Your information and permissions */}
          {section === 'info' && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acInfoPermissionsTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acInfoPermissionsDesc')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {t('acDownloadArchiveTitle')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('acDownloadArchiveHint')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDownloadMyData}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('acDownloadBtn')}
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5">
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {t('acOffSiteActivityLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t('acOffSiteActivityHint')}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.security.offSiteActivity)}
                    disabled={saving}
                    onChange={(e) => onUpdateSecurity({ offSiteActivity: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 6. Ad Preferences */}
          {section === 'ads' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acAdPreferencesTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acAdPreferencesDesc')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t('acAdPersonalizationLabel')}
                </p>
                <div className="flex gap-2">
                  {(['personalized', 'general'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={saving}
                      onClick={() => onUpdateSecurity({ adTopicsPreference: mode })}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        settings.security.adTopicsPreference === mode
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mode === 'personalized' ? t('acPersonalizedAds') : t('acGeneralAds')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t('acAdTopicsTitle')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {AD_TOPICS.map((topic) => {
                    const selected = (ac.recentAdvertisers || []).includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleAdTopic(topic)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7. Bondhumela Pay */}
          {section === 'pay' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('acBondhumelaPayTitle')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('acBondhumelaPayDesc')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t('acEarningsWallet')}
                  </p>
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                    ৳ {formatNumber(Number(currentUser.walletBalance || 0))}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 bg-slate-50/70 dark:bg-slate-800/40">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t('acAdWallet')}
                  </p>
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                    ৳ {formatNumber(Number(currentUser.adWalletBalance || 0))}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_WALLETS.map((w) => {
                  const connected = (ac.linkedPaymentMethods || []).includes(w.id);
                  return (
                    <div
                      key={w.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${w.color}`}>
                          <CreditCard className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {w.label}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {connected ? t('acConnected') : t('acNotConnected')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleWallet(w.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                          connected
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {connected ? t('acDisconnectBtn') : t('acConnectBtn')}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('acPaySecurityNote')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
