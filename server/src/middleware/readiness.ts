import type { RequestHandler, Response } from 'express';

function unavailable(res: Response) {
  res.set('Retry-After', '1').status(503).json({ status: 'unavailable' });
}

interface Readiness {
  ready: RequestHandler;
  acceptTraffic: RequestHandler;
  beginDrain: () => void;
}

export function createReadiness(checkDatabase: () => Promise<unknown>): Readiness {
  let draining = false;
  let activeProbe: Promise<boolean> | undefined;

  async function probe() {
    try {
      await checkDatabase();

      return true;
    } catch (error) {
      console.error('Readiness query failed', error);

      return false;
    }
  }

  const ready: RequestHandler = async (_req, res) => {
    if (draining) {
      unavailable(res);

      return;
    }

    // Overlapping load-balancer probes can share a single database round trip.
    activeProbe ??= probe().finally(() => {
      activeProbe = undefined;
    });

    if (await activeProbe && !draining) {
      res.json({ status: 'ready' });

      return;
    }

    unavailable(res);
  };

  const acceptTraffic: RequestHandler = (_req, res, next) => {
    if (draining) {
      unavailable(res);

      return;
    }

    next();
  };

  return {
    ready,
    acceptTraffic,
    beginDrain() {
      draining = true;
    },
  };
}
