/**
 * Client-side Telegram media upload, image compression, video metadata extraction,
 * text backup, connection test, and background retry queue helpers.
 * All requests go strictly through backend /api/telegram/* routes — no bot token ever touches the browser.
 */

export const TELEGRAM_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB max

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
  error?: string;
}

export function getTelegramFileUrl(fileId: string): string {
  if (!fileId) return '';
  return `/api/telegram/file/${encodeURIComponent(fileId)}`;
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
 * Upload media to /api/telegram/upload with real progress tracking (0-100%).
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

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/telegram/upload', true);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && params.onProgress) {
        const pct = Math.min(99, Math.round((e.loaded / Math.max(e.total, 1)) * 100));
        params.onProgress(pct);
      }
    };

    xhr.onload = () => {
      let json: Partial<TelegramUploadResponse> = {};
      try {
        json = JSON.parse(xhr.responseText || '{}');
      } catch {
        // leave empty
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.fileId) {
        params.onProgress?.(100);
        resolve(json as TelegramUploadResponse);
      } else {
        reject(
          new Error(
            json.error || `Telegram upload failed (HTTP ${xhr.status}).`,
          ),
        );
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading media to Telegram.'));
    xhr.onabort = () => reject(new Error('Upload was cancelled.'));
    xhr.send(formData);
  });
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
  const data = (await res.json().catch(() => ({}))) as TelegramBackupResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Telegram backup failed (HTTP ${res.status}).`);
  }
  return data;
}

/**
 * Verify Telegram Bot Token & Channel Chat ID from Admin Panel.
 */
export async function testTelegramConnection(): Promise<TelegramTestResponse> {
  const res = await fetch('/api/telegram/test', { method: 'POST' });
  const data = (await res.json().catch(() => ({}))) as TelegramTestResponse;
  return {
    connected: Boolean(data.connected && res.ok),
    messageId: Number(data.messageId || 0),
    messageUrl: String(data.messageUrl || ''),
    chatTitle: data.chatTitle,
    error: data.error,
  };
}

/* -------------------------------------------------------------------------- */
/* Background retry queue for failed/pending Telegram backups                 */
/* -------------------------------------------------------------------------- */

export interface TelegramRetryItem {
  id: string;
  kind: 'post_text' | 'post_image';
  postId: string;
  username: string;
  text?: string;
  imageDataUrl?: string;
  attempts: number;
  createdAtMs: number;
}

const RETRY_QUEUE_KEY = 'bm_telegram_retry_queue_v1';
const MAX_RETRY_ITEMS = 25;

export function loadTelegramRetryQueue(): TelegramRetryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RETRY_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTelegramRetryQueue(items: TelegramRetryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RETRY_QUEUE_KEY, JSON.stringify(items.slice(-MAX_RETRY_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueTelegramRetry(item: Omit<TelegramRetryItem, 'attempts' | 'createdAtMs'>): void {
  const queue = loadTelegramRetryQueue().filter((entry) => entry.postId !== item.postId);
  queue.push({
    ...item,
    attempts: 0,
    createdAtMs: Date.now(),
  });
  saveTelegramRetryQueue(queue);
}

export function removeTelegramRetry(postId: string): void {
  const queue = loadTelegramRetryQueue().filter((entry) => entry.postId !== postId);
  saveTelegramRetryQueue(queue);
}
