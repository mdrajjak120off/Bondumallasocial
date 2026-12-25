import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Film,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Send,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { Post, ShortVideo, UserProfile } from '../../types/social';
import {
  formatBytes,
  LastDailyBackupInfo,
  loadLastDailyBackup,
  loadTelegramRetryQueue,
  TelegramTestResponse,
  testTelegramConnection,
} from '../../lib/telegramMedia';

interface TelegramStorageTabProps {
  users: UserProfile[];
  posts: Post[];
  shorts: ShortVideo[];
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

interface UnifiedBackupItem {
  key: string;
  id: string;
  kind: 'user' | 'post' | 'short';
  mediaType: 'user' | 'image' | 'video' | 'short' | 'text';
  authorName: string;
  preview: string;
  fileSize?: number;
  status: 'synced' | 'backup_pending' | 'failed' | 'none';
  errorReason?: string;
  messageId?: number;
  messageUrl?: string;
  lastBackupAtMs?: number;
  createdAtMs: number;
}

/**
 * View-only Admin Panel "Telegram Backup" dashboard.
 * Everything runs automatically in the background with exponential-backoff retries
 * and a once-per-day full JSON backup — no manual Re-backup button is needed.
 */
export function TelegramStorageTab({
  users,
  posts,
  shorts,
  onStatusMessage,
  onErrorMessage,
}: TelegramStorageTabProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TelegramTestResponse | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [dailyBackup, setDailyBackup] = useState<LastDailyBackupInfo | null>(() =>
    loadLastDailyBackup(),
  );
  const [filter, setFilter] = useState<'all' | 'pending' | 'users' | 'content' | 'synced'>('all');

  // Check server configuration status & refresh daily backup info on mount
  useEffect(() => {
    let active = true;
    fetch('/api/telegram/status')
      .then((r) => r.json())
      .then((data: { configured?: boolean }) => {
        if (active) setConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    setDailyBackup(loadLastDailyBackup());
    return () => {
      active = false;
    };
  }, []);

  const retryQueueCount = useMemo(() => loadTelegramRetryQueue().length, [users, posts, shorts]);

  const items = useMemo<UnifiedBackupItem[]>(() => {
    const userItems: UnifiedBackupItem[] = users.map((u) => {
      const hasBackup = Boolean(u.telegramMessageId && u.telegramMessageId > 0);
      const status: UnifiedBackupItem['status'] =
        u.telegramBackupStatus || (hasBackup ? 'synced' : 'backup_pending');
      return {
        key: `user:${u.uid}`,
        id: u.uid,
        kind: 'user',
        mediaType: 'user',
        authorName: u.displayName || 'Member',
        preview: u.emailNote ? `${u.emailNote}` : `UID: ${u.uid.slice(0, 12)}...`,
        status,
        errorReason: u.telegramBackupError || '',
        messageId: u.telegramMessageId,
        messageUrl: u.telegramMessageUrl,
        lastBackupAtMs: u.telegramLastBackupAtMs || 0,
        createdAtMs: u.updatedAtMs || u.createdAtMs || 0,
      };
    });

    const postItems: UnifiedBackupItem[] = posts.map((p) => {
      const mediaType: UnifiedBackupItem['mediaType'] =
        p.telegramMediaType === 'video'
          ? 'video'
          : p.telegramMediaType === 'short'
            ? 'short'
            : p.photoUrl
              ? 'image'
              : p.linkType === 'video'
                ? 'video'
                : 'text';
      const status: UnifiedBackupItem['status'] =
        p.telegramBackupStatus ||
        (p.telegramMessageId || p.telegramFileId ? 'synced' : 'backup_pending');

      return {
        key: `post:${p.id}`,
        id: p.id,
        kind: 'post',
        mediaType,
        authorName: p.authorName || 'Member',
        preview: p.text || (p.photoUrl ? 'Image post' : 'Media post'),
        fileSize: p.telegramFileSize,
        status,
        errorReason: p.telegramBackupError || '',
        messageId: p.telegramMessageId,
        messageUrl: p.telegramMessageUrl,
        lastBackupAtMs: p.telegramLastBackupAtMs || 0,
        createdAtMs: p.createdAtMs || 0,
      };
    });

    const shortItems: UnifiedBackupItem[] = shorts.map((s) => {
      const status: UnifiedBackupItem['status'] =
        s.telegramBackupStatus ||
        (s.telegramMessageId || s.telegramFileId ? 'synced' : 'backup_pending');
      return {
        key: `short:${s.id}`,
        id: s.id,
        kind: 'short',
        mediaType: 'short',
        authorName: s.authorName || 'Member',
        preview: s.title || 'Short video',
        fileSize: s.telegramFileSize,
        status,
        errorReason: s.telegramBackupError || '',
        messageId: s.telegramMessageId,
        messageUrl: s.telegramMessageUrl,
        lastBackupAtMs: s.telegramLastBackupAtMs || 0,
        createdAtMs: s.createdAtMs || 0,
      };
    });

    return [...userItems, ...postItems, ...shortItems].sort(
      (a, b) => Math.max(b.lastBackupAtMs || 0, b.createdAtMs) - Math.max(a.lastBackupAtMs || 0, a.createdAtMs),
    );
  }, [users, posts, shorts]);

  const counts = useMemo(() => {
    const synced = items.filter((i) => i.status === 'synced');
    const latestSyncedMs = items.reduce(
      (max, item) => (item.status === 'synced' ? Math.max(max, item.lastBackupAtMs || 0) : max),
      dailyBackup?.timestamp || 0,
    );
    return {
      usersSynced: synced.filter((i) => i.mediaType === 'user').length,
      usersTotal: users.length,
      images: synced.filter((i) => i.mediaType === 'image').length,
      videos: synced.filter((i) => i.mediaType === 'video').length,
      shorts: synced.filter((i) => i.mediaType === 'short').length,
      texts: synced.filter((i) => i.mediaType === 'text').length,
      pending: items.filter((i) => i.status === 'backup_pending' || i.status === 'failed').length,
      latestSyncedMs,
    };
  }, [items, users.length, dailyBackup]);

  const visibleItems = useMemo(() => {
    let filtered = items;
    if (filter === 'pending') {
      filtered = items.filter((i) => i.status === 'backup_pending' || i.status === 'failed');
    } else if (filter === 'users') {
      filtered = items.filter((i) => i.kind === 'user');
    } else if (filter === 'content') {
      filtered = items.filter((i) => i.kind !== 'user');
    } else if (filter === 'synced') {
      filtered = items.filter((i) => i.status === 'synced');
    }
    return filtered.slice(0, 60);
  }, [items, filter]);

  const formatTimestamp = (ms?: number) => {
    if (!ms || ms <= 0) return 'Not yet recorded';
    try {
      return new Date(ms).toLocaleString();
    } catch {
      return '—';
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testTelegramConnection();
      setTestResult(result);
      setConfigured(result.connected ? true : configured);
      if (result.connected) {
        onStatusMessage(
          `Telegram connected successfully! Test message sent${result.chatTitle ? ` to "${result.chatTitle}"` : ''}.`,
        );
      } else {
        onErrorMessage(result.error || 'Telegram connection test failed.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach /api/telegram/test.';
      setTestResult({ connected: false, messageId: 0, messageUrl: '', error: msg });
      onErrorMessage(msg);
    } finally {
      setTesting(false);
    }
  };

  const renderTypeIcon = (mediaType: UnifiedBackupItem['mediaType']) => {
    if (mediaType === 'user') return <UserCheck className="w-3.5 h-3.5 text-sky-500" />;
    if (mediaType === 'image') return <ImageIcon className="w-3.5 h-3.5 text-blue-500" />;
    if (mediaType === 'video') return <Video className="w-3.5 h-3.5 text-purple-500" />;
    if (mediaType === 'short') return <Film className="w-3.5 h-3.5 text-rose-500" />;
    return <FileText className="w-3.5 h-3.5 text-emerald-500" />;
  };

  return (
    <div className="space-y-5">
      {/* Header & view-only live status */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <HardDrive className="w-5 h-5 text-sky-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Telegram Backup
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                configured === true
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : configured === false
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-100 dark:bg-[#142338] text-slate-600 dark:text-slate-300'
              }`}
            >
              {configured === true ? (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Connected</span>
                </>
              ) : configured === false ? (
                <>
                  <AlertCircle className="w-3 h-3" />
                  <span>Env vars missing</span>
                </>
              ) : (
                <span>Checking...</span>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            100% automatic background backup (view-only). New signups, profile updates, images,
            videos, Shorts, text posts, and daily full JSON exports run automatically with
            exponential-backoff retries. Passwords and OTPs are never sent.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={testing}
          className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
        >
          {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>{testing ? 'Testing...' : 'Test Connection'}</span>
        </button>
      </div>

      {/* Test result feedback banner */}
      {testResult && (
        <div
          className={`rounded-2xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            testResult.connected
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {testResult.connected ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>
              {testResult.connected
                ? `Connected${testResult.botUsername ? ` as @${testResult.botUsername}` : ''}! Test message #${testResult.messageId} delivered${testResult.chatTitle ? ` to "${testResult.chatTitle}"` : ''}.`
                : `${testResult.step ? `[${testResult.step}] ` : ''}${testResult.telegramErrorCode ? `Error ${testResult.telegramErrorCode}: ` : ''}${testResult.error || 'Connection failed. Check server environment variables.'}`}
            </span>
          </div>
          {testResult.messageUrl && (
            <a
              href={testResult.messageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold underline whitespace-nowrap"
            >
              <span>Open message</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Last Successful Backup & Daily JSON Snapshot card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Last Successful Backup
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {formatTimestamp(counts.latestSyncedMs)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {retryQueueCount > 0
                ? `${retryQueueCount} item(s) queued locally for automatic backoff retry`
                : 'Auto-retry queue is clear'}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Archive className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Daily Full JSON Backup
            </p>
            {dailyBackup ? (
              <>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {dailyBackup.filename}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    ({formatBytes(dailyBackup.fileSize)})
                  </span>
                  {dailyBackup.messageUrl && (
                    <a
                      href={dailyBackup.messageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      <span>#{dailyBackup.messageId}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {dailyBackup.counts
                    ? `Users: ${dailyBackup.counts.users} · Posts: ${dailyBackup.counts.posts} · Shorts: ${dailyBackup.counts.shorts} · Comments: ${dailyBackup.counts.comments} · Likes: ${dailyBackup.counts.likes} · Followers: ${dailyBackup.counts.followers}`
                    : formatTimestamp(dailyBackup.timestamp)}
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Scheduled automatically once daily (via Vercel Cron and active admin session).
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Backup count metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Users className="w-3.5 h-3.5 text-sky-500" />
            <span>Users Backed Up</span>
          </div>
          <p className="mt-1 text-xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
            {counts.usersSynced}
            <span className="text-xs font-medium text-slate-400"> / {counts.usersTotal}</span>
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Images</p>
          <p className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
            {counts.images}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Videos</p>
          <p className="mt-1 text-xl font-bold text-purple-600 dark:text-purple-400 tabular-nums">
            {counts.videos}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Shorts</p>
          <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            {counts.shorts}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Text Posts</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {counts.texts}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pending / Failed</p>
          <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {counts.pending}
          </p>
        </div>
      </div>

      {/* View-only backup log table */}
      <section className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-[#1c2c42] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Backup Activity ({visibleItems.length})
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['all', 'pending', 'users', 'content', 'synced'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-[#142338] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1a2d47]'
                }`}
              >
                {key === 'pending' ? `Pending (${counts.pending})` : key}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#132238] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-[#1c2c42]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">User / Author</th>
                <th className="px-4 py-2.5 font-semibold">Preview</th>
                <th className="px-4 py-2.5 font-semibold">Size</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Telegram / Error Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1c2c42]">
              {visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No backup records found for this filter.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => {
                  const isSynced = item.status === 'synced';
                  return (
                    <tr
                      key={item.key}
                      className="hover:bg-slate-50/70 dark:hover:bg-[#132238]/60 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-semibold capitalize text-slate-700 dark:text-slate-200">
                          {renderTypeIcon(item.mediaType)}
                          {item.mediaType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {item.authorName}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                        {item.preview}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatBytes(item.fileSize)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isSynced ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Synced
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold">
                            <Clock className="w-3 h-3" />
                            {item.status === 'failed' ? 'Failed' : 'Auto-retrying'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-[280px]">
                        {isSynced && item.messageUrl ? (
                          <a
                            href={item.messageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline"
                          >
                            <span>Message #{item.messageId}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : item.errorReason ? (
                          <span
                            title={item.errorReason}
                            className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 truncate max-w-[260px]"
                          >
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.errorReason}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">
                            {isSynced ? `#${item.messageId || '—'}` : 'Queued for automatic sync'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
