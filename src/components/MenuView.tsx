import React, { useState } from 'react';
import {
  Ban,
  BarChart3,
  Bookmark,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  Film,
  Gamepad2,
  Globe,
  HeartHandshake,
  HelpCircle,
  LogOut,
  Megaphone,
  MessageCircle,
  Moon,
  Settings,
  Shield,
  ShoppingBag,
  Sun,
  Trash2,
  Tv,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { LanguageCode, UserBlock, UserProfile } from '../types/social';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';
import { UserAvatar, UserBadges } from './Avatar';

interface MenuViewProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  blockedUsers: UserBlock[];
  darkMode: boolean;
  onOpenProfile: () => void;
  onOpenCreatorDashboard: () => void;
  onOpenFriends?: () => void;
  onOpenPages: () => void;
  onOpenGroups: () => void;
  onOpenMarketplace: () => void;
  onOpenWatch?: () => void;
  onOpenEvents?: () => void;
  onOpenGaming?: () => void;
  onOpenFundraisers?: () => void;
  onOpenMemories?: () => void;
  onOpenFeeds?: () => void;
  onOpenAds: () => void;
  onOpenShorts: () => void;
  onOpenChat: () => void;
  onOpenSaved?: () => void;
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

interface MenuGridItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  onClick: () => void;
}

interface MenuSection {
  title: string;
  items: MenuGridItem[];
}

export function MenuView({
  currentUser,
  isAdmin,
  blockedUsers,
  darkMode,
  onOpenProfile,
  onOpenCreatorDashboard,
  onOpenFriends,
  onOpenPages,
  onOpenGroups,
  onOpenMarketplace,
  onOpenWatch,
  onOpenEvents,
  onOpenGaming,
  onOpenFundraisers,
  onOpenMemories,
  onOpenFeeds,
  onOpenAds,
  onOpenShorts,
  onOpenChat,
  onOpenSaved,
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
  const isBn = language === 'bn';
  const [showBlocked, setShowBlocked] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);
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

  const sections: MenuSection[] = [
    {
      title: isBn ? 'মূল ফিচার ও কমিউনিটি' : 'Core & Community',
      items: [
        {
          id: 'shorts',
          label: isBn ? 'রিলস / শর্টস' : t('navShorts'),
          icon: Film,
          iconClass: 'text-rose-500 dark:text-rose-400',
          onClick: onOpenShorts,
        },
        ...(onOpenWatch
          ? [
              {
                id: 'watch',
                label: isBn ? 'ওয়াচ / ভিডিও' : 'Watch / Video',
                icon: Tv,
                iconClass: 'text-blue-500 dark:text-blue-400',
                onClick: onOpenWatch,
              },
            ]
          : []),
        {
          id: 'friends',
          label: isBn ? 'বন্ধুরা' : t('navFriends'),
          icon: UserPlus,
          iconClass: 'text-sky-500 dark:text-sky-400',
          onClick: onOpenFriends || onOpenSearch,
        },
        {
          id: 'messages',
          label: isBn ? 'মেসেজ' : t('navMessages'),
          icon: MessageCircle,
          iconClass: 'text-indigo-500 dark:text-indigo-400',
          onClick: onOpenChat,
        },
        {
          id: 'pages',
          label: isBn ? 'পেজসমূহ' : t('navPages'),
          icon: Flag,
          iconClass: 'text-amber-500 dark:text-amber-400',
          onClick: onOpenPages,
        },
        {
          id: 'groups',
          label: isBn ? 'গ্রুপসমূহ' : t('navGroups'),
          icon: Users,
          iconClass: 'text-teal-500 dark:text-teal-400',
          onClick: onOpenGroups,
        },
        {
          id: 'marketplace',
          label: isBn ? 'মার্কেটপ্লেস' : t('navMarketplace'),
          icon: ShoppingBag,
          iconClass: 'text-emerald-500 dark:text-emerald-400',
          onClick: onOpenMarketplace,
        },
        ...(onOpenEvents
          ? [
              {
                id: 'events',
                label: isBn ? 'ইভেন্টস' : 'Events',
                icon: Calendar,
                iconClass: 'text-pink-500 dark:text-pink-400',
                onClick: onOpenEvents,
              },
            ]
          : []),
        ...(onOpenGaming
          ? [
              {
                id: 'gaming',
                label: isBn ? 'গেমিং' : 'Gaming',
                icon: Gamepad2,
                iconClass: 'text-emerald-500 dark:text-emerald-400',
                onClick: onOpenGaming,
              },
            ]
          : []),
        ...(onOpenFundraisers
          ? [
              {
                id: 'fundraisers',
                label: isBn ? 'ফান্ডরেইজার ও রক্তদান' : 'Fundraisers & Help',
                icon: HeartHandshake,
                iconClass: 'text-rose-500 dark:text-rose-400',
                onClick: onOpenFundraisers,
              },
            ]
          : []),
      ],
    },
    {
      title: isBn ? 'সংরক্ষিত ও ফিডস' : 'Saved, Memories & Feeds',
      items: [
        {
          id: 'saved',
          label: isBn ? 'সংরক্ষিত' : 'Saved',
          icon: Bookmark,
          iconClass: 'text-purple-500 dark:text-purple-400',
          onClick: onOpenSaved || onOpenProfile,
        },
        ...(onOpenMemories
          ? [
              {
                id: 'memories',
                label: isBn ? 'স্মৃতিসমূহ' : 'Memories',
                icon: Clock,
                iconClass: 'text-sky-500 dark:text-sky-400',
                onClick: onOpenMemories,
              },
            ]
          : []),
        ...(onOpenFeeds
          ? [
              {
                id: 'feeds',
                label: isBn ? 'ফিডস এক্সপ্লোরার' : 'Feeds',
                icon: Compass,
                iconClass: 'text-blue-500 dark:text-blue-400',
                onClick: onOpenFeeds,
              },
            ]
          : []),
      ],
    },
    {
      title: isBn ? 'ক্রিয়েটর, অ্যাডস ও সেটিংস' : 'Creator, Settings & Safety',
      items: [
        {
          id: 'ads',
          label: isBn ? 'অ্যাডস ম্যানেজার' : t('navAds'),
          icon: Megaphone,
          iconClass: 'text-orange-500 dark:text-orange-400',
          onClick: onOpenAds,
        },
        {
          id: 'creator-dashboard',
          label: isBn ? 'ক্রিয়েটর ড্যাশবোর্ড' : t('navCreatorDashboard'),
          icon: BarChart3,
          iconClass: 'text-blue-600 dark:text-[#3b82f6]',
          onClick: onOpenCreatorDashboard,
        },
        {
          id: 'settings',
          label: isBn ? 'সেটিংস ও প্রাইভেসি' : t('navSettings'),
          icon: Settings,
          iconClass: 'text-slate-500 dark:text-slate-300',
          onClick: onOpenSettings,
        },
        {
          id: 'help',
          label: isBn ? 'হেল্প ও সাপোর্ট' : t('navHelp'),
          icon: HelpCircle,
          iconClass: 'text-cyan-500 dark:text-cyan-400',
          onClick: onOpenHelp,
        },
        ...(isAdmin
          ? [
              {
                id: 'admin',
                label: isBn ? 'অ্যাডমিন প্যানেল' : t('navAdmin'),
                icon: Shield,
                iconClass: 'text-rose-500 dark:text-rose-400',
                onClick: onOpenAdmin,
              },
            ]
          : []),
        {
          id: 'language',
          label: isBn ? 'ভাষা (Language)' : t('languageLabel'),
          icon: Globe,
          iconClass: 'text-emerald-500 dark:text-emerald-400',
          onClick: () => setLangModalOpen(true),
        },
        {
          id: 'theme',
          label: darkMode
            ? isBn
              ? 'লাইট মোড'
              : 'Light Mode'
            : isBn
              ? 'ডার্ক মোড'
              : 'Dark Mode',
          icon: darkMode ? Sun : Moon,
          iconClass: darkMode
            ? 'text-amber-500 dark:text-amber-400'
            : 'text-indigo-500 dark:text-indigo-400',
          onClick: onToggleDarkMode,
        },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Profile Summary Card */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="w-full bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] hover:border-blue-500/40 dark:hover:border-blue-500/40 p-4 sm:p-5 flex items-center justify-between gap-3 transition-colors text-left"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <UserAvatar
            name={currentUser.displayName}
            photoUrl={currentUser.photoUrl}
            size="lg"
            online
          />
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate flex items-center gap-1.5">
              <span className="truncate">{currentUser.displayName}</span>
              <UserBadges user={currentUser} size="sm" />
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {isBn ? 'আপনার প্রোফাইল দেখুন ও এডিট করুন' : 'View & edit your profile'}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
      </button>

      {/* Categorized Shortcut Grids */}
      {sections.map((section) => (
        <div key={section.title} className="space-y-2">
          <p className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {section.title}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="group bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] hover:border-blue-500/40 dark:hover:border-blue-500/40 hover:bg-slate-50 dark:hover:bg-[#132238] p-4 flex flex-col items-start gap-2.5 text-left transition-all"
                >
                  <Icon
                    className={`w-6 h-6 shrink-0 ${item.iconClass} group-hover:scale-105 transition-transform`}
                  />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Blocked Users & Account Actions */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-[14px] border border-slate-200 dark:border-[#1c2c42] divide-y divide-slate-100 dark:divide-[#1c2c42] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBlocked((prev) => !prev)}
          className="w-full min-h-[52px] px-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#132238] text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <Ban className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t('menuBlockedListCount', { count: formatNumber(blockedUsers.length) })}
            </span>
          </div>
          <ChevronRight
            className={`w-4 h-4 text-slate-400 transition-transform ${showBlocked ? 'rotate-90' : ''}`}
          />
        </button>

        {showBlocked && (
          <div className="p-4 space-y-2.5 bg-slate-50/50 dark:bg-[#0a1424]/50">
            {blockedUsers.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('menuNoBlockedUsers')}</p>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-[#1c2c42]">
                {blockedUsers.map((b) => (
                  <div
                    key={b.blockedUserId}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {b.blockedName}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(b.blockedUserId)}
                      className="min-h-[34px] px-3 rounded-xl bg-blue-50 dark:bg-[#122b4d] text-blue-700 dark:text-[#60a5fa] text-xs font-semibold hover:bg-blue-100 dark:hover:bg-[#1a3963]"
                    >
                      {t('unblockBtn')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[52px] px-4 flex items-center gap-3 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#132238] text-left transition-colors"
        >
          <LogOut className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span className="text-sm font-semibold">{t('logout')}</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full min-h-[52px] px-4 flex items-center gap-3 text-rose-600 dark:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 text-left transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span className="text-sm font-semibold">{t('menuDeleteAccountPermanent')}</span>
        </button>
      </div>

      {/* Language Picker Modal */}
      {langModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#1c2c42] flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-500" />
                <span>{t('languageLabel')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setLangModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-[#142338] text-slate-500 dark:text-slate-400 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 grid grid-cols-1 gap-1.5 max-h-[60vh] overflow-y-auto bm-scroll">
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLanguage(opt.code);
                      onChangeLanguage(opt.code);
                      setLangModalOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                      selected
                        ? 'bg-blue-50 dark:bg-[#122b4d] text-blue-700 dark:text-[#60a5fa] border border-blue-200 dark:border-[#224675]'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#142338] border border-transparent'
                    }`}
                  >
                    <span>{opt.nativeLabel}</span>
                    {selected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white dark:bg-[#0e1a2b] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t('menuDeleteAccountTitle')}
            </h3>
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
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-[#142338] text-slate-700 dark:text-slate-200 text-sm font-medium"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[42px] px-5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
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
