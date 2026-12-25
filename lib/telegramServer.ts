/**
 * Shared server-side helper for Telegram Bot API media storage & backup.
 * NEVER import this file from frontend/client code.
 * Reads credentials strictly from process.env.TELEGRAM_BOT_TOKEN and process.env.TELEGRAM_CHAT_ID.
 */

export const TELEGRAM_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB Telegram Bot API upload limit
export const TELEGRAM_CACHE_SECONDS = 3600; // 1 hour minimum cache header

export type TelegramMediaType = 'image' | 'video' | 'short' | 'document' | 'text';

export interface TelegramConfig {
  botToken: string;
  chatId: string;
}

export interface TelegramUploadResult {
  fileId: string;
  fileUniqueId: string;
  messageId: number;
  fileSize: number;
  mimeType: string;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  messageUrl: string;
  proxyUrl: string;
  caption: string;
}

export interface TelegramBackupResult {
  messageId: number;
  messageUrl: string;
  chatId: string;
  date: string;
}

const SAFE_FILE_ID_REGEX = /^[A-Za-z0-9_-]{8,256}$/;

interface CachedFilePath {
  filePath: string;
  expiresAt: number;
}

// In-memory cache of Telegram file_id -> temporary file_path (30 min TTL)
const filePathCache = new Map<string, CachedFilePath>();
const FILE_PATH_CACHE_TTL_MS = 30 * 60 * 1000;
const FILE_PATH_CACHE_MAX = 500;

export function getTelegramConfig(): TelegramConfig | null {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!botToken || !chatId) return null;
  return { botToken, chatId };
}

export function isValidTelegramFileId(fileId: string): boolean {
  return typeof fileId === 'string' && SAFE_FILE_ID_REGEX.test(fileId);
}

export function sanitizeField(input: unknown, maxLen: number): string {
  const str = String(input ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  return str.slice(0, maxLen);
}

export function buildTelegramCaption(params: {
  username: string;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  postId: string;
  date?: string;
}): string {
  const safeUser = sanitizeField(params.username || 'Member', 80);
  const safePostId = sanitizeField(params.postId || 'pending', 128);
  const dateStr = params.date || new Date().toISOString();
  return `User: ${safeUser} | Type: ${params.mediaType} | PostID: ${safePostId} | Date: ${dateStr}`.slice(
    0,
    1000,
  );
}

export function buildTelegramMessageUrl(chatId: string, messageId: number): string {
  if (!chatId || !messageId || messageId <= 0) return '';
  if (chatId.startsWith('-100')) {
    const numericId = chatId.slice(4);
    if (/^\d+$/.test(numericId)) {
      return `https://t.me/c/${numericId}/${messageId}`;
    }
  }
  if (chatId.startsWith('@')) {
    const handle = chatId.slice(1).replace(/[^a-zA-Z0-9_]/g, '');
    if (handle) return `https://t.me/${handle}/${messageId}`;
  }
  return '';
}

function getTelegramApiBase(botToken: string): string {
  return `https://api.telegram.org/bot${botToken}`;
}

function getTelegramFileBase(botToken: string): string {
  return `https://api.telegram.org/file/bot${botToken}`;
}

export function detectMimeType(filePath: string, fallback = 'application/octet-stream'): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.mkv')) return 'video/x-matroska';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  return fallback;
}

/**
 * Upload an image, video, short, or document buffer to the configured Telegram channel.
 */
export async function uploadBufferToTelegram(params: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  username: string;
  postId: string;
  durationSeconds?: number;
  thumbnailBuffer?: Buffer;
  thumbnailName?: string;
}): Promise<TelegramUploadResult> {
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) are not configured.');
  }

  if (params.buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (params.buffer.length > TELEGRAM_MAX_FILE_BYTES) {
    throw new Error('File exceeds maximum allowed size of 50 MB.');
  }

  const safeFilename = sanitizeField(params.filename || 'upload.bin', 120).replace(
    /[^a-zA-Z0-9._-]/g,
    '_',
  );
  const caption = buildTelegramCaption({
    username: params.username,
    mediaType: params.mediaType,
    postId: params.postId,
  });

  const formData = new FormData();
  formData.append('chat_id', config.chatId);
  formData.append('caption', caption);

  let endpoint = 'sendDocument';
  let fileField = 'document';

  if (params.mediaType === 'image' && params.mimeType.startsWith('image/')) {
    endpoint = 'sendPhoto';
    fileField = 'photo';
  } else if (
    (params.mediaType === 'video' || params.mediaType === 'short') &&
    params.mimeType.startsWith('video/')
  ) {
    endpoint = 'sendVideo';
    fileField = 'video';
    formData.append('supports_streaming', 'true');
    if (params.durationSeconds && Number.isFinite(params.durationSeconds) && params.durationSeconds > 0) {
      formData.append('duration', String(Math.round(params.durationSeconds)));
    }
    if (params.thumbnailBuffer && params.thumbnailBuffer.length > 0) {
      const thumbBlob = new Blob([new Uint8Array(params.thumbnailBuffer)], { type: 'image/jpeg' });
      formData.append('thumbnail', thumbBlob, params.thumbnailName || 'thumb.jpg');
    }
  }

  const blob = new Blob([new Uint8Array(params.buffer)], {
    type: params.mimeType || 'application/octet-stream',
  });
  formData.append(fileField, blob, safeFilename);

  const response = await fetch(`${getTelegramApiBase(config.botToken)}/${endpoint}`, {
    method: 'POST',
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: {
      message_id?: number;
      photo?: Array<{ file_id: string; file_unique_id: string; file_size?: number }>;
      video?: { file_id: string; file_unique_id: string; file_size?: number; mime_type?: string };
      document?: { file_id: string; file_unique_id: string; file_size?: number; mime_type?: string };
    };
  };

  if (!response.ok || !data.ok || !data.result) {
    throw new Error(data.description || `Telegram ${endpoint} failed (HTTP ${response.status}).`);
  }

  const msg = data.result;
  const messageId = Number(msg.message_id || 0);

  let fileId = '';
  let fileUniqueId = '';
  let fileSize = params.buffer.length;
  let mimeType = params.mimeType || 'application/octet-stream';

  if (endpoint === 'sendPhoto' && Array.isArray(msg.photo) && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    fileId = largest.file_id;
    fileUniqueId = largest.file_unique_id;
    fileSize = Number(largest.file_size || params.buffer.length);
    mimeType = 'image/jpeg';
  } else if (endpoint === 'sendVideo' && msg.video) {
    fileId = msg.video.file_id;
    fileUniqueId = msg.video.file_unique_id;
    fileSize = Number(msg.video.file_size || params.buffer.length);
    mimeType = msg.video.mime_type || params.mimeType || 'video/mp4';
  } else if (msg.document) {
    fileId = msg.document.file_id;
    fileUniqueId = msg.document.file_unique_id;
    fileSize = Number(msg.document.file_size || params.buffer.length);
    mimeType = msg.document.mime_type || params.mimeType || 'application/octet-stream';
  }

  if (!fileId) {
    throw new Error('Telegram accepted the upload but did not return a file_id.');
  }

  return {
    fileId,
    fileUniqueId,
    messageId,
    fileSize,
    mimeType,
    mediaType: params.mediaType,
    messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
    proxyUrl: `/api/telegram/file/${encodeURIComponent(fileId)}`,
    caption,
  };
}

/**
 * Backup a text post to the configured Telegram channel via sendMessage.
 */
export async function backupTextToTelegram(params: {
  text: string;
  username: string;
  postId: string;
  date?: string;
}): Promise<TelegramBackupResult> {
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) are not configured.');
  }

  const safeUser = sanitizeField(params.username || 'Member', 80);
  const safePostId = sanitizeField(params.postId || 'pending', 128);
  const dateStr = params.date || new Date().toISOString();
  const safeBody = String(params.text || '').trim().slice(0, 3500);

  if (!safeBody) {
    throw new Error('Post text cannot be empty for backup.');
  }

  const header = `User: ${safeUser} | Type: text | PostID: ${safePostId} | Date: ${dateStr}`;
  const messageText = `${header}\n\n${safeBody}`.slice(0, 4090);

  const response = await fetch(`${getTelegramApiBase(config.botToken)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: config.chatId,
      text: messageText,
      disable_web_page_preview: false,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };

  if (!response.ok || !data.ok || !data.result?.message_id) {
    throw new Error(data.description || `Telegram sendMessage failed (HTTP ${response.status}).`);
  }

  const messageId = Number(data.result.message_id);
  return {
    messageId,
    messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
    chatId: config.chatId,
    date: dateStr,
  };
}

/**
 * Send a test message to verify bot token + channel permissions from Admin Panel.
 */
export async function testTelegramConnection(): Promise<{
  connected: boolean;
  messageId: number;
  messageUrl: string;
  chatTitle?: string;
  error?: string;
}> {
  const config = getTelegramConfig();
  if (!config) {
    return {
      connected: false,
      messageId: 0,
      messageUrl: '',
      error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID environment variables on the server.',
    };
  }

  try {
    const text = `Bondhumela Telegram Storage Test | Status: OK | Date: ${new Date().toISOString()}`;
    const response = await fetch(`${getTelegramApiBase(config.botToken)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: config.chatId,
        text,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
      result?: { message_id?: number; chat?: { title?: string } };
    };

    if (!response.ok || !data.ok || !data.result?.message_id) {
      return {
        connected: false,
        messageId: 0,
        messageUrl: '',
        error: data.description || `Telegram API error (HTTP ${response.status}).`,
      };
    }

    const messageId = Number(data.result.message_id);
    return {
      connected: true,
      messageId,
      messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
      chatTitle: data.result.chat?.title || '',
    };
  } catch (err: unknown) {
    return {
      connected: false,
      messageId: 0,
      messageUrl: '',
      error: err instanceof Error ? err.message : 'Unable to reach Telegram API.',
    };
  }
}

/**
 * Resolve a Telegram file_id to a temporary file_path using getFile (cached 30 min).
 */
export async function resolveTelegramFilePath(fileId: string, forceRefresh = false): Promise<string> {
  if (!isValidTelegramFileId(fileId)) {
    throw new Error('Invalid Telegram file_id.');
  }
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials are not configured.');
  }

  if (!forceRefresh) {
    const cached = filePathCache.get(fileId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.filePath;
    }
  }

  const url = `${getTelegramApiBase(config.botToken)}/getFile?file_id=${encodeURIComponent(fileId)}`;
  const response = await fetch(url);
  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { file_path?: string };
  };

  if (!response.ok || !data.ok || !data.result?.file_path) {
    throw new Error(data.description || `Telegram getFile failed (HTTP ${response.status}).`);
  }

  const filePath = data.result.file_path.replace(/^\/+/, '');
  if (filePath.includes('..')) {
    throw new Error('Invalid file path returned by Telegram.');
  }

  if (filePathCache.size >= FILE_PATH_CACHE_MAX) {
    const oldestKey = filePathCache.keys().next().value;
    if (oldestKey) filePathCache.delete(oldestKey);
  }
  filePathCache.set(fileId, { filePath, expiresAt: Date.now() + FILE_PATH_CACHE_TTL_MS });
  return filePath;
}

/**
 * Fetch the remote Telegram file stream supporting HTTP Range requests for video/shorts playback.
 */
export async function fetchTelegramFileStream(
  fileId: string,
  rangeHeader?: string,
): Promise<{
  response: Response;
  contentType: string;
  filePath: string;
}> {
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials are not configured.');
  }

  let filePath = await resolveTelegramFilePath(fileId);
  const headers: Record<string, string> = {};
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader.trim())) {
    headers.Range = rangeHeader.trim();
  }

  let response = await fetch(`${getTelegramFileBase(config.botToken)}/${filePath}`, { headers });

  // Retry once with refreshed file_path if cached link expired
  if (response.status === 404) {
    filePath = await resolveTelegramFilePath(fileId, true);
    response = await fetch(`${getTelegramFileBase(config.botToken)}/${filePath}`, { headers });
  }

  const headerType = response.headers.get('content-type') || '';
  const contentType =
    headerType && headerType !== 'application/octet-stream'
      ? headerType
      : detectMimeType(filePath, 'application/octet-stream');

  return { response, contentType, filePath };
}

/* -------------------------------------------------------------------------- */
/* User Account Auto-Backup & Daily Full JSON Backup Helpers                  */
/* -------------------------------------------------------------------------- */

const SENSITIVE_KEY_PATTERN = /^(password|passwordhash|otp|otpcode|secret|token|idtoken|accesstoken|refreshtoken|credential|pin|cvv)$/i;

/**
 * Recursively strip any sensitive credential keys before sending data to Telegram.
 */
export function stripSensitiveKeys(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveKeys(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) continue;
      out[key] = stripSensitiveKeys(val, depth + 1);
    }
    return out;
  }
  return value;
}

export interface UserBackupPayload {
  eventType: 'signup' | 'profile_update';
  uid: string;
  name: string;
  username?: string;
  email?: string;
  phone?: string;
  bio?: string;
  photoUrl?: string;
  loginMethod?: string;
  deviceInfo?: string;
  timestamp?: string;
}

/**
 * Automatically send a formatted New User or Profile Updated notification to Telegram.
 * Sends profile photo via sendPhoto when available (falling back to sendMessage).
 * NEVER accepts or forwards passwords, OTPs, or tokens.
 */
export async function backupUserToTelegram(payload: UserBackupPayload): Promise<TelegramBackupResult> {
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) are not configured.');
  }

  const uid = sanitizeField(payload.uid, 128);
  if (!uid) {
    throw new Error('User ID (uid) is required.');
  }

  const name = sanitizeField(payload.name || 'Member', 80);
  const username = sanitizeField(payload.username || name.toLowerCase().replace(/\s+/g, ''), 80);
  const email = sanitizeField(payload.email || '', 160);
  const phone = sanitizeField(payload.phone || '', 40);
  const bio = sanitizeField(payload.bio || '', 300);
  const loginMethod = sanitizeField(payload.loginMethod || 'unknown', 40);
  const deviceInfo = sanitizeField(payload.deviceInfo || 'unknown', 200);
  const dateStr = payload.timestamp || new Date().toISOString();

  const header = payload.eventType === 'profile_update' ? '🔄 Profile Updated' : '🆕 New User';
  const lines: string[] = [
    header,
    `Name: ${name}`,
    `Username: ${username || 'N/A'}`,
  ];
  if (email) lines.push(`Email: ${email}`);
  if (phone) lines.push(`Phone: ${phone}`);
  lines.push(`User ID (uid): ${uid}`);
  if (bio) lines.push(`Bio: ${bio}`);
  lines.push(`Date & time: ${dateStr}`);
  if (payload.eventType === 'signup') {
    lines.push(`Login method: ${loginMethod}`);
  }
  lines.push(`Device/browser: ${deviceInfo}`);

  const formattedText = lines.join('\n').slice(0, 1020);
  const fullMessageText = lines.join('\n').slice(0, 4090);

  // Try sendPhoto if a valid remote URL or data:image is supplied
  const rawPhoto = String(payload.photoUrl || '').trim();
  let photoBuffer: Buffer | null = null;
  let remotePhotoUrl = '';

  if (rawPhoto.startsWith('data:image/')) {
    const match = rawPhoto.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      try {
        photoBuffer = Buffer.from(match[2], 'base64');
      } catch {
        photoBuffer = null;
      }
    }
  } else if (/^\/api\/telegram\/file\/([A-Za-z0-9_-]{8,256})$/.test(rawPhoto)) {
    const existingFileId = rawPhoto.split('/').pop() || '';
    if (isValidTelegramFileId(existingFileId)) {
      try {
        const sendRes = await fetch(`${getTelegramApiBase(config.botToken)}/sendPhoto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: config.chatId,
            photo: existingFileId,
            caption: formattedText,
          }),
        });
        const sendData = (await sendRes.json().catch(() => ({}))) as {
          ok?: boolean;
          result?: { message_id?: number };
        };
        if (sendRes.ok && sendData.ok && sendData.result?.message_id) {
          const messageId = Number(sendData.result.message_id);
          return {
            messageId,
            messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
            chatId: config.chatId,
            date: dateStr,
          };
        }
      } catch {
        // Fall through to sendMessage fallback
      }
    }
  } else if (/^https?:\/\//i.test(rawPhoto) && rawPhoto.length <= 600) {
    remotePhotoUrl = rawPhoto;
  }

  if (photoBuffer && photoBuffer.length > 0 && photoBuffer.length <= TELEGRAM_MAX_FILE_BYTES) {
    try {
      const formData = new FormData();
      formData.append('chat_id', config.chatId);
      formData.append('caption', formattedText);
      formData.append(
        'photo',
        new Blob([new Uint8Array(photoBuffer)], { type: 'image/jpeg' }),
        `profile_${uid}.jpg`,
      );
      const sendRes = await fetch(`${getTelegramApiBase(config.botToken)}/sendPhoto`, {
        method: 'POST',
        body: formData,
      });
      const sendData = (await sendRes.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: { message_id?: number };
      };
      if (sendRes.ok && sendData.ok && sendData.result?.message_id) {
        const messageId = Number(sendData.result.message_id);
        return {
          messageId,
          messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
          chatId: config.chatId,
          date: dateStr,
        };
      }
    } catch {
      // Fall through to sendMessage fallback
    }
  } else if (remotePhotoUrl) {
    try {
      const sendRes = await fetch(`${getTelegramApiBase(config.botToken)}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: config.chatId,
          photo: remotePhotoUrl,
          caption: formattedText,
        }),
      });
      const sendData = (await sendRes.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: { message_id?: number };
      };
      if (sendRes.ok && sendData.ok && sendData.result?.message_id) {
        const messageId = Number(sendData.result.message_id);
        return {
          messageId,
          messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
          chatId: config.chatId,
          date: dateStr,
        };
      }
    } catch {
      // Fall through to sendMessage fallback
    }
  }

  // Fallback / text-only user backup message
  const response = await fetch(`${getTelegramApiBase(config.botToken)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: config.chatId,
      text: fullMessageText,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };

  if (!response.ok || !data.ok || !data.result?.message_id) {
    throw new Error(data.description || `Telegram user backup failed (HTTP ${response.status}).`);
  }

  const messageId = Number(data.result.message_id);
  return {
    messageId,
    messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
    chatId: config.chatId,
    date: dateStr,
  };
}

/**
 * Constant-time check for CRON_SECRET header verification.
 */
export async function verifyCronSecret(provided: string | undefined): Promise<boolean> {
  const expected = (process.env.CRON_SECRET || '').trim();
  if (!expected || !provided) return false;
  const clean = provided.replace(/^Bearer\s+/i, '').trim();
  if (!clean) return false;
  const { timingSafeEqual } = await import('crypto');
  const a = Buffer.from(clean);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Verify a Firebase Auth ID token for the project admin via Firebase Auth REST lookup
 * (requires no IAM / service account credentials).
 */
export async function verifyFirebaseAdminIdToken(authHeader: string | undefined): Promise<boolean> {
  if (!authHeader) return false;
  const idToken = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!idToken || idToken.length < 40) return false;

  try {
    const { readFileSync } = await import('fs');
    const pathMod = await import('path');
    const cfgPath = pathMod.resolve(process.cwd(), 'firebase-applet-config.json');
    const cfg = JSON.parse(readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    const apiKey = (process.env.FIREBASE_WEB_API_KEY || cfg.apiKey || '').trim();
    if (!apiKey) return false;

    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.email) return false;
    const adminEmail = (process.env.ADMIN_EMAIL || 'rahimspvlogs@gmail.com').trim().toLowerCase();
    return user.email.toLowerCase() === adminEmail && Boolean(user.emailVerified);
  } catch {
    return false;
  }
}

/**
 * Send a full daily JSON backup file (backup-YYYY-MM-DD.json) via sendDocument.
 */
export async function sendDailyBackupDocument(params: {
  snapshot: Record<string, unknown>;
  dateKey?: string;
  trigger?: string;
}): Promise<TelegramBackupResult & { filename: string; fileSize: number }> {
  const config = getTelegramConfig();
  if (!config) {
    throw new Error('Telegram server credentials (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) are not configured.');
  }

  const now = new Date();
  const dateKey =
    params.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
      ? params.dateKey
      : now.toISOString().slice(0, 10);
  const filename = `backup-${dateKey}.json`;

  const sanitized = stripSensitiveKeys({
    exportedAt: now.toISOString(),
    date: dateKey,
    trigger: params.trigger || 'automatic',
    ...params.snapshot,
  }) as Record<string, unknown>;

  const jsonBuffer = Buffer.from(JSON.stringify(sanitized, null, 2), 'utf8');
  if (jsonBuffer.length > TELEGRAM_MAX_FILE_BYTES) {
    throw new Error('Daily backup JSON exceeds Telegram 50 MB document limit.');
  }

  const arrCount = (key: string) =>
    Array.isArray(sanitized[key]) ? (sanitized[key] as unknown[]).length : 0;

  const caption = [
    `📦 Daily Full Backup (${dateKey})`,
    `Users: ${arrCount('users')} | Posts: ${arrCount('posts')} | Shorts: ${arrCount('shorts')}`,
    `Comments: ${arrCount('comments')} | Likes: ${arrCount('likes')} | Followers: ${arrCount('followers')}`,
    `Size: ${(jsonBuffer.length / 1024).toFixed(1)} KB | Trigger: ${sanitizeField(params.trigger || 'auto', 40)}`,
  ]
    .join('\n')
    .slice(0, 1000);

  const formData = new FormData();
  formData.append('chat_id', config.chatId);
  formData.append('caption', caption);
  formData.append(
    'document',
    new Blob([new Uint8Array(jsonBuffer)], { type: 'application/json' }),
    filename,
  );

  const response = await fetch(`${getTelegramApiBase(config.botToken)}/sendDocument`, {
    method: 'POST',
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };

  if (!response.ok || !data.ok || !data.result?.message_id) {
    throw new Error(data.description || `Telegram sendDocument failed (HTTP ${response.status}).`);
  }

  const messageId = Number(data.result.message_id);
  return {
    messageId,
    messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
    chatId: config.chatId,
    date: now.toISOString(),
    filename,
    fileSize: jsonBuffer.length,
  };
}
