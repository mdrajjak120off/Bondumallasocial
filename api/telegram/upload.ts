import multer from 'multer';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  formatTelegramErrorResponse,
  getTelegramConfig,
  MISSING_TELEGRAM_ENV_ERROR,
  TELEGRAM_MAX_FILE_BYTES,
  type TelegramMediaType,
  uploadBufferToTelegram,
  uploadUrlToTelegram,
} from '../../lib/telegramServer';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const config = {
  api: {
    bodyParser: false,
  },
};

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: Record<string, unknown>;
  files?: Record<string, Express.Multer.File[]>;
};

type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TELEGRAM_MAX_FILE_BYTES,
    files: 2,
  },
});

function runMulter(req: ApiRequest, res: ApiResponse): Promise<void> {
  return new Promise((resolve, reject) => {
    upload.fields([
      { name: 'file', maxCount: 1 },
      { name: 'thumbnail', maxCount: 1 },
    ])(
      req as unknown as import('express').Request,
      res as unknown as import('express').Response,
      (err: unknown) => {
        if (err) reject(err);
        else resolve();
      },
    );
  });
}

function readJsonBody(req: IncomingMessage, maxBytes = 65536): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('JSON request body too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function resolveMediaType(
  rawType: unknown,
  mimeType: string,
): Exclude<TelegramMediaType, 'text'> {
  const lower = String(rawType || '').toLowerCase();
  if (lower === 'image' || lower === 'video' || lower === 'short' || lower === 'document') {
    return lower;
  }
  const mime = (mimeType || '').toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  return 'document';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  // Verify env vars up front
  if (!getTelegramConfig()) {
    console.error('[api/telegram/upload]', MISSING_TELEGRAM_ENV_ERROR);
    res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
    return;
  }

  const contentType = String(req.headers['content-type'] || '').toLowerCase();

  // Mode 1: Large-file relay via Firebase Storage download URL (tiny JSON body, bypasses 4.5 MB limit)
  if (contentType.includes('application/json')) {
    try {
      const body =
        req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0
          ? req.body
          : await readJsonBody(req);

      const fileUrl = String(body.fileUrl || '').trim();
      if (!fileUrl) {
        res.status(400).json({ ok: false, error: 'fileUrl is required for URL relay upload.' });
        return;
      }

      const filename = String(body.filename || 'upload.bin');
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const mediaType = resolveMediaType(body.mediaType, mimeType);
      const durationNum = Number(body.duration || 0);
      const fileSizeNum = Number(body.fileSize || 0);

      const result = await uploadUrlToTelegram({
        fileUrl,
        filename,
        mimeType,
        mediaType,
        username: String(body.username || 'Member'),
        postId: String(body.postId || 'pending'),
        fileSize: Number.isFinite(fileSizeNum) && fileSizeNum > 0 ? fileSizeNum : undefined,
        durationSeconds: Number.isFinite(durationNum) && durationNum > 0 ? durationNum : undefined,
      });

      res.status(200).json({ ok: true, ...result });
      return;
    } catch (err: unknown) {
      const { status, body } = formatTelegramErrorResponse(err, 'Telegram URL upload failed.');
      console.error('[api/telegram/upload:url] Error:', JSON.stringify({ status, body }));
      res.status(status).json(body);
      return;
    }
  }

  // Mode 2: Direct multipart FormData upload (used for smaller files <= 4 MB)
  try {
    await runMulter(req, res);
  } catch (err: unknown) {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ ok: false, error: 'File exceeds the maximum allowed size of 50 MB.' });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Invalid upload payload.';
    console.error('[api/telegram/upload:multer] Error:', msg);
    res.status(400).json({ ok: false, error: msg });
    return;
  }

  try {
    const mainFile = req.files?.file?.[0];
    const thumbFile = req.files?.thumbnail?.[0];
    if (!mainFile) {
      res.status(400).json({ ok: false, error: 'No media file provided.' });
      return;
    }

    const mediaType = resolveMediaType(req.body?.mediaType, mainFile.mimetype || '');
    const durationNum = Number(req.body?.duration || 0);

    const result = await uploadBufferToTelegram({
      buffer: mainFile.buffer,
      filename: mainFile.originalname || 'upload.bin',
      mimeType: mainFile.mimetype || 'application/octet-stream',
      mediaType,
      username: String(req.body?.username || 'Member'),
      postId: String(req.body?.postId || 'pending'),
      durationSeconds: Number.isFinite(durationNum) && durationNum > 0 ? durationNum : undefined,
      thumbnailBuffer: thumbFile?.buffer,
      thumbnailName: thumbFile?.originalname || 'thumb.jpg',
    });

    res.status(200).json({ ok: true, ...result });
  } catch (err: unknown) {
    const { status, body } = formatTelegramErrorResponse(err, 'Telegram upload failed.');
    console.error('[api/telegram/upload:buffer] Error:', JSON.stringify({ status, body }));
    res.status(status).json(body);
  }
}
