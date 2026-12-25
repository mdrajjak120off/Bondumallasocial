import type { IncomingMessage, ServerResponse } from 'http';
import { testTelegramConnection } from '../../lib/telegramServer';

export const runtime = 'nodejs';
export const maxDuration = 60;

type ApiRequest = IncomingMessage & { method?: string };
type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

/**
 * Telegram health-check route: verifies TELEGRAM_BOT_TOKEN via getMe
 * and TELEGRAM_CHAT_ID write permission via sendMessage ("✅ Telegram backup connected").
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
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
}
