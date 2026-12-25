import { Readable } from 'stream';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  fetchTelegramFileStream,
  isValidTelegramFileId,
  TELEGRAM_CACHE_SECONDS,
} from '../../../lib/telegramServer';

type ApiRequest = IncomingMessage & {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
};

type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const rawId = req.query?.fileId;
  const fileId = Array.isArray(rawId) ? String(rawId[0] || '').trim() : String(rawId || '').trim();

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

    res.statusCode = response.status;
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

    if (req.method === 'HEAD' || !response.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(
      response.body as import('stream/web').ReadableStream<Uint8Array>,
    );
    nodeStream.on('error', () => {
      if (!res.headersSent) res.statusCode = 502;
      res.end();
    });
    nodeStream.pipe(res);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to stream Telegram file.';
    res.status(msg.includes('not configured') ? 503 : 502).json({ error: msg });
  }
}
