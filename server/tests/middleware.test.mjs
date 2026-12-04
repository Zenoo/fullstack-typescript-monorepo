import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createReadiness } from '../lib/middleware/readiness.js';
import { createApp } from '../lib/server.js';

const database = { $queryRaw: async () => [] };

async function serve(t, options) {
  const app = createApp(database, 'test secret', false, options);
  const server = app.listen(0, '127.0.0.1');

  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  return {
    app,
    origin: `http://127.0.0.1:${server.address().port}`,
  };
}

test('only configured origins get CORS headers and only configured proxy ranges are trusted', async t => {
  const allowedOrigin = 'https://app.example.test';
  const disabled = await serve(t);

  const enabled = await serve(t, {
    allowedOrigins: [allowedOrigin],
    trustedProxies: ['192.0.2.0/24'],
  });

  const preflight = {
    method: 'OPTIONS',
    headers: {
      Origin: allowedOrigin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'X-CSRF-Token',
    },
  };

  const allowed = await fetch(enabled.origin + '/api/user/authenticate', preflight);

  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('access-control-allow-origin'), allowedOrigin);
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
  assert.equal(allowed.headers.get('access-control-allow-headers'), 'X-CSRF-Token');
  assert.match(allowed.headers.get('vary'), /Origin/i);

  const blocked = await fetch(enabled.origin + '/api', {
    headers: { Origin: 'https://other.example.test' },
  });

  const unconfigured = await fetch(disabled.origin + '/api', {
    headers: { Origin: allowedOrigin },
  });

  assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  assert.equal(unconfigured.headers.get('access-control-allow-origin'), null);
  assert.equal(disabled.app.get('trust proxy fn')('192.0.2.5'), false);
  assert.equal(enabled.app.get('trust proxy fn')('192.0.2.5'), true);
  assert.equal(enabled.app.get('trust proxy fn')('198.51.100.5'), false);
});

test('an in-flight database probe and API traffic report unavailable during drain', async t => {
  const started = Promise.withResolvers();
  const probe = Promise.withResolvers();

  const readiness = createReadiness(() => {
    started.resolve();

    return probe.promise;
  });

  const { origin } = await serve(t, { readiness });

  const inFlight = fetch(origin + '/api/health/ready');

  await started.promise;
  readiness.beginDrain();
  probe.resolve();

  const [first, ready, api, live] = await Promise.all([
    inFlight,
    fetch(origin + '/api/health/ready'),
    fetch(origin + '/api/csrf'),
    fetch(origin + '/api/health/live'),
  ]);

  for (const response of [first, ready, api]) {
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('retry-after'), '1');
    assert.deepEqual(await response.json(), { status: 'unavailable' });
  }

  assert.deepEqual(await live.json(), { status: 'ok' });
});

test('API logs route patterns and request IDs, including async and parser errors', async t => {
  const entries = [];
  const { origin } = await serve(t, { requestLog: entry => entries.push(entry) });
  const unauthorized = await fetch(origin + '/api/home/stats?private=keep-out-of-logs');

  assert.equal(unauthorized.status, 401);
  assert.deepEqual(await unauthorized.json(), { message: 'Please sign in' });

  const requestId = unauthorized.headers.get('x-request-id');

  assert.match(requestId, /^[0-9a-f-]{36}$/);
  assert.equal(entries[0].requestId, requestId);
  assert.equal(entries[0].route, '/home/stats');
  assert.equal(entries[0].status, 401);
  assert.equal(entries[0].aborted, false);
  assert.doesNotMatch(JSON.stringify(entries[0]), /keep-out-of-logs/);

  const csrf = await fetch(origin + '/api/csrf', { headers: { Cookie: 'csrf=stale' } });

  assert.equal(csrf.status, 200);

  const { csrfToken } = await csrf.json();
  const setCookie = csrf.headers.get('set-cookie');
  const cookie = setCookie.split(';')[0];

  assert.match(setCookie, /Max-Age=604800/i);
  assert.match(setCookie, /HttpOnly/i);

  const malformed = await fetch(origin + '/api/user/authenticate', {
    method: 'POST',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: '{',
  });

  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { message: 'Invalid request body' });
  assert.notEqual(malformed.headers.get('x-request-id'), requestId);
});
