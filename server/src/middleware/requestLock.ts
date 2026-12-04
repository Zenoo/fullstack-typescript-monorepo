import { HttpError } from '@fullstack-typescript-monorepo/core';
import type { RequestHandler } from 'express';
import type { Database } from '../database.js';
import auth from '../utils/auth.js';

function endpointPath(path: string) {
  const withoutTrailingSlash = path.replace(/\/$/, '');

  try {
    // Keep path separators distinct from their encoded form in dynamic segments.
    return withoutTrailingSlash.split('/').map(segment => decodeURIComponent(segment).toLowerCase());
  } catch {
    // Let Express handle malformed route parameters.
    return withoutTrailingSlash.toLowerCase();
  }
}

export function requestLock(prisma: Database): RequestHandler {
  const inFlight = new Set<string>();

  return (req, res, next) => {
    if (!req.get('authorization')) {
      next();

      return;
    }

    // Public routes are registered before this middleware. Authentication failures
    // are handled by the protected controller using the same per-request auth result.
    void auth(prisma, req).then(user => {
      if (res.destroyed) {
        return;
      }

      const method = req.method === 'HEAD' ? 'GET' : req.method;
      const key = JSON.stringify([user.id, method, endpointPath(req.path)]);

      if (inFlight.has(key)) {
        next(new HttpError(409, 'This request is already in progress'));

        return;
      }

      const release = () => {
        res.off('finish', release);
        res.off('close', release);
        inFlight.delete(key);
      };

      inFlight.add(key);
      res.once('finish', release);
      res.once('close', release);
      next();
    }, () => next()).catch(next);
  };
}
