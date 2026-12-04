import { ExpectedError, HttpError } from '@fullstack-typescript-monorepo/core';
import { Prisma } from '@fullstack-typescript-monorepo/prisma';
import type { Response } from 'express';
import DiscordUtils from './DiscordUtils.js';

const prismaStatuses: Record<string, number> = {
  P2000: 400,
  P2002: 409,
  P2003: 409,
  P2025: 404,
};

const statusMessages: Record<number, string> = {
  400: 'Invalid request data',
  404: 'Record not found',
  409: 'The request conflicts with an existing record',
};

export default function sendError(res: Response, error: unknown) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });

    return;
  }

  if (error instanceof ExpectedError) {
    res.status(400).json({ message: error.message });

    return;
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({ message: statusMessages[400] });

    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const status = prismaStatuses[error.code];

    if (status) {
      res.status(status).json({ message: statusMessages[status] });

      return;
    }
  }

  res.status(500).json({ message: 'Internal server error' });
  sendWorkerError(error);
}

export function sendWorkerError(error: unknown) {
  if (!(error instanceof ExpectedError)) {
    console.error(error);
    DiscordUtils.sendError(error).catch(console.error);
  }
}
