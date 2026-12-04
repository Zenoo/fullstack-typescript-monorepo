import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { createPrisma, type Database } from './database.js';
import { initializeI18n } from './i18n.js';
import { installCsrf } from './middleware/csrf.js';
import { apiErrorHandler, apiNotFound } from './middleware/errors.js';
import { createReadiness } from './middleware/readiness.js';
import { requestContext, type RequestLog } from './middleware/requestContext.js';
import initRoutes from './routes.js';
import Env from './utils/Env.js';

const clientBuild = fileURLToPath(new URL('../../client/build/', import.meta.url));

interface AppOptions {
  allowedOrigins?: string[];
  trustedProxies?: string[];
  requestLog?: (entry: RequestLog) => void;
  readiness?: ReturnType<typeof createReadiness>;
}

export function createApp(
  prisma: Database,
  csrfSecret: string,
  secureCookies: boolean,
  options: AppOptions = {},
) {
  const app = express();
  const api = express.Router();
  const readiness = options.readiness ?? createReadiness(() => prisma.$queryRaw`SELECT 1`);

  app.disable('x-powered-by');
  app.set('trust proxy', options.trustedProxies?.length ? options.trustedProxies : false);
  api.use(requestContext(options.requestLog));
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  if (options.allowedOrigins?.length) {
    api.use(cors({
      origin: options.allowedOrigins,
      credentials: true,
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }));
  }

  api.get('/health/live', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.get('/health/ready', readiness.ready);
  api.use(readiness.acceptTraffic);

  const invalidCsrfToken = installCsrf(api, csrfSecret, secureCookies);

  api.use(express.json({ limit: '100kb' }));
  api.use(express.urlencoded({
    extended: false,
    limit: '100kb',
  }));
  initRoutes(api, prisma);
  api.use(apiNotFound);
  api.use(apiErrorHandler(invalidCsrfToken));
  app.use('/api', api);
  app.use('/assets', express.static(`${clientBuild}assets`, {
    immutable: true,
    maxAge: '1y',
  }));
  app.use('/assets', (_req, res) => {
    res.sendStatus(404);
  });
  app.use(express.static(clientBuild));
  app.get('*', (req, res, next) => {
    if (!(req.get('accept') ?? '').includes('text/html')) {
      next();

      return;
    }

    res.set('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: clientBuild });
  });

  return app;
}

export async function startServer() {
  const secureCookies = Env.NODE_ENV === 'production' && new URL(Env.SELF_URL).protocol === 'https:';

  if (Env.NODE_ENV === 'production' && (!Env.CSRF_SECRET || Env.CSRF_SECRET.length < 32)) {
    throw new Error('Set CSRF_SECRET to a random secret of at least 32 characters in production');
  }

  await initializeI18n();
  const prisma = createPrisma();
  const readiness = createReadiness(() => prisma.$queryRaw`SELECT 1`);

  const app = createApp(prisma, Env.CSRF_SECRET || randomBytes(32).toString('hex'), secureCookies, {
    readiness,
    allowedOrigins: Env.CORS_ORIGINS,
    trustedProxies: Env.TRUST_PROXY,
    requestLog: Env.LOG_REQUESTS ? entry => console.info(JSON.stringify(entry)) : undefined,
  });

  const server = app.listen(Env.PORT);

  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
  } catch (error) {
    await prisma.$disconnect();
    throw error;
  }

  console.info('Listening on', server.address());

  return async () => {
    readiness.beginDrain();

    const timeout = setTimeout(() => server.closeAllConnections(), 10_000);

    timeout.unref();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close(error => {
          if (error) {
            reject(error);

            return;
          }

          resolve();
        });
      });
    } finally {
      clearTimeout(timeout);
      await prisma.$disconnect();
    }
  };
}
