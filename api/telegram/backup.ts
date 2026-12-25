import type { IncomingMessage, ServerResponse } from 'http';
import { backupTextToTelegram } from '../../lib/telegramServer';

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
    const msg = err instanceof Error ? err.message : 'Telegram text backup failed.';
    res.status(msg.includes('not configured') ? 503 : 500).json({ ok: false, error: msg });
  }
}
