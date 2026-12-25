import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Film,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Send,
  Video,
} from 'lucide-react';
import { Post, ShortVideo } from '../../types/social';
import {
  formatBytes,
  TelegramTestResponse,
  testTelegramConnection,
} from '../../lib/telegramMedia';

interface TelegramStorageTabProps {
  posts: Post[];
  shorts: ShortVideo[];
  onRebackupPost: (post: Post) => Promise<void>;
  onRebackupShort: (short: ShortVideo) => Promise<void>;
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

interface UnifiedBackupItem {
  key: string;
  id: string;
  kind: 'post' | 'short';
  mediaType: 'image' | 'video' | 'short' | 'text';
  authorName: string;
  preview: string;
  fileSize?: number;
  status: 'synced' | 'backup_pending' | 'failed' | 'none';
  messageId?: number;
  messageUrl?: string;
  fileId?: string;
  createdAtMs: number;
  rawPost?: Post;
  rawShort?: ShortVideo;
}

/**
 * Admin Panel "Telegram Storage" tab.
 * Displays backup counts by media type, runs live channel connection tests,
 * lists recent items with Telegram message links, and allows re-backing up pending/failed items.
 */
export function TelegramStorageTab({
  posts,
  shorts,
  onRebackupPost,
  onRebackupShort,
  onStatusMessage,
  onErrorMessage,
}: TelegramStorageTabProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TelegramTestResponse | null>(null);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'synced'>('all');

  const items = useMemo<UnifiedBackupItem[]>(() => {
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
      const status =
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
        messageId: p.telegramMessageId,
        messageUrl: p.telegramMessageUrl,
        fileId: p.telegramFileId,
        createdAtMs: p.createdAtMs || 0,
        rawPost: p,
      };
    });

    const shortItems: UnifiedBackupItem[] = shorts.map((s) => {
      const status =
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
        messageId: s.telegramMessageId,
        messageUrl: s.telegramMessageUrl,
        fileId: s.telegramFileId,
        createdAtMs: s.createdAtMs || 0,
        rawShort: s,
      };
    });

    return [...postItems, ...shortItems].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [posts, shorts]);

  const counts = useMemo(() => {
    const synced = items.filter((i) => i.status === 'synced');
    return {
      totalSynced: synced.length,
      images: synced.filter((i) => i.mediaType === 'image').length,
      videos: synced.filter((i) => i.mediaType === 'video').length,
      shorts: synced.filter((i) => i.mediaType === 'short').length,
      texts: synced.filter((i) => i.mediaType === 'text').length,
      pending: items.filter((i) => i.status === 'backup_pending' || i.status === 'failed').length,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    if (filter === 'pending') {
      return items.filter((i) => i.status === 'backup_pending' || i.status === 'failed').slice(0, 50);
    }
    if (filter === 'synced') {
      return items.filter((i) => i.status === 'synced').slice(0, 50);
    }
    return items.slice(0, 50);
  }, [items, filter]);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testTelegramConnection();
      setTestResult(result);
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

  const handleRetry = async (item: UnifiedBackupItem) => {
    setRetryingKey(item.key);
    try {
      if (item.kind === 'post' && item.rawPost) {
        await onRebackupPost(item.rawPost);
        onStatusMessage(`Post "${item.id}" backed up to Telegram.`);
      } else if (item.kind === 'short' && item.rawShort) {
        await onRebackupShort(item.rawShort);
        onStatusMessage(`Short "${item.id}" backed up to Telegram.`);
      }
    } catch (err: unknown) {
      onErrorMessage(err instanceof Error ? err.message : 'Re-backup to Telegram failed.');
    } finally {
      setRetryingKey(null);
    }
  };

  const renderTypeIcon = (mediaType: UnifiedBackupItem['mediaType']) => {
    if (mediaType === 'image') return <ImageIcon className="w-3.5 h-3.5 text-blue-500" />;
    if (mediaType === 'video') return <Video className="w-3.5 h-3.5 text-purple-500" />;
    if (mediaType === 'short') return <Film className="w-3.5 h-3.5 text-rose-500" />;
    return <FileText className="w-3.5 h-3.5 text-emerald-500" />;
  };

  return (
    <div className="space-y-5">
      {/* Header & live connection test */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-sky-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Telegram Storage &amp; Backup
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All images, videos, Shorts, and text posts are backed up via backend routes using
            TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (never exposed to browsers). User accounts and
            metadata remain in Firebase.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={testing}
          className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 shrink-0 transition-colors"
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
                ? `Connected! Test message #${testResult.messageId} delivered${testResult.chatTitle ? ` to "${testResult.chatTitle}"` : ''}.`
                : testResult.error || 'Connection failed. Check server environment variables.'}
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

      {/* Backup count metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-3.5">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Backed Up</p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {counts.totalSynced}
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

      {/* Recent backed-up items table */}
      <section className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-[#1c2c42] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Recent Items ({visibleItems.length})
          </h3>
          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'pending', 'synced'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-colors ${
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
                <th className="px-4 py-2.5 font-semibold">Author</th>
                <th className="px-4 py-2.5 font-semibold">Preview</th>
                <th className="px-4 py-2.5 font-semibold">Size</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1c2c42]">
              {visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No items found for this filter.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => {
                  const isSynced = item.status === 'synced';
                  const isRetrying = retryingKey === item.key;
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
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[260px] truncate">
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
                            {item.status === 'failed' ? 'Failed' : 'Pending'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {item.messageUrl && (
                            <a
                              href={item.messageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline"
                            >
                              <span>#{item.messageId}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={isRetrying}
                            onClick={() => handleRetry(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#1c2c42] bg-white dark:bg-[#142338] hover:bg-slate-100 dark:hover:bg-[#1d324f] text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-60"
                          >
                            {isRetrying ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <RefreshCw className="w-3 h-3" />
                            )}
                            <span>{isSynced ? 'Re-sync' : 'Re-backup'}</span>
                          </button>
                        </div>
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
