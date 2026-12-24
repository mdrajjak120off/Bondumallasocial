import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  HardDrive,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { uploadMediaToSupabase } from '../../lib/supabaseStorage';
import {
  AdCampaign,
  AdNetworkEvent,
  AdsControlConfig,
  Community,
  Post,
  SiteFeature,
  UserProfile,
} from '../../types/social';

interface SupabaseStatusResponse {
  configured: boolean;
  hasUrl: boolean;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  hasJwksUrl: boolean;
  urlHost: string | null;
  storageBucket: string;
  activePrimaryBackend: string;
  syncEnabled: boolean;
}

interface SupabaseAdminTabProps {
  users: UserProfile[];
  posts: Post[];
  pages: Community[];
  groups: Community[];
  ads: AdCampaign[];
  siteFeatures: SiteFeature[];
  adsControlConfig?: AdsControlConfig;
  adNetworkEvents?: AdNetworkEvent[];
  onStatusMessage: (msg: string) => void;
  onErrorMessage: (msg: string) => void;
}

const INSPECTABLE_TABLES = [
  'users',
  'posts',
  'pages',
  'groups',
  'ads',
  'site_features',
  'ads_control_config',
  'ad_network_events',
] as const;

export function SupabaseAdminTab({
  users,
  posts,
  pages,
  groups,
  ads,
  siteFeatures,
  adsControlConfig,
  adNetworkEvents = [],
  onStatusMessage,
  onErrorMessage,
}: SupabaseAdminTabProps) {
  const [status, setStatus] = useState<SupabaseStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [tableCounts, setTableCounts] = useState<Record<string, number | null>>({});
  const [tableErrors, setTableErrors] = useState<Record<string, string>>({});
  const [selectedTable, setSelectedTable] = useState<string>('ads_control_config');
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [busyAction, setBusyAction] = useState<string>('');
  const [lastUploadUrl, setLastUploadUrl] = useState<string>('');

  const getToken = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('Please sign in first.');
    return user.getIdToken();
  }, []);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/supabase/status');
      const data = (await res.json()) as SupabaseStatusResponse;
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const loadTableCounts = useCallback(async () => {
    try {
      setBusyAction('counts');
      const token = await getToken();
      const res = await fetch('/api/supabase/tables/summary', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        counts?: Record<string, number | null>;
        errors?: Record<string, string>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not load table counts.');
      setTableCounts(data.counts || {});
      setTableErrors(data.errors || {});
      onStatusMessage('Supabase table counts refreshed.');
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Failed to load table counts.');
    } finally {
      setBusyAction('');
    }
  }, [getToken, onErrorMessage, onStatusMessage]);

  const loadTablePreview = useCallback(
    async (table: string) => {
      setSelectedTable(table);
      try {
        setBusyAction(`preview-${table}`);
        const token = await getToken();
        const res = await fetch(`/api/supabase/table/${encodeURIComponent(table)}?limit=15`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          rows?: Record<string, unknown>[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error || `Could not read ${table}.`);
        setPreviewRows(Array.isArray(data.rows) ? data.rows : []);
      } catch (err) {
        setPreviewRows([]);
        onErrorMessage(err instanceof Error ? err.message : 'Preview failed.');
      } finally {
        setBusyAction('');
      }
    },
    [getToken, onErrorMessage],
  );

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSyncAdsControl = async () => {
    try {
      setBusyAction('sync-ads');
      const token = await getToken();
      const res = await fetch('/api/supabase/sync/ads-control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          adsControlConfig,
          adNetworkEvents,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        synced?: Record<string, number>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Ads Control sync failed.');
      onStatusMessage(
        `Synced Ads Control (${data.synced?.ads_control_config ?? 0}) & events (${data.synced?.ad_network_events ?? 0}).`,
      );
      await loadTableCounts();
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Ads Control sync failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSyncFullSnapshot = async () => {
    try {
      setBusyAction('sync-full');
      const token = await getToken();
      const res = await fetch('/api/supabase/sync/snapshot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          users,
          posts,
          pages,
          groups,
          ads,
          siteFeatures,
          adsControlConfig,
          adNetworkEvents,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        synced?: Record<string, number>;
        errors?: Record<string, string>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Snapshot sync failed.');
      const total = Object.values(data.synced || {}).reduce((acc, n) => acc + Number(n || 0), 0);
      const errCount = Object.keys(data.errors || {}).length;
      if (errCount > 0) {
        onErrorMessage(`Synced ${total} rows with ${errCount} table error(s). Run supabase/schema.sql first.`);
      } else {
        onStatusMessage(`Full snapshot synced (${total} rows across Supabase tables).`);
      }
      await loadTableCounts();
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Snapshot sync failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleTestUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setBusyAction('upload');
      const token = await getToken();
      const uploaded = await uploadMediaToSupabase(file, 'general', token);
      setLastUploadUrl(uploaded.url);
      onStatusMessage(`Uploaded ${uploaded.path} to ${uploaded.bucket}.`);
    } catch (err) {
      onErrorMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyAction('');
    }
  };

  const StatusChip = ({ ok, label }: { ok: boolean; label: string }) => (
    <div
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
        ok
          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
      }`}
    >
      {ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
      <span>{label}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Supabase Integration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PostgreSQL sync, Storage uploads, and migration readiness (Firebase remains active live).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadStatus}
            disabled={loadingStatus}
            className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            {loadingStatus ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Refresh Status
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <StatusChip ok={Boolean(status?.hasUrl)} label={status?.urlHost || 'SUPABASE_URL missing'} />
          <StatusChip ok={Boolean(status?.hasPublishableKey)} label="Publishable Key" />
          <StatusChip ok={Boolean(status?.hasSecretKey)} label="Server Secret Key" />
          <StatusChip ok={Boolean(status?.hasJwksUrl)} label="JWKS Auth Endpoint" />
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Setup Checklist (Secrets stay server-side only)
            </p>
            <p>
              1. Rotate any secret key previously pasted in chat, then set{' '}
              <code className="font-mono">SUPABASE_URL</code>,{' '}
              <code className="font-mono">SUPABASE_PUBLISHABLE_KEY</code>,{' '}
              <code className="font-mono">SUPABASE_SECRET_KEY</code>, and{' '}
              <code className="font-mono">SUPABASE_JWKS_URL</code> in AI Studio Secrets.
            </p>
            <p>
              2. Run <code className="font-mono">supabase/schema.sql</code> in Supabase SQL Editor
              to create all tables, RLS policies, and the{' '}
              <code className="font-mono">{status?.storageBucket || 'bondhumela-media'}</code>{' '}
              storage bucket.
            </p>
          </div>
        </div>
      </div>

      {/* Actions: Sync & Storage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            Sync Live Data to Supabase
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Copies live records into your Supabase PostgreSQL tables via parameterized server-side
            upserts without interrupting Firebase.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!status?.configured || Boolean(busyAction)}
              onClick={handleSyncAdsControl}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2"
            >
              {busyAction === 'sync-ads' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Sync Ads Control
            </button>
            <button
              type="button"
              disabled={!status?.configured || Boolean(busyAction)}
              onClick={handleSyncFullSnapshot}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2"
            >
              {busyAction === 'sync-full' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Sync Full Snapshot
            </button>
            <button
              type="button"
              disabled={!status?.configured || Boolean(busyAction)}
              onClick={loadTableCounts}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 flex items-center gap-2"
            >
              {busyAction === 'counts' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Load Counts
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-600" />
            Supabase Storage Upload Test
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bucket:{' '}
            <code className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {status?.storageBucket || 'bondhumela-media'}
            </code>{' '}
            (max 25 MB images, video, or audio).
          </p>
          <label
            className={`inline-flex min-h-[40px] px-4 rounded-xl text-xs font-bold items-center gap-2 cursor-pointer ${
              status?.configured
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {busyAction === 'upload' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>Upload Test Media</span>
            <input
              type="file"
              accept="image/*,video/mp4,video/webm,audio/mpeg,audio/webm"
              disabled={!status?.configured || Boolean(busyAction)}
              onChange={handleTestUpload}
              className="hidden"
            />
          </label>
          {lastUploadUrl && (
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 break-all">
              Last uploaded:{' '}
              <a
                href={lastUploadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold"
              >
                {lastUploadUrl}
              </a>
            </p>
          )}
        </div>
      </div>

      {/* Synced Table Counts & Row Inspector */}
      <div className="bg-white dark:bg-[#0e1a2b] rounded-2xl border border-slate-200 dark:border-[#1c2c42] p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Supabase Tables & Row Inspector
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {INSPECTABLE_TABLES.map((tbl) => {
            const count = tableCounts[tbl];
            const err = tableErrors[tbl];
            const active = selectedTable === tbl;
            return (
              <button
                key={tbl}
                type="button"
                disabled={!status?.configured}
                onClick={() => void loadTablePreview(tbl)}
                className={`text-left rounded-xl border p-3 transition-colors disabled:opacity-50 ${
                  active
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <p className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 truncate">
                  {tbl}
                </p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {typeof count === 'number' ? count : err ? '!' : '—'}
                </p>
                {err && <p className="text-[10px] text-rose-500 truncate mt-0.5">{err}</p>}
              </button>
            );
          })}
        </div>

        {previewRows.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <pre className="p-3 text-[11px] font-mono text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 max-h-64 overflow-auto">
              {JSON.stringify(previewRows, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
