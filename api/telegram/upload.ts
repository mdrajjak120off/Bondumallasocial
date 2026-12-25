import multer from 'multer';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  TELEGRAM_MAX_FILE_BYTES,
  TelegramMediaType,
  uploadBufferToTelegram,
} from '../../lib/telegramServer';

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
    ])(req as unknown as import('express').Request, res as unknown as import('express').Response, (err: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  try {
    await runMulter(req, res);
  } catch (err: unknown) {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ ok: false, error: 'File exceeds the maximum allowed size of 50 MB.' });
      return;
    }
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid upload payload.',
    });
    return;
  }

  try {
    const mainFile = req.files?.file?.[0];
    const thumbFile = req.files?.thumbnail?.[0];
    if (!mainFile) {
      res.status(400).json({ ok: false, error: 'No media file provided.' });
      return;
    }

    const rawType = String(req.body?.mediaType || '').toLowerCase();
    const mediaType: Exclude<TelegramMediaType, 'text'> =
      rawType === 'image' || rawType === 'video' || rawType === 'short' || rawType === 'document'
        ? rawType
        : mainFile.mimetype.startsWith('image/')
          ? 'image'
          : mainFile.mimetype.startsWith('video/')
            ? 'video'
            : 'document';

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
    const msg = err instanceof Error ? err.message : 'Telegram upload failed.';
    res.status(msg.includes('not configured') ? 503 : 500).json({ ok: false, error: msg });
  }
}
