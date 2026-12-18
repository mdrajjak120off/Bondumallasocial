import React, { useState } from 'react';
import {
  Ban,
  BarChart3,
  ChevronRight,
  FileText,
  Film,
  HelpCircle,
  Languages,
  LogOut,
  Megaphone,
  MessageCircle,
  Moon,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sun,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { LanguageCode, UserBlock, UserProfile } from '../types/social';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';
import { UserAvatar, VerifiedBadge } from './Avatar';

interface MenuViewProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  blockedUsers: UserBlock[];
  darkMode: boolean;
  onOpenProfile: () => void;
  onOpenCreatorDashboard: () => void;
  onOpenPages: () => void;
  onOpenGroups: () => void;
  onOpenMarketplace: () => void;
  onOpenAds: () => void;
  onOpenShorts: () => void;
  onOpenChat: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenAdmin: () => void;
  onToggleDarkMode: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onUnblockUser: (blockedUserId: string) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function MenuView({
  currentUser,
  isAdmin,
  blockedUsers,
  darkMode,
  onOpenProfile,
  onOpenCreatorDashboard,
  onOpenPages,
  onOpenGroups,
  onOpenMarketplace,
  onOpenAds,
  onOpenShorts,
  onOpenChat,
  onOpenSearch,
  onOpenSettings,
  onOpenHelp,
  onOpenAdmin,
  onToggleDarkMode,
  onChangeLanguage,
  onUnblockUser,
  onDeleteAccount,
  onSignOut,
}: MenuViewProps) {
  const { language, setLanguage, t, formatNumber } = useLanguage();
  const [showBlocked, setShowBlocked] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteErr('');
    try {
      await onDeleteAccount();
    } catch (err: unknown) {
      setDeleteErr(err instanceof Error ? err.message : t('errorGeneric'));
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Profile quick card */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/70 transition-colors text-left"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <UserAvatar name={currentUser.displayName} photoUrl={currentUser.photoUrl} size="lg" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
              <span className="truncate">{currentUser.displayName}</span>
              {currentUser.isVerified && <VerifiedBadge size="sm" />}
            </h2>
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mt-0.5">
              {t('menuViewProfile')}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
      </button>

      {/* Main actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <UserIcon className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('navProfile')}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenCreatorDashboard}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-blue-50/60 dark:hover:bg-blue-950/30 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold text-blue-700 dark:text-blue-400 block">
                {t('navCreatorDashboard')}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('menuSubtitleCreator')}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        </button>

        <button
          type="button"
          onClick={onOpenPages}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">{t('navPages')}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t('menuSubtitlePages')}</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenGroups}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">{t('navGroups')}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t('menuSubtitleGroups')}</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenMarketplace}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">{t('navMarketplace')}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t('menuSubtitleMarketplace')}</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenAds}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">{t('navAds')}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t('menuSubtitleAds')}</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenShorts}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('navShorts')}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenChat}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('menuChatLabel')}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('menuSearchLabel')}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-blue-50/70 dark:hover:bg-blue-950/30 text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-blue-700 dark:text-blue-400 block">{t('navAdmin')}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('menuSubtitleAdmin')}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">
                {t('navSettings')}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('menuSubtitleSettings')}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 block">
                {t('navHelp')}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('menuSubtitleHelp')}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <div className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
              {darkMode ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t('darkModeLabel')} ({darkMode ? t('darkModeOn') : t('darkModeOff')})
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className={`min-h-[34px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              darkMode
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {darkMode ? t('lightModeAction') : t('darkModeAction')}
          </button>
        </div>

        <div className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Languages className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t('languageLabel')}
            </span>
          </div>
          <select
            value={language}
            onChange={(e) => {
              const next = e.target.value as LanguageCode;
              setLanguage(next);
              onChangeLanguage(next);
            }}
            aria-label={t('languageLabel')}
            className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowBlocked((prev) => !prev)}
          className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
              <Ban className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t('menuBlockedListCount', { count: formatNumber(blockedUsers.length) })}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Blocked Users Expansion */}
      {showBlocked && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('blockedUsersTitle')}</h3>
          {blockedUsers.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('menuNoBlockedUsers')}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {blockedUsers.map((b) => (
                <div
                  key={b.blockedUserId}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{b.blockedName}</span>
                  <button
                    type="button"
                    onClick={() => onUnblockUser(b.blockedUserId)}
                    className="min-h-[36px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100"
                  >
                    {t('unblockBtn')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Account Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[56px] px-4 flex items-center gap-3 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left"
        >
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
            <LogOut className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold">{t('logout')}</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full min-h-[56px] px-4 flex items-center gap-3 text-rose-600 hover:bg-rose-50/70 dark:hover:bg-rose-950/30 text-left"
        >
          <div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold">{t('menuDeleteAccountPermanent')}</span>
        </button>
      </div>

      {/* Delete Account Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('menuDeleteAccountTitle')}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('menuDeleteAccountDesc')}
            </p>
            {deleteErr && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-300">
                {deleteErr}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[44px] px-5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? t('menuDeletingBtn') : t('menuDeleteConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
