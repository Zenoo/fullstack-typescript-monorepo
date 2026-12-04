import type { ErrorRequestHandler, RequestHandler } from 'express';
import sendError from '../utils/sendError.js';

export const apiNotFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: 'API route not found' });
};

export function apiErrorHandler(invalidCsrfToken: Error): ErrorRequestHandler {
  return (error: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(error);

      return;
    }

    if (error === invalidCsrfToken) {
      res.status(403).json({
        code: 'INVALID_CSRF_TOKEN',
        message: 'Invalid CSRF token',
      });

      return;
    }

    if (error instanceof URIError && 'status' in error && error.status === 400) {
      res.status(400).json({ message: 'Invalid request URL' });

      return;
    }

    if (error instanceof Error && 'type' in error) {
      switch (error.type) {
        case 'entity.too.large':
          res.status(413).json({ message: 'Request too large' });

          return;
        case 'entity.parse.failed':
        case 'request.aborted':
        case 'request.size.invalid':
          res.status(400).json({ message: 'Invalid request body' });

          return;
        case 'parameters.too.many':
          res.status(413).json({ message: 'Too many form fields' });

          return;
        case 'encoding.unsupported':
        case 'charset.unsupported':
          res.status(415).json({ message: 'Unsupported request encoding' });

          return;
      }
    }

    sendError(res, error);
  };
}
