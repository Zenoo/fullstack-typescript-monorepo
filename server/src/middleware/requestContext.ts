import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { RequestHandler } from 'express';

export interface RequestLog {
  requestId: string;
  method: string;
  route?: string;
  status: number;
  durationMs: number;
  aborted: boolean;
}

export function requestContext(log?: (entry: RequestLog) => void): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();

    res.set('X-Request-Id', requestId);

    if (log) {
      const start = performance.now();

      res.once('close', () => {
        // Log the route pattern only. URLs, headers, and request bodies may contain credentials.
        const path: unknown = req.route?.path;

        log({
          requestId,
          method: req.method,
          route: typeof path === 'string' ? path : undefined,
          status: res.statusCode,
          durationMs: Math.round(performance.now() - start),
          aborted: !res.writableFinished,
        });
      });
    }

    next();
  };
}
