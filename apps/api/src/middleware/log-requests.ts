import type { RequestHandler } from 'express';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

/** Leaves headers out on purpose: they carry the access key. */
export function logRequests(logger: Logger): RequestHandler {
  return pinoHttp({
    logger,
    // Docker asks every few seconds. When it fails, the route logs the reason.
    autoLogging: { ignore: ({ url }) => url === '/api/health' },
    serializers: {
      req: ({ id, method, url }: { id: unknown; method: string; url: string }) => ({
        id,
        method,
        url,
      }),
      res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
    },
  });
}
