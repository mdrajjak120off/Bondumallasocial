import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserX,
} from 'lucide-react';
import {
  AudienceVisibility,
  Community,
  CopyrightStrike,
  Friendship,
  PrivacyGlobalDefaults,
  UserProfile,
} from '../../types/social';
import { useLanguage } from '../../lib/i18n';
import { UserAvatar } from '../Avatar';

/* =========================================================================
 * 1. PAGE ACCESS CONTROL ADMIN TAB
 * ========================================================================= */
export function PageAccessAdminTab({
  pages,
  users,
  friendships,
  onUpdatePageRoles,
  onTransferOwnership,
}: {
  pages: Community[];
  users: UserProfile[];
  friendships: Friendship[];
  onUpdatePageRoles?: (
    page: Community,
    admins: string[],
    editors: string[],
    moderators: string[],
  ) => Promise<void>;
  onTransferOwnership?: (page: Community, newOwner: UserProfile) => Promise<void>;
}) {
  const { t, formatNumber } = useLanguage();
  const [search, setSearch] = useState('');
  const [transferTarget, setTransferTarget] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');

  const userMap = useMemo(() => {
    const m = new Map<string, UserProfile>();
    users.forEach((u) => m.set(u.uid, u));
    return m;
  }, [users]);

  const areFriends = (uidA: string, uidB: string) =>
    friendships.some(
      (f) =>
        f.status === 'accepted' &&
        ((f.requesterId === uidA && f.recipientId === uidB) ||
          (f.requesterId === uidB && f.recipientId === uidA)),
    );

  const filteredPages = pages.filter((p) =>
    search.trim()
      ? p.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        p.creatorName.toLowerCase().includes(search.trim().toLowerCase())
      : true,
  );

  const handleRemoveRole = async (
    page: Community,
    uid: string,
    role: 'admin' | 'editor' | 'moderator',
  ) => {
    if (!onUpdatePageRoles) return;
    setBusyId(`${page.id}_${uid}`);
    try {
      const nextAdmins =
        role === 'admin' ? (page.admins || []).filter((id) => id !== uid) : page.admins || [];
      const nextEditors =
        role === 'editor' ? (page.editors || []).filter((id) => id !== uid) : page.editors || [];
      const nextMods =
        role === 'moderator'
          ? (page.moderators || []).filter((id) => id !== uid)
          : page.moderators || [];
      await onUpdatePageRoles(page, nextAdmins, nextEditors, nextMods);
    } finally {
      setBusyId('');
    }
  };

  const handleTransfer = async (page: Community) => {
    if (!onTransferOwnership) return;
    const targetUid = transferTarget[page.id];
    const newOwner = targetUid ? userMap.get(targetUid) : undefined;
    if (!newOwner || newOwner.uid === page.creatorId) return;
    setBusyId(`tr_${page.id}`);
    try {
      await onTransferOwnership(page, newOwner);
      setTransferTarget((prev) => ({ ...prev, [page.id]: '' }));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('adminPageAccessTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('adminPageAccessDesc')}</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPagesPlaceholder')}
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {filteredPages.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
          {t('adminNoPagesFound')}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPages.map((pg) => {
            const roleEntries: { uid: string; role: 'admin' | 'editor' | 'moderator' }[] = [
              ...(pg.admins || []).map((uid) => ({ uid, role: 'admin' as const })),
              ...(pg.editors || []).map((uid) => ({ uid, role: 'editor' as const })),
              ...(pg.moderators || []).map((uid) => ({ uid, role: 'moderator' as const })),
            ];

            return (
              <div
                key={pg.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={pg.name} photoUrl={pg.profileUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {pg.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('pageOwnerLabel')}: <strong>{pg.creatorName}</strong> ·{' '}
                        {formatNumber(pg.memberCount)} {t('followersLabel')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={transferTarget[pg.id] || ''}
                      onChange={(e) =>
                        setTransferTarget((prev) => ({ ...prev, [pg.id]: e.target.value }))
                      }
                      className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-slate-100 max-w-[170px]"
                    >
                      <option value="">{t('selectNewOwnerLabel')}</option>
                      {users
                        .filter((u) => u.uid !== pg.creatorId)
                        .slice(0, 60)
                        .map((u) => (
                          <option key={u.uid} value={u.uid}>
                            {u.displayName}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!transferTarget[pg.id] || busyId === `tr_${pg.id}`}
                      onClick={() => handleTransfer(pg)}
                      className="min-h-[34px] px-3 rounded-lg bg-amber-600 text-white text-[11px] font-semibold disabled:opacity-50 flex items-center gap-1"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      {t('transferBtn')}
                    </button>
                  </div>
                </div>

                {roleEntries.length === 0 ? (
                  <p className="text-xs text-slate-400">{t('adminNoAssignedPageRoles')}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {roleEntries.map(({ uid, role }) => {
                      const u = userMap.get(uid);
                      const isFriendWithOwner = areFriends(pg.creatorId, uid);
                      return (
                        <div
                          key={`${role}_${uid}`}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5"
                        >
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {u?.displayName || uid.slice(0, 8)}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                            {role}
                          </span>
                          {!isFriendWithOwner && (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              · {t('nonFriendInviteTag')}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={busyId === `${pg.id}_${uid}`}
                            onClick={() => handleRemoveRole(pg, uid, role)}
                            className="text-rose-500 hover:text-rose-700 ml-1"
                            aria-label={t('removeBtn')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
 * 2. PRIVACY & PUBLIC CONTENT DEFAULTS ADMIN TAB
 * ========================================================================= */
export function PrivacyDefaultsAdminTab({
  defaults,
  onSaveDefaults,
}: {
  defaults: PrivacyGlobalDefaults;
  onSaveDefaults?: (next: PrivacyGlobalDefaults) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [form, setForm] = useState<PrivacyGlobalDefaults>(defaults);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!onSaveDefaults) return;
    setSaving(true);
    try {
      await onSaveDefaults({ ...form, updatedAtMs: Date.now() });
    } finally {
      setSaving(false);
    }
  };

  const audienceOptions: { value: AudienceVisibility; label: string }[] = [
    { value: 'public', label: t('audiencePublic') },
    { value: 'friends', label: t('audienceFriends') },
    { value: 'only_me', label: t('audienceOnlyMe') },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('adminPrivacyControlsTitle')}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('adminPrivacyControlsDesc')}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('defaultFollowersVisibility')}
          </label>
          <select
            value={form.followersVisibility}
            onChange={(e) =>
              setForm((p) => ({ ...p, followersVisibility: e.target.value as AudienceVisibility }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            {audienceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('defaultFollowingVisibility')}
          </label>
          <select
            value={form.followingVisibility}
            onChange={(e) =>
              setForm((p) => ({ ...p, followingVisibility: e.target.value as AudienceVisibility }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            {audienceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('defaultFriendsVisibility')}
          </label>
          <select
            value={form.friendsVisibility}
            onChange={(e) =>
              setForm((p) => ({ ...p, friendsVisibility: e.target.value as AudienceVisibility }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            {audienceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t('whoCanFollowLabel')}
          </label>
          <select
            value={form.whoCanFollow}
            onChange={(e) =>
              setForm((p) => ({ ...p, whoCanFollow: e.target.value as 'public' | 'friends' }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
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
            value={form.publicPostComments}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                publicPostComments: e.target.value as 'public' | 'friends' | 'mentioned',
              }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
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
            value={form.publicPostNotifications}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                publicPostNotifications: e.target.value as 'public' | 'friends',
              }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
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
            value={form.publicProfileInfo}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                publicProfileInfo: e.target.value as AudienceVisibility,
              }))
            }
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
          >
            {audienceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[40px] px-5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" />
            {saving ? t('saving') : t('saveGlobalDefaultsBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 3. ACCOUNTS CENTER & SECURITY ADMIN TAB
 * ========================================================================= */
export function AccountsCenterAdminTab({
  users,
  pages,
}: {
  users: UserProfile[];
  pages: Community[];
}) {
  const { t, formatNumber } = useLanguage();
  const [search, setSearch] = useState('');

  const pageCountByOwner = useMemo(() => {
    const m = new Map<string, number>();
    pages.forEach((p) => m.set(p.creatorId, (m.get(p.creatorId) || 0) + 1));
    return m;
  }, [pages]);

  const twoFaCount = users.filter((u) => u.settings?.security?.twoFactorEnabled).length;
  const passkeyCount = users.filter((u) => u.settings?.accountsCenter?.passkeyEnabled).length;
  const checkupCount = users.filter(
    (u) => Number(u.settings?.accountsCenter?.securityCheckupDoneAtMs || 0) > 0,
  ).length;
  const deactivationCount = users.filter(
    (u) => u.settings?.accountsCenter?.deactivationRequested,
  ).length;

  const filtered = users.filter((u) =>
    search.trim() ? u.displayName.toLowerCase().includes(search.trim().toLowerCase()) : true,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('adminAccountsSecurityTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('adminAccountsSecurityDesc')}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPeoplePlaceholder')}
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-2 text-blue-600 text-xs font-semibold">
            <KeyRound className="w-4 h-4" />
            2FA Enabled
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(twoFaCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-semibold">
            <Lock className="w-4 h-4" />
            Passkey Enabled
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(passkeyCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-2 text-emerald-600 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Checkup Passed
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(checkupCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-2 text-rose-600 text-xs font-semibold">
            <UserX className="w-4 h-4" />
            Deactivation Req.
          </div>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {formatNumber(deactivationCount)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">{t('userColLabel')}</th>
              <th className="px-4 py-3 font-semibold">2FA</th>
              <th className="px-4 py-3 font-semibold">Passkey</th>
              <th className="px-4 py-3 font-semibold">Sessions</th>
              <th className="px-4 py-3 font-semibold">Linked Pages</th>
              <th className="px-4 py-3 font-semibold">{t('statusColLabel')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.slice(0, 60).map((u) => {
              const twoFa = Boolean(u.settings?.security?.twoFactorEnabled);
              const passkey = Boolean(u.settings?.accountsCenter?.passkeyEnabled);
              const sessionsCount = u.settings?.accountsCenter?.activeSessions?.length || 1;
              const deact = Boolean(u.settings?.accountsCenter?.deactivationRequested);
              return (
                <tr key={u.uid} className="text-slate-800 dark:text-slate-200">
                  <td className="px-4 py-2.5 flex items-center gap-2.5">
                    <UserAvatar name={u.displayName} photoUrl={u.photoUrl} size="xs" />
                    <span className="font-semibold truncate max-w-[160px]">{u.displayName}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-semibold ${twoFa ? 'text-emerald-600' : 'text-slate-400'}`}
                    >
                      {twoFa ? 'ON' : 'OFF'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-semibold ${passkey ? 'text-indigo-600' : 'text-slate-400'}`}
                    >
                      {passkey ? 'ON' : 'OFF'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                      {formatNumber(sessionsCount)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">
                    {formatNumber(pageCountByOwner.get(u.uid) || 0)}
                  </td>
                  <td className="px-4 py-2.5">
                    {deact ? (
                      <span className="text-rose-600 font-semibold">Deactivation Req.</span>
                    ) : (
                      <span className="text-emerald-600 font-semibold">Active</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================================
 * 4. COPYRIGHT STRIKES & TOOLS ADMIN TAB
 * ========================================================================= */
export function CopyrightStrikesAdminTab({
  strikes,
  users,
  onAction,
}: {
  strikes: CopyrightStrike[];
  users: UserProfile[];
  onAction?: (
    strike: CopyrightStrike,
    action: 'issue_strike' | 'remove_content' | 'dismiss' | 'resolve_appeal' | 'suspend_user',
    adminNote: string,
  ) => Promise<void>;
}) {
  const { t, formatNumber, formatTime } = useLanguage();
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CopyrightStrike['status']>('all');

  const userMap = useMemo(() => {
    const m = new Map<string, UserProfile>();
    users.forEach((u) => m.set(u.uid, u));
    return m;
  }, [users]);

  const filtered = strikes.filter((s) => (statusFilter === 'all' ? true : s.status === statusFilter));

  const runAction = async (
    strike: CopyrightStrike,
    action: 'issue_strike' | 'remove_content' | 'dismiss' | 'resolve_appeal' | 'suspend_user',
  ) => {
    if (!onAction) return;
    setBusyId(`${strike.id}_${action}`);
    try {
      await onAction(strike, action, noteMap[strike.id] || strike.adminNote || '');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('adminCopyrightTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('adminCopyrightDesc')}</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CopyrightStrike['status'])}
          className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
        >
          <option value="all">All ({formatNumber(strikes.length)})</option>
          <option value="pending">Pending</option>
          <option value="appealed">Appealed</option>
          <option value="strike_issued">Strike Issued</option>
          <option value="content_removed">Content Removed</option>
          <option value="dismissed">Dismissed</option>
          <option value="appeal_resolved">Appeal Resolved</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
          <Shield className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500">{t('adminNoCopyrightClaims')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const accused = userMap.get(s.accusedUserId);
            const strikeCount = Number(accused?.copyrightStrikesCount || 0);
            return (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-rose-600 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {s.targetType} · {s.status.replace(/_/g, ' ')}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {s.reporterName} <span className="font-normal text-slate-400">vs</span>{' '}
                      {s.accusedUserName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatTime(s.createdAtMs)} · {t('strikesCountLabel')}:{' '}
                      <strong className={strikeCount >= 3 ? 'text-rose-600' : ''}>
                        {formatNumber(strikeCount)}
                      </strong>
                    </p>
                  </div>
                  {s.originalProofUrl && (
                    <a
                      href={s.originalProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t('viewProofLink')}
                    </a>
                  )}
                </div>

                {s.targetPreview && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-2.5">
                    {s.targetPreview}
                  </p>
                )}

                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>{t('copyrightReasonLabel')}:</strong> {s.reason}
                </p>

                {s.appealMessage && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <strong>{t('appealMessageLabel')}:</strong> {s.appealMessage}
                  </div>
                )}

                <input
                  type="text"
                  value={noteMap[s.id] ?? s.adminNote ?? ''}
                  onChange={(e) => setNoteMap((prev) => ({ ...prev, [s.id]: e.target.value }))}
                  placeholder={t('adminNotePlaceholder')}
                  className="w-full min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-slate-100"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId !== ''}
                    onClick={() => runAction(s, 'issue_strike')}
                    className="min-h-[34px] px-3 rounded-lg bg-amber-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {t('issueStrikeBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== ''}
                    onClick={() => runAction(s, 'remove_content')}
                    className="min-h-[34px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('removeContentBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== ''}
                    onClick={() => runAction(s, 'dismiss')}
                    className="min-h-[34px] px-3 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold"
                  >
                    {t('dismissClaimBtn')}
                  </button>
                  {s.status === 'appealed' && (
                    <button
                      type="button"
                      disabled={busyId !== ''}
                      onClick={() => runAction(s, 'resolve_appeal')}
                      className="min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('resolveAppealBtn')}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId !== ''}
                    onClick={() => runAction(s, 'suspend_user')}
                    className="min-h-[34px] px-3 rounded-lg bg-slate-900 dark:bg-slate-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    {t('suspendOffenderBtn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
