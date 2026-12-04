import type { Database } from '../database.js';
import { HttpError } from '@fullstack-typescript-monorepo/core';
import type { Request } from 'express';
import { isSessionTokenActive } from './UserUtils.js';

export const publicUserSelect = {
  id: true,
  login: true,
  lang: true,
  admin: true,
  active: true,
  personId: true,
  person: true,
} as const;

async function authenticateRequest(prisma: Database, request: Request) {
  const authorization = request.get('authorization') ?? '';
  const encoded = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization)?.[1];
  const credentials = encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
  const separator = credentials.indexOf(':');
  const login = credentials.slice(0, separator);
  const token = credentials.slice(separator + 1);

  if (separator <= 0 || !isSessionTokenActive(token)) {
    throw new HttpError(401, 'Please sign in');
  }

  const user = await prisma.user.findFirst({
    where: {
      login,
      active: true,
      connexionToken: token,
    },
    select: publicUserSelect,
  });

  if (!user) {
    throw new HttpError(401, 'Please sign in');
  }

  return user;
}

const authenticatedUsers = new WeakMap<Request, ReturnType<typeof authenticateRequest>>();

export default function auth(prisma: Database, request: Request) {
  let user = authenticatedUsers.get(request);

  if (!user) {
    user = authenticateRequest(prisma, request);
    authenticatedUsers.set(request, user);
  }

  return user;
}

export async function requireAdmin(prisma: Database, request: Request) {
  const user = await auth(prisma, request);

  if (!user.admin) {
    throw new HttpError(403, 'Administrator access required');
  }

  return user;
}
