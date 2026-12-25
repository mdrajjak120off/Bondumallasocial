import type { IncomingMessage, ServerResponse } from 'http';
import {
  backupTextToTelegram,
  formatTelegramErrorResponse,
  getTelegramConfig,
  MISSING_TELEGRAM_ENV_ERROR,
} from '../../lib/telegramServer';

export const runtime = 'nodejs';
export const maxDuration = 60;

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: { text?: string; username?: string; postId?: string; date?: string };
};

type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  if (!getTelegramConfig()) {
    console.error('[api/telegram/backup]', MISSING_TELEGRAM_ENV_ERROR);
    res.status(503).json({ ok: false, error: MISSING_TELEGRAM_ENV_ERROR });
    return;
  }

  try {
    const body = req.body || {};
    if (!body.text || typeof body.text !== 'string' || !body.text.trim()) {
      res.status(400).json({ ok: false, error: 'Post text is required.' });
      return;
    }

    const result = await backupTextToTelegram({
      text: body.text,
      username: String(body.username || 'Member'),
      postId: String(body.postId || 'pending'),
      date: typeof body.date === 'string' ? body.date : undefined,
    });

    res.status(200).json({ ok: true, ...result });
  } catch (err: unknown) {
    const { status, body } = formatTelegramErrorResponse(err, 'Telegram text backup failed.');
    console.error('[api/telegram/backup] Error:', JSON.stringify({ status, body }));
    res.status(status).json(body);
  }
}
