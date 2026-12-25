import type { IncomingMessage, ServerResponse } from 'http';
import {
  backupUserToTelegram,
  formatTelegramErrorResponse,
  getTelegramConfig,
  MISSING_TELEGRAM_ENV_ERROR,
} from '../../lib/telegramServer';

export const runtime = 'nodejs';
export const maxDuration = 60;

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: {
    eventType?: string;
    uid?: string;
    name?: string;
    username?: string;
    email?: string;
    phone?: string;
    bio?: string;
    photoUrl?: string;
    loginMethod?: string;
    deviceInfo?: string;
    timestamp?: string;
  };
};

type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

/**
 * Vercel serverless endpoint POST /api/telegram/backup-user.
 * Sends formatted New User or Profile Updated notification to Telegram channel.
 * NEVER accepts or forwards passwords, OTPs, or tokens.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  if (!getTelegramConfig()) {
    console.error('[api/telegram/backup-user]', MISSING_TELEGRAM_ENV_ERROR);
    res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
    return;
  }

  try {
    const body = req.body || {};
    if (!body.uid || typeof body.uid !== 'string') {
      res.status(400).json({ ok: false, error: 'User ID (uid) is required.' });
      return;
    }

    const result = await backupUserToTelegram({
      eventType: body.eventType === 'profile_update' ? 'profile_update' : 'signup',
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
    console.error('[api/telegram/backup-user] Error:', JSON.stringify({ status, body }));
    res.status(status).json(body);
  }
}
