import 'dotenv/config';

const port = Number(process.env.PORT ?? 50380);

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error('PORT must be a valid TCP port');
}

function commaSeparated(value: string | undefined) {
  return value?.split(',').map(entry => entry.trim()).filter(Boolean) ?? [];
}

function readOrigin(value: string) {
  const url = new URL(value);

  if (!['http:', 'https:'].includes(url.protocol)
    || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('CORS_ORIGINS must contain only HTTP(S) origins');
  }

  return url.origin;
}

const Env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: port,
  SELF_URL: process.env.SELF_URL || 'http://localhost:3000',
  CSRF_SECRET: process.env.CSRF_SECRET,
  CORS_ORIGINS: commaSeparated(process.env.CORS_ORIGINS).map(readOrigin),
  TRUST_PROXY: commaSeparated(process.env.TRUST_PROXY),
  LOG_REQUESTS: process.env.LOG_REQUESTS === 'true',
  DISCORD_WEBHOOK_ID: process.env.DISCORD_WEBHOOK_ID || '',
  DISCORD_WEBHOOK_TOKEN: process.env.DISCORD_WEBHOOK_TOKEN || '',
  DISCORD_LOGS_WEBHOOK_ID: process.env.DISCORD_LOGS_WEBHOOK_ID || '',
  DISCORD_LOGS_WEBHOOK_TOKEN: process.env.DISCORD_LOGS_WEBHOOK_TOKEN || '',
};

export default Env;
