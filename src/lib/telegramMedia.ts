/**
 * Client-side Telegram media upload, image compression, video metadata extraction,
 * text backup, connection test, and background retry queue helpers.
 * All requests go strictly through backend /api/telegram/* routes — no bot token ever touches the browser.
 */

import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

export const TELEGRAM_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB max
export const TELEGRAM_DIRECT_UPLOAD_LIMIT_BYTES = 4 * 1024 * 1024; // 4 MB (safely under Vercel 4.5 MB limit)

export type TelegramMediaType = 'image' | 'video' | 'short' | 'document' | 'text';
export type TelegramBackupStatus = 'synced' | 'backup_pending' | 'failed' | 'none';

export interface TelegramUploadResponse {
  ok: boolean;
  fileId: string;
  fileUniqueId: string;
  messageId: number;
  fileSize: number;
  mimeType: string;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  messageUrl: string;
  proxyUrl: string;
  caption: string;
  error?: string;
}

export interface TelegramBackupResponse {
  ok: boolean;
  messageId: number;
  messageUrl: string;
  chatId?: string;
  date?: string;
  error?: string;
}

export interface TelegramTestResponse {
  connected: boolean;
  messageId: number;
  messageUrl: string;
  chatTitle?: string;
  botUsername?: string;
  botId?: number;
  telegramStatus?: number;
  telegramErrorCode?: number;
  step?: 'env' | 'getMe' | 'sendMessage';
  error?: string;
}

export function getTelegramFileUrl(fileId: string): string {
  if (!fileId) return '';
  return `/api/telegram/file/${encodeURIComponent(fileId)}`;
}

const TELEGRAM_FILE_ID_PATTERN = /^[A-Za-z0-9_-]{8,256}$/;
const TELEGRAM_PROXY_PATH_PATTERN = /^\/api\/telegram\/file\/([A-Za-z0-9_-]{8,256})(?:\?.*)?$/;
const LEGACY_TELEGRAM_FILE_URL_PATTERN = /^https?:\/\/api\.telegram\.org\/file\//i;

export function isValidClientTelegramFileId(fileId?: string): boolean {
  if (!fileId) return false;
  return TELEGRAM_FILE_ID_PATTERN.test(fileId.trim());
}

export function isLegacyTelegramFileUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  return LEGACY_TELEGRAM_FILE_URL_PATTERN.test(rawUrl.trim());
}

const warnedLegacyIds = new Set<string>();

/**
 * Always prefer the backend proxy URL (/api/telegram/file/{file_id}) when a valid file_id exists.
 * Never serve expired raw https://api.telegram.org/file/bot... URLs directly to browsers;
 * warn once per item and return an empty URL with isLegacyExpired=true so UI renders a graceful fallback.
 */
export function resolveTelegramMediaUrl(
  rawUrl?: string,
  fileId?: string,
  context?: { id?: string; kind?: string },
): { url: string; isLegacyExpired: boolean; isTelegramProxy: boolean } {
  const cleanFileId = (fileId || '').trim();
  if (cleanFileId && isValidClientTelegramFileId(cleanFileId)) {
    return {
      url: getTelegramFileUrl(cleanFileId),
      isLegacyExpired: false,
      isTelegramProxy: true,
    };
  }

  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { url: '', isLegacyExpired: false, isTelegramProxy: false };
  }

  const proxyMatch = trimmed.match(TELEGRAM_PROXY_PATH_PATTERN);
  if (proxyMatch) {
    return {
      url: getTelegramFileUrl(proxyMatch[1]),
      isLegacyExpired: false,
      isTelegramProxy: true,
    };
  }

  if (isLegacyTelegramFileUrl(trimmed)) {
    const warnKey = `${context?.kind || 'media'}:${context?.id || trimmed.slice(0, 64)}`;
    if (!warnedLegacyIds.has(warnKey)) {
      warnedLegacyIds.add(warnKey);
      console.warn(
        '[TelegramMedia] Legacy expired Telegram URL stored without file_id; re-upload recommended.',
        { id: context?.id || 'unknown', kind: context?.kind || 'media' },
      );
    }
    return { url: '', isLegacyExpired: true, isTelegramProxy: false };
  }

  return { url: trimmed, isLegacyExpired: false, isTelegramProxy: false };
}

export function appendMediaRetryParam(url: string, retryNonce: number): string {
  if (!url || retryNonce <= 0) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}retry=${retryNonce}`;
}

export function validateTelegramFileSize(file: File): string | null {
  if (file.size === 0) return 'Selected file is empty.';
  if (file.size > TELEGRAM_MAX_FILE_BYTES) {
    return `File exceeds the maximum allowed size of 50 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB selected).`;
  }
  return null;
}

export function formatBytes(bytes?: number): string {
  const b = Number(bytes || 0);
  if (!Number.isFinite(b) || b <= 0) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compress an image file on the client before uploading to Telegram.
 */
export async function compressImageToFile(
  file: File,
  maxWidth = 1280,
  quality = 0.82,
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(file);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob || blob.size >= file.size) {
                resolve(file);
                return;
              }
              const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
              resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
            },
            'image/jpeg',
            quality,
          );
        } catch {
          resolve(file);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Convert a data URL (e.g. compressed fallback image) back into a File for re-backup.
 */
export async function dataUrlToFile(dataUrl: string, filename = 'media.jpg'): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/jpeg' });
}

/**
 * Extract video duration (seconds) and an optional JPEG thumbnail frame from a local video File.
 */
export async function extractVideoMetadata(file: File): Promise<{
  duration?: number;
  thumbnailFile?: File;
}> {
  if (!file.type.startsWith('video/')) return {};

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let done = false;
    const finish = (result: { duration?: number; thumbnailFile?: File }) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish({}), 5000);

    video.onloadedmetadata = () => {
      const duration =
        Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : undefined;
      try {
        video.currentTime = Math.min(0.5, (video.duration || 1) / 3);
      } catch {
        window.clearTimeout(timer);
        finish({ duration });
      }
      video.onseeked = () => {
        try {
          const maxW = 480;
          const scale = Math.min(1, maxW / Math.max(video.videoWidth || 480, 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((video.videoWidth || 320) * scale));
          canvas.height = Math.max(1, Math.round((video.videoHeight || 568) * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            window.clearTimeout(timer);
            finish({ duration });
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              window.clearTimeout(timer);
              const thumbnailFile = blob
                ? new File([blob], 'thumb.jpg', { type: 'image/jpeg' })
                : undefined;
              finish({ duration, thumbnailFile });
            },
            'image/jpeg',
            0.7,
          );
        } catch {
          window.clearTimeout(timer);
          finish({ duration });
        }
      };
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish({});
    };

    video.src = objectUrl;
  });
}

/**
 * Upload a large file (> 4 MB) to Firebase Storage first, then pass its download URL
 * to /api/telegram/upload as a tiny JSON body so the browser never hits Vercel's ~4.5 MB limit.
 */
async function uploadViaFirebaseStorageRelay(params: {
  file: File;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  username: string;
  postId: string;
  duration?: number;
  onProgress?: (pct: number) => void;
}): Promise<TelegramUploadResponse> {
  const uid = auth.currentUser?.uid || 'anon';
  const safeName = (params.file.name || 'media.bin').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const path = `telegram_relay/${uid}/${Date.now()}_${safeName}`;
  const ref = storageRef(storage, path);

  const downloadUrl = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(ref, params.file, {
      contentType: params.file.type || 'application/octet-stream',
    });
    task.on(
      'state_changed',
      (snap) => {
        if (snap.totalBytes > 0 && params.onProgress) {
          const pct = Math.min(85, Math.round((snap.bytesTransferred / snap.totalBytes) * 85));
          params.onProgress(pct);
        }
      },
      (err) => {
        reject(
          new Error(
            `Firebase Storage staging upload failed: ${err?.message || 'Check Firebase Storage rules/configuration.'}`,
          ),
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err: unknown) {
          reject(
            new Error(
              err instanceof Error ? err.message : 'Unable to obtain Firebase Storage download URL.',
            ),
          );
        }
      },
    );
  });

  params.onProgress?.(90);

  const res = await fetch('/api/telegram/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileUrl: downloadUrl,
      filename: safeName,
      mimeType: params.file.type || 'application/octet-stream',
      mediaType: params.mediaType,
      username: params.username || 'Member',
      postId: params.postId || 'pending',
      fileSize: params.file.size,
      duration: params.duration && params.duration > 0 ? Math.round(params.duration) : undefined,
    }),
  });

  const json = (await res.json().catch(() => ({}))) as Partial<TelegramUploadResponse> & {
    description?: string;
    telegramErrorCode?: number;
  };
  if (!res.ok || !json.ok || !json.fileId) {
    const detail = json.description || json.error || `Telegram upload failed (HTTP ${res.status}).`;
    throw new Error(detail);
  }
  params.onProgress?.(100);
  return json as TelegramUploadResponse;
}

/**
 * Upload media to /api/telegram/upload with real progress tracking (0-100%).
 * Files > 4 MB automatically stage in Firebase Storage first and forward by URL
 * so Vercel's ~4.5 MB request body limit is never exceeded.
 */
export async function uploadMediaToTelegram(params: {
  file: File;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  username: string;
  postId: string;
  duration?: number;
  thumbnailFile?: File;
  onProgress?: (pct: number) => void;
}): Promise<TelegramUploadResponse> {
  const sizeError = validateTelegramFileSize(params.file);
  if (sizeError) {
    throw new Error(sizeError);
  }

  // Always use Firebase Storage URL relay for large files (> 4 MB) to avoid Vercel 4.5 MB limit
  if (params.file.size > TELEGRAM_DIRECT_UPLOAD_LIMIT_BYTES) {
    return uploadViaFirebaseStorageRelay(params);
  }

  const formData = new FormData();
  formData.append('file', params.file, params.file.name);
  formData.append('mediaType', params.mediaType);
  formData.append('username', params.username || 'Member');
  formData.append('postId', params.postId || 'pending');
  if (params.duration && params.duration > 0) {
    formData.append('duration', String(Math.round(params.duration)));
  }
  if (params.thumbnailFile) {
    formData.append('thumbnail', params.thumbnailFile, params.thumbnailFile.name);
  }

  try {
    return await new Promise<TelegramUploadResponse>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/telegram/upload', true);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && params.onProgress) {
          const pct = Math.min(99, Math.round((e.loaded / Math.max(e.total, 1)) * 100));
          params.onProgress(pct);
        }
      };

      xhr.onload = () => {
        let json: Partial<TelegramUploadResponse> & { description?: string } = {};
        try {
          json = JSON.parse(xhr.responseText || '{}');
        } catch {
          // leave empty
        }
        if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.fileId) {
          params.onProgress?.(100);
          resolve(json as TelegramUploadResponse);
        } else {
          const err = new Error(
            json.description || json.error || `Telegram upload failed (HTTP ${xhr.status}).`,
          ) as Error & { httpStatus?: number };
          err.httpStatus = xhr.status;
          reject(err);
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading media to Telegram.'));
      xhr.onabort = () => reject(new Error('Upload was cancelled.'));
      xhr.send(formData);
    });
  } catch (err: unknown) {
    const httpStatus = (err as { httpStatus?: number })?.httpStatus;
    if (httpStatus === 413) {
      return uploadViaFirebaseStorageRelay(params);
    }
    throw err;
  }
}

/**
 * Backup a text post message to /api/telegram/backup.
 */
export async function backupTextPostToTelegram(params: {
  text: string;
  username: string;
  postId: string;
  date?: string;
}): Promise<TelegramBackupResponse> {
  const res = await fetch('/api/telegram/backup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as TelegramBackupResponse & {
    description?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.description || data.error || `Telegram backup failed (HTTP ${res.status}).`);
  }
  return data;
}

/**
 * Verify Telegram Bot Token (getMe) & Channel Chat ID (sendMessage) from Admin Panel.
 */
export async function testTelegramConnection(): Promise<TelegramTestResponse> {
  const res = await fetch('/api/telegram/test', { method: 'POST' });
  const data = (await res.json().catch(() => ({}))) as TelegramTestResponse;
  return {
    connected: Boolean(data.connected && res.ok),
    messageId: Number(data.messageId || 0),
    messageUrl: String(data.messageUrl || ''),
    chatTitle: data.chatTitle,
    botUsername: data.botUsername,
    botId: data.botId,
    telegramStatus: data.telegramStatus,
    telegramErrorCode: data.telegramErrorCode,
    step: data.step,
    error: data.error,
  };
}

/* -------------------------------------------------------------------------- */
/* User account auto-backup & daily full JSON backup helpers                  */
/* -------------------------------------------------------------------------- */

export interface TelegramUserBackupPayload {
  eventType: 'signup' | 'profile_update';
  uid: string;
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  bio?: string;
  photoUrl?: string;
  loginMethod?: 'email' | 'google' | string;
  deviceInfo?: string;
  timestamp?: string;
}

export interface TelegramDailyBackupResult {
  ok: boolean;
  messageId: number;
  messageUrl: string;
  filename: string;
  fileSize: number;
  date: string;
  dateKey: string;
  error?: string;
}

export interface LastDailyBackupInfo {
  dateKey: string;
  timestamp: number;
  messageId: number;
  messageUrl: string;
  filename: string;
  fileSize: number;
  counts?: {
    users: number;
    posts: number;
    shorts: number;
    comments: number;
    likes: number;
    followers: number;
  };
}

const LAST_DAILY_BACKUP_KEY = 'bm_tg_last_daily_backup_v1';

/**
 * Returns a safe, concise description of the browser/device (no PII or tokens).
 */
export function getClientDeviceInfo(): string {
  if (typeof navigator === 'undefined') return 'Unknown device';
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.platform || '';
  const ua = navigator.userAgent || '';
  const summary = [platform, ua].filter(Boolean).join(' | ');
  return summary.slice(0, 180) || 'Browser';
}

/**
 * Automatically send a New User or Profile Updated notification to /api/telegram/backup-user.
 * Explicitly omits any sensitive credential fields before transmission.
 */
export async function backupUserToTelegram(
  payload: TelegramUserBackupPayload,
): Promise<TelegramBackupResponse> {
  const safePayload: TelegramUserBackupPayload = {
    eventType: payload.eventType === 'profile_update' ? 'profile_update' : 'signup',
    uid: String(payload.uid || '').slice(0, 128),
    name: String(payload.name || 'Member').slice(0, 80),
    username: payload.username ? String(payload.username).slice(0, 80) : undefined,
    email: payload.email ? String(payload.email).slice(0, 160) : undefined,
    phone: payload.phone ? String(payload.phone).slice(0, 40) : undefined,
    bio: payload.bio ? String(payload.bio).slice(0, 300) : undefined,
    photoUrl:
      payload.photoUrl && payload.photoUrl.length <= 220000
        ? String(payload.photoUrl)
        : undefined,
    loginMethod: payload.loginMethod ? String(payload.loginMethod).slice(0, 40) : undefined,
    deviceInfo: (payload.deviceInfo || getClientDeviceInfo()).slice(0, 180),
    timestamp: payload.timestamp || new Date().toISOString(),
  };

  const res = await fetch('/api/telegram/backup-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(safePayload),
  });
  const data = (await res.json().catch(() => ({}))) as TelegramBackupResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Telegram user backup failed (HTTP ${res.status}).`);
  }
  return data;
}

/**
 * Upload a full daily Firestore JSON snapshot to /api/telegram/daily-backup using admin ID token.
 */
export async function sendDailyBackupSnapshot(params: {
  snapshot: Record<string, unknown>;
  idToken: string;
  dateKey?: string;
}): Promise<TelegramDailyBackupResult> {
  const dateKey =
    params.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
      ? params.dateKey
      : new Date().toISOString().slice(0, 10);

  const res = await fetch('/api/telegram/daily-backup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      snapshot: params.snapshot,
      dateKey,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<TelegramDailyBackupResult>;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Daily backup failed (HTTP ${res.status}).`);
  }
  return {
    ok: true,
    messageId: Number(data.messageId || 0),
    messageUrl: String(data.messageUrl || ''),
    filename: String(data.filename || `backup-${dateKey}.json`),
    fileSize: Number(data.fileSize || 0),
    date: String(data.date || new Date().toISOString()),
    dateKey,
  };
}

export function loadLastDailyBackup(): LastDailyBackupInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_DAILY_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastDailyBackupInfo>;
    if (!parsed || typeof parsed.dateKey !== 'string') return null;
    return {
      dateKey: parsed.dateKey,
      timestamp: Number(parsed.timestamp || 0),
      messageId: Number(parsed.messageId || 0),
      messageUrl: String(parsed.messageUrl || ''),
      filename: String(parsed.filename || `backup-${parsed.dateKey}.json`),
      fileSize: Number(parsed.fileSize || 0),
      counts: parsed.counts,
    };
  } catch {
    return null;
  }
}

export function saveLastDailyBackup(info: LastDailyBackupInfo): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_DAILY_BACKUP_KEY, JSON.stringify(info));
  } catch {
    // Ignore storage quota errors
  }
}

/* -------------------------------------------------------------------------- */
/* Background retry queue with exponential backoff for Telegram backups       */
/* -------------------------------------------------------------------------- */

export type TelegramRetryKind = 'post_text' | 'post_image' | 'user_signup' | 'user_update';

export interface TelegramRetryItem {
  id: string;
  kind: TelegramRetryKind;
  postId?: string;
  uid?: string;
  username: string;
  text?: string;
  imageDataUrl?: string;
  userPayload?: TelegramUserBackupPayload;
  lastError?: string;
  attempts: number;
  nextRetryAtMs: number;
  createdAtMs: number;
}

const RETRY_QUEUE_KEY = 'bm_telegram_retry_queue_v1';
const MAX_RETRY_ITEMS = 40;
const BASE_BACKOFF_MS = 5 * 1000; // 5 seconds initial backoff
const MAX_BACKOFF_MS = 30 * 60 * 1000; // 30 minutes max backoff

export function computeBackoffMs(attempts: number): number {
  const safeAttempts = Math.max(0, Math.min(attempts, 12));
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, safeAttempts));
}

export function loadTelegramRetryQueue(): TelegramRetryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RETRY_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry: Partial<TelegramRetryItem>) => ({
      id: String(entry.id || entry.postId || entry.uid || ''),
      kind: (entry.kind || 'post_text') as TelegramRetryKind,
      postId: entry.postId,
      uid: entry.uid,
      username: String(entry.username || 'Member'),
      text: entry.text,
      imageDataUrl: entry.imageDataUrl,
      userPayload: entry.userPayload,
      lastError: entry.lastError ? String(entry.lastError).slice(0, 300) : undefined,
      attempts: Number(entry.attempts || 0),
      nextRetryAtMs: Number(entry.nextRetryAtMs || 0),
      createdAtMs: Number(entry.createdAtMs || Date.now()),
    })).filter((entry) => Boolean(entry.id));
  } catch {
    return [];
  }
}

export function loadDueTelegramRetries(nowMs = Date.now()): TelegramRetryItem[] {
  return loadTelegramRetryQueue().filter((entry) => (entry.nextRetryAtMs || 0) <= nowMs);
}

function saveTelegramRetryQueue(items: TelegramRetryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RETRY_QUEUE_KEY, JSON.stringify(items.slice(-MAX_RETRY_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueTelegramRetry(
  item: Omit<TelegramRetryItem, 'attempts' | 'createdAtMs' | 'nextRetryAtMs'>,
): void {
  const queue = loadTelegramRetryQueue().filter((entry) => entry.id !== item.id);
  const attempts = 1;
  queue.push({
    ...item,
    lastError: item.lastError ? String(item.lastError).slice(0, 300) : undefined,
    attempts,
    nextRetryAtMs: Date.now() + computeBackoffMs(attempts),
    createdAtMs: Date.now(),
  });
  saveTelegramRetryQueue(queue);
}

export function updateTelegramRetryFailure(id: string, errorMessage: string): void {
  const queue = loadTelegramRetryQueue();
  const next = queue.map((entry) => {
    if (entry.id !== id) return entry;
    const attempts = (entry.attempts || 0) + 1;
    return {
      ...entry,
      attempts,
      lastError: String(errorMessage || 'Unknown backup error').slice(0, 300),
      nextRetryAtMs: Date.now() + computeBackoffMs(attempts),
    };
  });
  saveTelegramRetryQueue(next);
}

export function removeTelegramRetry(idOrPostId: string): void {
  const queue = loadTelegramRetryQueue().filter(
    (entry) => entry.id !== idOrPostId && entry.postId !== idOrPostId,
  );
  saveTelegramRetryQueue(queue);
}
