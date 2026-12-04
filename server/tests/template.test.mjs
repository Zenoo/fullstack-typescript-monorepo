import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../lib/server.js';
import { buildTableQuery } from '../lib/utils/TableUtils.js';
import { createSessionToken, isSessionTokenActive } from '../lib/utils/UserUtils.js';

test('API checks readiness, protects writes, and keeps unknown API routes out of the SPA', async () => {
  const prisma = { $queryRaw: async () => [{ ready: 1 }] };
  const server = createApp(prisma, 'test secret', false).listen(0, '127.0.0.1');

  await once(server, 'listening');

  const origin = `http://127.0.0.1:${server.address().port}`;

  try {
    const ready = await fetch(origin + '/api/health/ready');

    assert.deepEqual(await ready.json(), { status: 'ready' });

    const missing = await fetch(origin + '/api/not-a-route', { headers: { Accept: 'text/html' } });

    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: 'API route not found' });

    const rejected = await fetch(origin + '/api/not-a-route', { method: 'POST' });

    assert.equal(rejected.status, 403);
    assert.equal((await rejected.json()).code, 'INVALID_CSRF_TOKEN');

    const csrf = await fetch(origin + '/api/csrf');
    const { csrfToken } = await csrf.json();
    const cookie = csrf.headers.get('set-cookie').split(';')[0];

    const accepted = await fetch(origin + '/api/not-a-route', {
      method: 'POST',
      headers: {
        Cookie: cookie,
        'X-CSRF-Token': csrfToken,
      },
    });

    assert.equal(accepted.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('server table queries preserve scope, pagination and native filter values', () => {
  const state = {
    page: 1,
    rowsPerPage: 10,
    sortOrder: {
      name: 'login',
      direction: 'desc',
    },
    filters: [
      {
        field: 'login',
        operator: 'isAnyOf',
        value: ['alice', 'bob'],
      },
      {
        field: 'login',
        operator: 'isEmpty',
      },
    ],
    filtersOperator: 'or',
  };

  const columns = { login: 'text' };
  const scope = { active: true };

  assert.deepEqual(buildTableQuery(state, columns, scope), {
    where: {
      AND: [scope, {
        OR: [
          {
            login: {
              in: ['alice', 'bob'],
              mode: 'insensitive',
            },
          },
          { login: '' },
        ],
      }],
    },
    skip: 10,
    take: 10,
    orderBy: [{ login: 'desc' }, { id: 'asc' }],
  });
  assert.throws(() => buildTableQuery({
    ...state,
    rowsPerPage: 101,
  }, columns), /Invalid table query/);
  assert.throws(() => buildTableQuery({
    ...state,
    sortOrder: {
      name: 'password',
      direction: 'asc',
    },
  }, columns), /Invalid table query/);
});

test('session tokens have an expiration and independent entropy', () => {
  const token = createSessionToken();

  assert.equal(isSessionTokenActive(token), true);
  assert.notEqual(token, createSessionToken());
  assert.equal(isSessionTokenActive(Buffer.from('existing|2000-01-01').toString('base64')), false);
  assert.equal(isSessionTokenActive('invalid'), false);
});
