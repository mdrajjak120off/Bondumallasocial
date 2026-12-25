import 'dotenv/config';
import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { Readable } from 'stream';
import {
  backupTextToTelegram,
  fetchTelegramFileStream,
  getTelegramConfig,
  isValidTelegramFileId,
  TELEGRAM_CACHE_SECONDS,
  TELEGRAM_MAX_FILE_BYTES,
  TelegramMediaType,
  testTelegramConnection,
  uploadBufferToTelegram,
} from './lib/telegramServer.js';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Multer in-memory upload parser capped strictly at 50 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TELEGRAM_MAX_FILE_BYTES,
    files: 2, // optional main media + video thumbnail
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health/config probe (never leaks secrets or tokens)
  app.get('/api/telegram/status', (_req: Request, res: Response) => {
    const configured = Boolean(getTelegramConfig());
    res.json({ configured });
  });

  // Upload image / video / short / document to private Telegram channel
  app.post(
    '/api/telegram/upload',
    (req: Request, res: Response, next) => {
      upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ])(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({
              error: 'File exceeds the maximum allowed size of 50 MB.',
            });
            return;
          }
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Invalid upload payload.',
          });
          return;
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const mainFile = files?.file?.[0];
        const thumbFile = files?.thumbnail?.[0];

        if (!mainFile) {
          res.status(400).json({ error: 'No media file provided.' });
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
        const status = msg.includes('not configured') ? 503 : 500;
        res.status(status).json({ ok: false, error: msg });
      }
    },
  );

  // Backup text post message to private Telegram channel
  app.post('/api/telegram/backup', async (req: Request, res: Response) => {
    try {
      const { text, username, postId, date } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ ok: false, error: 'Post text is required.' });
        return;
      }

      const result = await backupTextToTelegram({
        text,
        username: String(username || 'Member'),
        postId: String(postId || 'pending'),
        date: typeof date === 'string' ? date : undefined,
      });

      res.status(200).json({ ok: true, ...result });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Telegram text backup failed.';
      const status = msg.includes('not configured') ? 503 : 500;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  // Admin test message endpoint
  app.post('/api/telegram/test', async (_req: Request, res: Response) => {
    const result = await testTelegramConnection();
    res.status(result.connected ? 200 : 503).json(result);
  });

  // Proxy/stream media from Telegram with HTTP Range support & 1-hour cache headers
  app.get('/api/telegram/file/:fileId', async (req: Request, res: Response) => {
    const fileId = String(req.params.fileId || '').trim();
    if (!isValidTelegramFileId(fileId)) {
      res.status(400).json({ error: 'Invalid Telegram file_id.' });
      return;
    }

    try {
      const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;
      const { response, contentType } = await fetchTelegramFileStream(fileId, rangeHeader);

      if (!response.ok && response.status !== 206) {
        res.status(response.status === 404 ? 404 : 502).json({
          error: `Unable to fetch file from Telegram (HTTP ${response.status}).`,
        });
        return;
      }

      res.status(response.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader(
        'Cache-Control',
        `public, max-age=${TELEGRAM_CACHE_SECONDS}, s-maxage=${TELEGRAM_CACHE_SECONDS}, stale-while-revalidate=86400`,
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const contentLength = response.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = response.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (!response.body) {
        res.end();
        return;
      }

      const nodeStream = Readable.fromWeb(response.body as import('stream/web').ReadableStream<Uint8Array>);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to stream Telegram file.';
      const status = msg.includes('not configured') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  // Mount Vite middleware in development, or serve built dist/ in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bondhumela server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
