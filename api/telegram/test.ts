import type { IncomingMessage, ServerResponse } from 'http';
import { testTelegramConnection } from '../../lib/telegramServer';

type ApiRequest = IncomingMessage & { method?: string };
type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ connected: false, error: 'Method not allowed.' });
    return;
  }

  const result = await testTelegramConnection();
  res.status(result.connected ? 200 : 503).json(result);
}
