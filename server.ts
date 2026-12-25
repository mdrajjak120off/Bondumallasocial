import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import { Readable } from 'stream';
import {
  backupTextToTelegram,
  backupUserToTelegram,
  fetchTelegramFileStream,
  formatTelegramErrorResponse,
  getTelegramConfig,
  isValidTelegramFileId,
  MISSING_TELEGRAM_ENV_ERROR,
  sendDailyBackupDocument,
  TELEGRAM_CACHE_SECONDS,
  TELEGRAM_MAX_FILE_BYTES,
  type TelegramMediaType,
  testTelegramConnection,
  uploadBufferToTelegram,
  uploadUrlToTelegram,
  verifyCronSecret,
  verifyFirebaseAdminIdToken,
} from './lib/telegramServer.ts';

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
  app.use(express.json({ limit: '15mb' }));

  // Health/config probe (never leaks secrets or tokens)
  app.get('/api/telegram/status', (_req: Request, res: Response) => {
    const configured = Boolean(getTelegramConfig());
    res.json({ configured });
  });

  // Upload image / video / short / document to private Telegram channel
  // Supports BOTH:
  //   1) JSON URL-relay ({ fileUrl, mediaType, filename, mimeType, ... }) for large files (> 4 MB)
  //   2) Direct multipart/form-data upload for smaller files (<= 4 MB)
  app.post(
    '/api/telegram/upload',
    (req: Request, res: Response, next) => {
      if (!getTelegramConfig()) {
        console.error('[server:/api/telegram/upload]', MISSING_TELEGRAM_ENV_ERROR);
        res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
        return;
      }
      const ct = String(req.headers['content-type'] || '').toLowerCase();
      if (ct.includes('application/json')) {
        next();
        return;
      }
      upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ])(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({
              ok: false,
              error: 'File exceeds the maximum allowed size of 50 MB.',
            });
            return;
          }
          const msg = err instanceof Error ? err.message : 'Invalid upload payload.';
          console.error('[server:/api/telegram/upload:multer] Error:', msg);
          res.status(400).json({ ok: false, error: msg });
          return;
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      const ct = String(req.headers['content-type'] || '').toLowerCase();
      const resolveType = (rawType: unknown, mime: string): Exclude<TelegramMediaType, 'text'> => {
        const lower = String(rawType || '').toLowerCase();
        if (lower === 'image' || lower === 'video' || lower === 'short' || lower === 'document') {
          return lower;
        }
        if (mime.startsWith('image/')) return 'image';
        if (mime.startsWith('video/')) return 'video';
        return 'document';
      };

      // Mode 1: Large-file URL relay (Firebase Storage download URL)
      if (ct.includes('application/json')) {
        try {
          const body = req.body || {};
          const fileUrl = String(body.fileUrl || '').trim();
          if (!fileUrl) {
            res.status(400).json({ ok: false, error: 'fileUrl is required for URL relay upload.' });
            return;
          }
          const mimeType = String(body.mimeType || 'application/octet-stream');
          const durationNum = Number(body.duration || 0);
          const fileSizeNum = Number(body.fileSize || 0);

          const result = await uploadUrlToTelegram({
            fileUrl,
            filename: String(body.filename || 'upload.bin'),
            mimeType,
            mediaType: resolveType(body.mediaType, mimeType),
            username: String(body.username || 'Member'),
            postId: String(body.postId || 'pending'),
            fileSize: Number.isFinite(fileSizeNum) && fileSizeNum > 0 ? fileSizeNum : undefined,
            durationSeconds:
              Number.isFinite(durationNum) && durationNum > 0 ? durationNum : undefined,
          });
          res.status(200).json({ ok: true, ...result });
        } catch (err: unknown) {
          const { status, body } = formatTelegramErrorResponse(err, 'Telegram URL upload failed.');
          console.error('[server:/api/telegram/upload:url] Error:', JSON.stringify({ status, body }));
          res.status(status).json(body);
        }
        return;
      }

      // Mode 2: Direct multipart FormData upload
      try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const mainFile = files?.file?.[0];
        const thumbFile = files?.thumbnail?.[0];

        if (!mainFile) {
          res.status(400).json({ ok: false, error: 'No media file provided.' });
          return;
        }

        const durationNum = Number(req.body?.duration || 0);
        const result = await uploadBufferToTelegram({
          buffer: mainFile.buffer,
          filename: mainFile.originalname || 'upload.bin',
          mimeType: mainFile.mimetype || 'application/octet-stream',
          mediaType: resolveType(req.body?.mediaType, mainFile.mimetype || ''),
          username: String(req.body?.username || 'Member'),
          postId: String(req.body?.postId || 'pending'),
          durationSeconds: Number.isFinite(durationNum) && durationNum > 0 ? durationNum : undefined,
          thumbnailBuffer: thumbFile?.buffer,
          thumbnailName: thumbFile?.originalname || 'thumb.jpg',
        });

        res.status(200).json({ ok: true, ...result });
      } catch (err: unknown) {
        const { status, body } = formatTelegramErrorResponse(err, 'Telegram upload failed.');
        console.error('[server:/api/telegram/upload:buffer] Error:', JSON.stringify({ status, body }));
        res.status(status).json(body);
      }
    },
  );

  // Backup text post message to private Telegram channel
  app.post('/api/telegram/backup', async (req: Request, res: Response) => {
    if (!getTelegramConfig()) {
      console.error('[server:/api/telegram/backup]', MISSING_TELEGRAM_ENV_ERROR);
      res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
      return;
    }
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
      const { status, body } = formatTelegramErrorResponse(err, 'Telegram text backup failed.');
      console.error('[server:/api/telegram/backup] Error:', JSON.stringify({ status, body }));
      res.status(status).json(body);
    }
  });

  // Auto-backup new user signup or profile update (never forwards passwords/OTPs)
  app.post('/api/telegram/backup-user', async (req: Request, res: Response) => {
    if (!getTelegramConfig()) {
      console.error('[server:/api/telegram/backup-user]', MISSING_TELEGRAM_ENV_ERROR);
      res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
      return;
    }
    try {
      const body = req.body || {};
      if (!body.uid || typeof body.uid !== 'string') {
        res.status(400).json({ ok: false, error: 'User ID (uid) is required.' });
        return;
      }

      const eventType = body.eventType === 'profile_update' ? 'profile_update' : 'signup';
      const result = await backupUserToTelegram({
        eventType,
        uid: body.uid,
        name: String(body.name || 'Member'),
        username: body.username ? String(body.username) : undefined,
        email: body.email ? String(body.email) : undefined,
        phone: body.phone ? String(body.phone) : undefined,
        bio: body.bio ? String(body.bio) : undefined,
        photoUrl: body.photoUrl ? String(body.photoUrl) : undefined,
        loginMethod: body.loginMethod ? String(body.loginMethod) : undefined,
        deviceInfo: body.deviceInfo ? String(body.deviceInfo) : undefined,
        timestamp: typeof body.timestamp === 'string' ? body.timestamp : undefined,
      });

      res.status(200).json({ ok: true, ...result });
    } catch (err: unknown) {
      const { status, body } = formatTelegramErrorResponse(err, 'Telegram user backup failed.');
      console.error('[server:/api/telegram/backup-user] Error:', JSON.stringify({ status, body }));
      res.status(status).json(body);
    }
  });

  // Daily full JSON backup endpoint (protected by CRON_SECRET for scheduled calls)
  app.all('/api/telegram/daily-backup', async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      res.status(405).json({ ok: false, error: 'Method not allowed.' });
      return;
    }

    const authHeader =
      (typeof req.headers.authorization === 'string' ? req.headers.authorization : '') ||
      (typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : '');
    const isCronAuthorized = await verifyCronSecret(authHeader);

    // Scheduled GET cron calls MUST present a valid CRON_SECRET
    if (req.method === 'GET') {
      if (!isCronAuthorized) {
        res.status(401).json({ ok: false, error: 'Unauthorized: valid CRON_SECRET required.' });
        return;
      }
      try {
        const result = await sendDailyBackupDocument({
          snapshot: {
            note: 'Scheduled cron heartbeat ran successfully. Full client-side Firestore snapshots export automatically once per day when an admin session is active.',
            users: [],
            posts: [],
            shorts: [],
            comments: [],
            likes: [],
            followers: [],
          },
          trigger: 'vercel-cron',
        });
        res.status(200).json({ ok: true, ...result });
      } catch (err: unknown) {
        const { status, body } = formatTelegramErrorResponse(err, 'Scheduled backup failed.');
        console.error('[server:/api/telegram/daily-backup:GET] Error:', JSON.stringify({ status, body }));
        res.status(status).json(body);
      }
      return;
    }

    // POST accepts full snapshot JSON exported by authenticated admin session or cron job
    const body = req.body || {};
    const snapshot = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : null;
    if (!snapshot) {
      res.status(400).json({ ok: false, error: 'Backup snapshot payload is required.' });
      return;
    }

    if (!isCronAuthorized) {
      const isAdminAuthorized = await verifyFirebaseAdminIdToken(authHeader);
      if (!isAdminAuthorized) {
        res.status(401).json({ ok: false, error: 'Unauthorized backup request.' });
        return;
      }
    }

    try {
      const result = await sendDailyBackupDocument({
        snapshot: snapshot as Record<string, unknown>,
        dateKey: typeof body.dateKey === 'string' ? body.dateKey : undefined,
        trigger: isCronAuthorized ? 'cron-api' : 'auto-daily',
      });
      res.status(200).json({ ok: true, ...result });
    } catch (err: unknown) {
      const { status, body: errBody } = formatTelegramErrorResponse(err, 'Daily JSON backup failed.');
      console.error('[server:/api/telegram/daily-backup:POST] Error:', JSON.stringify({ status, body: errBody }));
      res.status(status).json(errBody);
    }
  });

  // Admin health check endpoint (GET or POST): calls getMe + sendMessage ("✅ Telegram backup connected")
  app.all('/api/telegram/test', async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      res.status(405).json({ connected: false, error: 'Method not allowed.' });
      return;
    }
    const result = await testTelegramConnection();
    const status = result.connected
      ? 200
      : result.step === 'env'
        ? 503
        : result.telegramStatus || 502;
    res.status(status).json(result);
  });

  // Proxy/stream media from Telegram publicly for EVERY viewer (Uploader, other users, logged-out public post viewers).
  // Supports HTTP Range requests (206 Partial Content) for smooth HTML5 video/shorts playback & 50-min cached getFile links.
  app.all('/api/telegram/file/:fileId', async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const fileId = String(req.params.fileId || '').trim();
    if (!isValidTelegramFileId(fileId)) {
      res.status(400).json({ error: 'Invalid Telegram file_id.' });
      return;
    }

    try {
      const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;
      const { response, contentType } = await fetchTelegramFileStream(fileId, rangeHeader);

      if (!response.ok && response.status !== 206) {
        console.error('[server:/api/telegram/file] Upstream error:', {
          fileId: fileId.slice(0, 16),
          status: response.status,
          range: rangeHeader || 'none',
        });
        res.status(response.status === 404 ? 404 : 502).json({
          error: `Unable to fetch file from Telegram (HTTP ${response.status}).`,
        });
        return;
      }

      res.status(response.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader(
        'Cache-Control',
        `public, max-age=${TELEGRAM_CACHE_SECONDS}, s-maxage=${TELEGRAM_CACHE_SECONDS}, stale-while-revalidate=86400`,
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const contentLength = response.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = response.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (req.method === 'HEAD' || !response.body) {
        res.end();
        return;
      }

      const nodeStream = Readable.fromWeb(
        response.body as import('stream/web').ReadableStream<Uint8Array>,
      );
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch (err: unknown) {
      const { status, body } = formatTelegramErrorResponse(err, 'Unable to stream Telegram file.');
      console.error('[server:/api/telegram/file] Error:', JSON.stringify({ fileId: fileId.slice(0, 16), status, body }));
      res.status(status).json(body);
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
