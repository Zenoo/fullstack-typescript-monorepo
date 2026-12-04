import { randomBytes } from 'node:crypto';

const sevenDays = 7 * 24 * 60 * 60 * 1000;

export function createSessionToken() {
  const expiresAt = new Date(Date.now() + sevenDays).toISOString();

  return Buffer.from(`${randomBytes(32).toString('hex')}|${expiresAt}`).toString('base64');
}

export function isSessionTokenActive(token: string) {
  const [, expiresAt] = Buffer.from(token, 'base64').toString().split('|');

  return Boolean(expiresAt && Date.parse(expiresAt) > Date.now());
}
