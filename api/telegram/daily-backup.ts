import type { IncomingMessage, ServerResponse } from 'http';
import {
  formatTelegramErrorResponse,
  getTelegramConfig,
  MISSING_TELEGRAM_ENV_ERROR,
  sendDailyBackupDocument,
  verifyCronSecret,
  verifyFirebaseAdminIdToken,
} from '../../lib/telegramServer';

export const runtime = 'nodejs';
export const maxDuration = 60;

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: { snapshot?: Record<string, unknown>; dateKey?: string };
};

type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

/**
 * Vercel serverless endpoint /api/telegram/daily-backup.
 * - GET (Vercel Cron): requires Authorization: Bearer <CRON_SECRET>.
 * - POST (auto daily export): requires valid CRON_SECRET OR verified Firebase admin ID token.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  if (!getTelegramConfig()) {
    console.error('[api/telegram/daily-backup]', MISSING_TELEGRAM_ENV_ERROR);
    res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
    return;
  }

  const authHeader =
    (typeof req.headers.authorization === 'string' ? req.headers.authorization : '') ||
    (typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : '');
  const isCronAuthorized = await verifyCronSecret(authHeader);

  if (req.method === 'GET') {
    if (!isCronAuthorized) {
      res.status(401).json({ ok: false, error: 'Unauthorized: valid CRON_SECRET required.' });
      return;
    }
    try {
      const result = await sendDailyBackupDocument({
        snapshot: {
          note: 'Scheduled Vercel Cron heartbeat completed. Full client-side Firestore snapshots export automatically once per day when an admin session is active.',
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
      console.error('[api/telegram/daily-backup:GET] Error:', JSON.stringify({ status, body }));
      res.status(status).json(body);
    }
    return;
  }

  const isAdminAuthorized = isCronAuthorized ? false : await verifyFirebaseAdminIdToken(authHeader);
  if (!isCronAuthorized && !isAdminAuthorized) {
    res.status(401).json({ ok: false, error: 'Unauthorized backup request.' });
    return;
  }

  const body = req.body || {};
  const snapshot = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : null;
  if (!snapshot) {
    res.status(400).json({ ok: false, error: 'Backup snapshot payload is required.' });
    return;
  }

  try {
    const result = await sendDailyBackupDocument({
      snapshot,
      dateKey: typeof body.dateKey === 'string' ? body.dateKey : undefined,
      trigger: isCronAuthorized ? 'cron-api' : 'auto-daily',
    });
    res.status(200).json({ ok: true, ...result });
  } catch (err: unknown) {
    const { status, body: errBody } = formatTelegramErrorResponse(err, 'Daily JSON backup failed.');
    console.error('[api/telegram/daily-backup:POST] Error:', JSON.stringify({ status, body: errBody }));
    res.status(status).json(errBody);
  }
}
