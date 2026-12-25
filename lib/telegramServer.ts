/**
 * Shared server-side helper for Telegram Bot API media storage & backup.
 * NEVER import this file from frontend/client code.
 * Reads credentials strictly from process.env.TELEGRAM_BOT_TOKEN and process.env.TELEGRAM_CHAT_ID.
 */

export const TELEGRAM_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB Telegram Bot API upload limit
export const TELEGRAM_CACHE_SECONDS = 3600; // 1 hour minimum cache header
export const MISSING_TELEGRAM_ENV_ERROR =
  'Missing TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID in environment variables';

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

export interface TelegramTestResult {
  connected: boolean;
  messageId: number;
  messageUrl: string;
  chatTitle?: string;
  botUsername?: string;
  botId?: number;
  error?: string;
  telegramStatus?: number;
  telegramErrorCode?: number;
  step?: 'env' | 'getMe' | 'sendMessage';
}

export interface TelegramApiResponse<T = unknown> {
  ok?: boolean;
  error_code?: number;
  description?: string;
  parameters?: Record<string, unknown>;
  result?: T;
}

export class TelegramApiError extends Error {
  httpStatus: number;
  telegramStatus?: number;
  telegramErrorCode?: number;
  telegramBody?: string;
  endpoint?: string;

  constructor(
    message: string,
    opts: {
      httpStatus?: number;
      telegramStatus?: number;
      telegramErrorCode?: number;
      telegramBody?: string;
      endpoint?: string;
    } = {},
  ) {
    super(message);
    this.name = 'TelegramApiError';
    this.httpStatus = opts.httpStatus ?? 500;
    this.telegramStatus = opts.telegramStatus;
    this.telegramErrorCode = opts.telegramErrorCode;
    this.telegramBody = opts.telegramBody;
    this.endpoint = opts.endpoint;
  }
}

const SAFE_FILE_ID_REGEX = /^[A-Za-z0-9_-]{8,256}$/;

interface CachedFilePath {
  filePath: string;
  expiresAt: number;
}

// In-memory cache of Telegram file_id -> temporary file_path (50 min TTL, below Telegram ~1 hr expiry)
const filePathCache = new Map<string, CachedFilePath>();
const FILE_PATH_CACHE_TTL_MS = 50 * 60 * 1000;
const FILE_PATH_CACHE_MAX = 500;

function cleanEnvValue(raw?: string): string {
  if (!raw) return '';
  let val = raw.replace(/\r/g, '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

/**
 * Read and sanitize TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID from server env vars.
 * Trims whitespace/newlines while preserving chat ID format verbatim (e.g. -100...).
 */
export function getTelegramConfig(): TelegramConfig | null {
  const botToken = cleanEnvValue(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = cleanEnvValue(process.env.TELEGRAM_CHAT_ID);
  if (!botToken || !chatId) return null;
  return { botToken, chatId };
}

/**
 * Throw a clear 503 error when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is missing.
 */
export function requireTelegramConfig(): TelegramConfig {
  const botToken = cleanEnvValue(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = cleanEnvValue(process.env.TELEGRAM_CHAT_ID);
  if (!botToken || !chatId) {
    const missing: string[] = [];
    if (!botToken) missing.push('TELEGRAM_BOT_TOKEN');
    if (!chatId) missing.push('TELEGRAM_CHAT_ID');
    console.error('[Telegram] Missing environment variables:', missing.join(', '));
    throw new TelegramApiError(MISSING_TELEGRAM_ENV_ERROR, { httpStatus: 503 });
  }
  return { botToken, chatId };
}

/**
 * Mask any occurrence of the bot token before logging to stdout/stderr.
 */
function redactToken(text: string, botToken: string): string {
  if (!botToken || !text) return text;
  return text.split(botToken).join('[REDACTED_TOKEN]');
}

/**
 * Call the Telegram Bot API with full error logging (HTTP status + full response body).
 * Preserves the exact Telegram "description" field for frontend diagnostics.
 */
async function callTelegramApi<T = Record<string, unknown>>(
  config: TelegramConfig,
  endpoint: string,
  init: RequestInit,
  contextLabel?: string,
): Promise<{ status: number; data: TelegramApiResponse<T>; rawText: string }> {
  const url = `${getTelegramApiBase(config.botToken)}/${endpoint}`;
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = redactToken(rawMsg, config.botToken);
    console.error(`[Telegram:${endpoint}] Network error (${contextLabel || 'request'}):`, safeMsg);
    throw new TelegramApiError(`Telegram network error on ${endpoint}: ${safeMsg}`, {
      httpStatus: 502,
      endpoint,
    });
  }

  const rawText = await response.text();
  const safeRawText = redactToken(rawText, config.botToken);

  let data: TelegramApiResponse<T> = {};
  try {
    data = JSON.parse(rawText) as TelegramApiResponse<T>;
  } catch {
    // Non-JSON response body from Telegram or proxy
  }

  if (!response.ok || !data.ok) {
    const errorCode = typeof data.error_code === 'number' ? data.error_code : response.status;
    const description =
      (typeof data.description === 'string' && data.description.trim()) ||
      safeRawText.slice(0, 400) ||
      `Telegram ${endpoint} failed (HTTP ${response.status}).`;

    console.error(
      `[Telegram:${endpoint}] FAILED`,
      JSON.stringify({
        context: contextLabel || endpoint,
        httpStatus: response.status,
        errorCode,
        description,
        chatIdPrefix: config.chatId.slice(0, 6),
        body: safeRawText.slice(0, 1200),
      }),
    );

    const mappedStatus =
      response.status === 400 ||
      response.status === 401 ||
      response.status === 403 ||
      response.status === 404 ||
      response.status === 413 ||
      response.status === 429
        ? response.status
        : 502;

    throw new TelegramApiError(description, {
      httpStatus: mappedStatus,
      telegramStatus: response.status,
      telegramErrorCode: errorCode,
      telegramBody: safeRawText.slice(0, 1200),
      endpoint,
    });
  }

  return { status: response.status, data, rawText: safeRawText };
}

/**
 * Format any caught error into a safe HTTP status + JSON body containing the real Telegram error.
 */
export function formatTelegramErrorResponse(
  err: unknown,
  fallbackMessage = 'Telegram request failed.',
): { status: number; body: Record<string, unknown> } {
  if (err instanceof TelegramApiError) {
    return {
      status: err.httpStatus,
      body: {
        ok: false,
        error: err.message,
        description: err.message,
        telegramStatus: err.telegramStatus,
        telegramErrorCode: err.telegramErrorCode,
        endpoint: err.endpoint,
      },
    };
  }
  const msg = err instanceof Error ? err.message : fallbackMessage;
  const status =
    msg.includes('Missing TELEGRAM_BOT_TOKEN') || msg.includes('not configured')
      ? 503
      : msg.includes('exceeds')
        ? 413
        : 500;
  return {
    status,
    body: {
      ok: false,
      error: msg,
      description: msg,
    },
  };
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
 * SSRF protection: only allow forwarding HTTPS URLs hosted on Firebase Storage.
 */
export function isAllowedRelayUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'firebasestorage.googleapis.com' ||
      host.endsWith('.firebasestorage.app') ||
      host === 'storage.googleapis.com'
    );
  } catch {
    return false;
  }
}

interface TelegramMediaMessageResult {
  message_id?: number;
  photo?: Array<{ file_id: string; file_unique_id: string; file_size?: number }>;
  video?: { file_id: string; file_unique_id: string; file_size?: number; mime_type?: string };
  document?: { file_id: string; file_unique_id: string; file_size?: number; mime_type?: string };
}

function extractMediaUploadResult(params: {
  msg: TelegramMediaMessageResult;
  endpoint: 'sendPhoto' | 'sendVideo' | 'sendDocument';
  mediaType: Exclude<TelegramMediaType, 'text'>;
  fallbackSize: number;
  fallbackMime: string;
  chatId: string;
  caption: string;
}): TelegramUploadResult {
  const { msg, endpoint } = params;
  const messageId = Number(msg.message_id || 0);

  let fileId = '';
  let fileUniqueId = '';
  let fileSize = params.fallbackSize;
  let mimeType = params.fallbackMime || 'application/octet-stream';

  if (endpoint === 'sendPhoto' && Array.isArray(msg.photo) && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    fileId = largest.file_id;
    fileUniqueId = largest.file_unique_id;
    fileSize = Number(largest.file_size || params.fallbackSize);
    mimeType = 'image/jpeg';
  } else if (endpoint === 'sendVideo' && msg.video) {
    fileId = msg.video.file_id;
    fileUniqueId = msg.video.file_unique_id;
    fileSize = Number(msg.video.file_size || params.fallbackSize);
    mimeType = msg.video.mime_type || params.fallbackMime || 'video/mp4';
  } else if (msg.document) {
    fileId = msg.document.file_id;
    fileUniqueId = msg.document.file_unique_id;
    fileSize = Number(msg.document.file_size || params.fallbackSize);
    mimeType = msg.document.mime_type || params.fallbackMime || 'application/octet-stream';
  }

  if (!fileId) {
    throw new TelegramApiError('Telegram accepted the upload but did not return a file_id.', {
      httpStatus: 502,
      endpoint,
    });
  }

  return {
    fileId,
    fileUniqueId,
    messageId,
    fileSize,
    mimeType,
    mediaType: params.mediaType,
    messageUrl: buildTelegramMessageUrl(params.chatId, messageId),
    proxyUrl: `/api/telegram/file/${encodeURIComponent(fileId)}`,
    caption: params.caption,
  };
}

function resolveTelegramMediaEndpoint(
  mediaType: Exclude<TelegramMediaType, 'text'>,
  mimeType: string,
): { endpoint: 'sendPhoto' | 'sendVideo' | 'sendDocument'; fileField: 'photo' | 'video' | 'document' } {
  const mime = (mimeType || '').toLowerCase();
  if (mediaType === 'image' && mime.startsWith('image/')) {
    return { endpoint: 'sendPhoto', fileField: 'photo' };
  }
  if ((mediaType === 'video' || mediaType === 'short') && mime.startsWith('video/')) {
    return { endpoint: 'sendVideo', fileField: 'video' };
  }
  return { endpoint: 'sendDocument', fileField: 'document' };
}

/**
 * Upload an image, video, short, or document buffer to the configured Telegram channel.
 * Uses native Node FormData + Blob with filename & MIME type (never sets Content-Type manually).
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
  const config = requireTelegramConfig();

  if (!params.buffer || params.buffer.length === 0) {
    throw new TelegramApiError('Uploaded file is empty.', { httpStatus: 400 });
  }
  if (params.buffer.length > TELEGRAM_MAX_FILE_BYTES) {
    throw new TelegramApiError('File exceeds maximum allowed size of 50 MB.', { httpStatus: 413 });
  }

  const safeFilename =
    sanitizeField(params.filename || 'upload.bin', 120).replace(/[^a-zA-Z0-9._-]/g, '_') ||
    'upload.bin';
  const resolvedMime = params.mimeType || detectMimeType(safeFilename, 'application/octet-stream');
  const caption = buildTelegramCaption({
    username: params.username,
    mediaType: params.mediaType,
    postId: params.postId,
  });

  const { endpoint, fileField } = resolveTelegramMediaEndpoint(params.mediaType, resolvedMime);

  const formData = new FormData();
  formData.append('chat_id', config.chatId);
  formData.append('caption', caption);

  if (endpoint === 'sendVideo') {
    formData.append('supports_streaming', 'true');
    if (
      params.durationSeconds &&
      Number.isFinite(params.durationSeconds) &&
      params.durationSeconds > 0
    ) {
      formData.append('duration', String(Math.round(params.durationSeconds)));
    }
    if (params.thumbnailBuffer && params.thumbnailBuffer.length > 0) {
      const thumbBlob = new Blob([new Uint8Array(params.thumbnailBuffer)], { type: 'image/jpeg' });
      formData.append('thumbnail', thumbBlob, params.thumbnailName || 'thumb.jpg');
    }
  }

  const fileBlob = new Blob([new Uint8Array(params.buffer)], { type: resolvedMime });
  formData.append(fileField, fileBlob, safeFilename);

  // IMPORTANT: Do NOT set Content-Type header manually — fetch sets multipart boundary automatically.
  const { data } = await callTelegramApi<TelegramMediaMessageResult>(
    config,
    endpoint,
    {
      method: 'POST',
      body: formData,
    },
    `buffer:${params.mediaType}:${safeFilename}:${params.buffer.length}B`,
  );

  if (!data.result) {
    throw new TelegramApiError(`Telegram ${endpoint} succeeded without a result payload.`, {
      httpStatus: 502,
      endpoint,
    });
  }

  return extractMediaUploadResult({
    msg: data.result,
    endpoint,
    mediaType: params.mediaType,
    fallbackSize: params.buffer.length,
    fallbackMime: resolvedMime,
    chatId: config.chatId,
    caption,
  });
}

/**
 * Forward a large file already uploaded to Firebase Storage to Telegram via its download URL.
 * Bypasses Vercel's ~4.5 MB request body limit. Falls back to server-side download + FormData
 * if Telegram rejects fetching the remote URL directly.
 */
export async function uploadUrlToTelegram(params: {
  fileUrl: string;
  filename: string;
  mimeType: string;
  mediaType: Exclude<TelegramMediaType, 'text'>;
  username: string;
  postId: string;
  fileSize?: number;
  durationSeconds?: number;
}): Promise<TelegramUploadResult> {
  const config = requireTelegramConfig();

  const fileUrl = String(params.fileUrl || '').trim();
  if (!isAllowedRelayUrl(fileUrl)) {
    throw new TelegramApiError(
      'Invalid relay URL. Only HTTPS Firebase Storage URLs are permitted.',
      { httpStatus: 400 },
    );
  }

  const safeFilename =
    sanitizeField(params.filename || 'upload.bin', 120).replace(/[^a-zA-Z0-9._-]/g, '_') ||
    'upload.bin';
  const resolvedMime = params.mimeType || detectMimeType(safeFilename, 'application/octet-stream');
  const caption = buildTelegramCaption({
    username: params.username,
    mediaType: params.mediaType,
    postId: params.postId,
  });
  const { endpoint, fileField } = resolveTelegramMediaEndpoint(params.mediaType, resolvedMime);

  // Attempt 1: Pass Firebase Storage download URL straight to Telegram (zero server RAM overhead)
  const payload: Record<string, unknown> = {
    chat_id: config.chatId,
    caption,
    [fileField]: fileUrl,
  };
  if (endpoint === 'sendVideo') {
    payload.supports_streaming = true;
    if (
      params.durationSeconds &&
      Number.isFinite(params.durationSeconds) &&
      params.durationSeconds > 0
    ) {
      payload.duration = Math.round(params.durationSeconds);
    }
  }

  try {
    const { data } = await callTelegramApi<TelegramMediaMessageResult>(
      config,
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      `url:${params.mediaType}:${safeFilename}`,
    );

    if (data.result) {
      return extractMediaUploadResult({
        msg: data.result,
        endpoint,
        mediaType: params.mediaType,
        fallbackSize: Number(params.fileSize || 0),
        fallbackMime: resolvedMime,
        chatId: config.chatId,
        caption,
      });
    }
  } catch (urlErr: unknown) {
    // Only fall back to server-side download if Telegram couldn't fetch the URL directly
    const msg = urlErr instanceof Error ? urlErr.message : '';
    const isUrlFetchError =
      /failed to get HTTP URL|wrong file identifier|WEBPAGE_|IMAGE_PROCESS_FAILED|bad request/i.test(
        msg,
      );
    if (!isUrlFetchError) {
      throw urlErr;
    }
    console.warn(`[Telegram:${endpoint}] Direct URL send failed ("${msg}"), downloading server-side to forward...`);
  }

  // Attempt 2: Download from Firebase Storage server-side (strictly capped at 50 MB) and upload via FormData
  const fileRes = await fetch(fileUrl);
  if (!fileRes.ok) {
    throw new TelegramApiError(
      `Failed to download file from Firebase Storage (HTTP ${fileRes.status}).`,
      { httpStatus: 502, endpoint },
    );
  }
  const contentLen = Number(fileRes.headers.get('content-length') || 0);
  if (contentLen > TELEGRAM_MAX_FILE_BYTES) {
    throw new TelegramApiError('File exceeds maximum allowed size of 50 MB.', {
      httpStatus: 413,
      endpoint,
    });
  }

  const arrayBuf = await fileRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.length > TELEGRAM_MAX_FILE_BYTES) {
    throw new TelegramApiError('File exceeds maximum allowed size of 50 MB.', {
      httpStatus: 413,
      endpoint,
    });
  }

  return uploadBufferToTelegram({
    buffer,
    filename: safeFilename,
    mimeType: fileRes.headers.get('content-type') || resolvedMime,
    mediaType: params.mediaType,
    username: params.username,
    postId: params.postId,
    durationSeconds: params.durationSeconds,
  });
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
  const config = requireTelegramConfig();

  const safeUser = sanitizeField(params.username || 'Member', 80);
  const safePostId = sanitizeField(params.postId || 'pending', 128);
  const dateStr = params.date || new Date().toISOString();
  const safeBody = String(params.text || '').trim().slice(0, 3500);

  if (!safeBody) {
    throw new TelegramApiError('Post text cannot be empty for backup.', { httpStatus: 400 });
  }

  const header = `User: ${safeUser} | Type: text | PostID: ${safePostId} | Date: ${dateStr}`;
  const messageText = `${header}\n\n${safeBody}`.slice(0, 4090);

  const { data } = await callTelegramApi<{ message_id?: number }>(
    config,
    'sendMessage',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: config.chatId,
        text: messageText,
        disable_web_page_preview: false,
      }),
    },
    `text:${safePostId}`,
  );

  if (!data.result?.message_id) {
    throw new TelegramApiError('Telegram sendMessage did not return a message_id.', {
      httpStatus: 502,
      endpoint: 'sendMessage',
    });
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
 * Verify bot token via getMe AND channel write permission via sendMessage ("✅ Telegram backup connected").
 */
export async function testTelegramConnection(): Promise<TelegramTestResult> {
  let config: TelegramConfig;
  try {
    config = requireTelegramConfig();
  } catch (err: unknown) {
    return {
      connected: false,
      messageId: 0,
      messageUrl: '',
      step: 'env',
      error: err instanceof Error ? err.message : MISSING_TELEGRAM_ENV_ERROR,
    };
  }

  let botUsername = '';
  let botId = 0;

  // Step 1: Verify bot token via getMe
  try {
    const { data } = await callTelegramApi<{ id?: number; username?: string }>(
      config,
      'getMe',
      { method: 'GET' },
      'health-check:getMe',
    );
    botUsername = data.result?.username || '';
    botId = Number(data.result?.id || 0);
  } catch (err: unknown) {
    const tgErr = err instanceof TelegramApiError ? err : null;
    return {
      connected: false,
      messageId: 0,
      messageUrl: '',
      step: 'getMe',
      telegramStatus: tgErr?.telegramStatus,
      telegramErrorCode: tgErr?.telegramErrorCode,
      error: err instanceof Error ? err.message : 'Telegram getMe failed.',
    };
  }

  // Step 2: Send confirmation message to configured channel
  try {
    const { data } = await callTelegramApi<{
      message_id?: number;
      chat?: { title?: string; username?: string };
    }>(
      config,
      'sendMessage',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: config.chatId,
          text: `✅ Telegram backup connected\nBot: @${botUsername || 'bot'}\nTime: ${new Date().toISOString()}`,
        }),
      },
      'health-check:sendMessage',
    );

    const messageId = Number(data.result?.message_id || 0);
    return {
      connected: true,
      messageId,
      messageUrl: buildTelegramMessageUrl(config.chatId, messageId),
      chatTitle: data.result?.chat?.title || data.result?.chat?.username || '',
      botUsername,
      botId,
    };
  } catch (err: unknown) {
    const tgErr = err instanceof TelegramApiError ? err : null;
    return {
      connected: false,
      messageId: 0,
      messageUrl: '',
      botUsername,
      botId,
      step: 'sendMessage',
      telegramStatus: tgErr?.telegramStatus,
      telegramErrorCode: tgErr?.telegramErrorCode,
      error: err instanceof Error ? err.message : 'Telegram sendMessage failed.',
    };
  }
}

/**
 * Resolve a Telegram file_id to a temporary file_path using getFile (cached 30 min).
 */
export async function resolveTelegramFilePath(fileId: string, forceRefresh = false): Promise<string> {
  if (!isValidTelegramFileId(fileId)) {
    throw new TelegramApiError('Invalid Telegram file_id.', { httpStatus: 400 });
  }
  const config = requireTelegramConfig();

  if (!forceRefresh) {
    const cached = filePathCache.get(fileId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.filePath;
    }
  }

  const { data } = await callTelegramApi<{ file_path?: string }>(
    config,
    `getFile?file_id=${encodeURIComponent(fileId)}`,
    { method: 'GET' },
    `getFile:${fileId.slice(0, 12)}`,
  );

  if (!data.result?.file_path) {
    throw new TelegramApiError('Telegram getFile did not return a file_path.', {
      httpStatus: 502,
      endpoint: 'getFile',
    });
  }

  const filePath = data.result.file_path.replace(/^\/+/, '');
  if (filePath.includes('..')) {
    throw new TelegramApiError('Invalid file path returned by Telegram.', { httpStatus: 502 });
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
  const config = requireTelegramConfig();

  let filePath = await resolveTelegramFilePath(fileId);
  const headers: Record<string, string> = {};
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader.trim())) {
    headers.Range = rangeHeader.trim();
  }

  let response = await fetch(`${getTelegramFileBase(config.botToken)}/${filePath}`, { headers });

  // Retry once with refreshed file_path if cached link expired (400/403/404)
  if (response.status === 404 || response.status === 403 || response.status === 400) {
    filePath = await resolveTelegramFilePath(fileId, true);
    response = await fetch(`${getTelegramFileBase(config.botToken)}/${filePath}`, { headers });
  }

  const headerType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const isGeneric = !headerType || headerType === 'application/octet-stream' || headerType === 'binary/octet-stream';
  let contentType = isGeneric ? detectMimeType(filePath, 'application/octet-stream') : headerType;

  // Fallback by Telegram file path prefix when extension is absent
  if (contentType === 'application/octet-stream') {
    const lowerPath = filePath.toLowerCase();
    if (lowerPath.startsWith('videos/') || lowerPath.includes('video')) contentType = 'video/mp4';
    else if (lowerPath.startsWith('photos/') || lowerPath.includes('photo')) contentType = 'image/jpeg';
  }

  return { response, contentType, filePath };
}

/* -------------------------------------------------------------------------- */
/* User Account Auto-Backup & Daily Full JSON Backup Helpers                  */
/* -------------------------------------------------------------------------- */

const SENSITIVE_KEY_PATTERN =
  /^(password|passwordhash|otp|otpcode|secret|token|idtoken|accesstoken|refreshtoken|credential|pin|cvv)$/i;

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
  const config = requireTelegramConfig();

  const uid = sanitizeField(payload.uid, 128);
  if (!uid) {
    throw new TelegramApiError('User ID (uid) is required.', { httpStatus: 400 });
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

  // Try sendPhoto if a valid remote URL, Telegram file_id, or data:image is supplied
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
        const { data } = await callTelegramApi<{ message_id?: number }>(
          config,
          'sendPhoto',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: config.chatId,
              photo: existingFileId,
              caption: formattedText,
            }),
          },
          `user-photo-id:${uid}`,
        );
        if (data.result?.message_id) {
          const messageId = Number(data.result.message_id);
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
      const { data } = await callTelegramApi<{ message_id?: number }>(
        config,
        'sendPhoto',
        { method: 'POST', body: formData },
        `user-photo-buf:${uid}`,
      );
      if (data.result?.message_id) {
        const messageId = Number(data.result.message_id);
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
      const { data } = await callTelegramApi<{ message_id?: number }>(
        config,
        'sendPhoto',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: config.chatId,
            photo: remotePhotoUrl,
            caption: formattedText,
          }),
        },
        `user-photo-url:${uid}`,
      );
      if (data.result?.message_id) {
        const messageId = Number(data.result.message_id);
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
  const { data } = await callTelegramApi<{ message_id?: number }>(
    config,
    'sendMessage',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: config.chatId,
        text: fullMessageText,
      }),
    },
    `user-msg:${uid}`,
  );

  if (!data.result?.message_id) {
    throw new TelegramApiError('Telegram sendMessage did not return a message_id.', {
      httpStatus: 502,
      endpoint: 'sendMessage',
    });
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
  const expected = cleanEnvValue(process.env.CRON_SECRET);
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
  const config = requireTelegramConfig();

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
    throw new TelegramApiError('Daily backup JSON exceeds Telegram 50 MB document limit.', {
      httpStatus: 413,
      endpoint: 'sendDocument',
    });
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

  const { data } = await callTelegramApi<{ message_id?: number }>(
    config,
    'sendDocument',
    { method: 'POST', body: formData },
    `daily-backup:${filename}:${jsonBuffer.length}B`,
  );

  if (!data.result?.message_id) {
    throw new TelegramApiError('Telegram sendDocument did not return a message_id.', {
      httpStatus: 502,
      endpoint: 'sendDocument',
    });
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
