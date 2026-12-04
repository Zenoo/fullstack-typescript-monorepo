import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../lib/server.js';
import { createSessionToken } from '../lib/utils/UserUtils.js';

test('duplicate requests conflict until the response finishes or the client disconnects', async t => {
  const firstEntered = Promise.withResolvers();
  const finishFirst = Promise.withResolvers();
  const clientClosed = Promise.withResolvers();
  let executions = 0;

  const prisma = {
    user: {
      findFirst: async ({ where }) => ({ id: where.login === 'alice' ? 1 : 2 }),
      count: async () => {
        executions++;

        if (executions === 1) {
          firstEntered.resolve();
          await finishFirst.promise;
        }

        return 2;
      },
    },
  };

  const server = createApp(prisma, 'test secret', false).listen(0, '127.0.0.1');

  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const url = `http://127.0.0.1:${server.address().port}/api/home/stats`;
  const controller = new AbortController();

  const request = (login, query = '', signal) => {
    const credentials = Buffer.from(`${login}:${createSessionToken()}`).toString('base64');

    return fetch(url + query, {
      headers: { Authorization: `Basic ${credentials}` },
      signal,
    });
  };

  server.prependOnceListener('request', (_req, res) => {
    res.once('close', clientClosed.resolve);
  });

  const original = request('alice', '', controller.signal);

  try {
    await firstEntered.promise;

    const duplicate = await request('alice', '/?refresh=true');
    const otherUser = await request('bob');

    assert.equal(duplicate.status, 409);
    assert.deepEqual(await duplicate.json(), { message: 'This request is already in progress' });
    assert.equal(otherUser.status, 200);
    assert.equal(executions, 2);

    controller.abort();
    await assert.rejects(original, { name: 'AbortError' });
    await clientClosed.promise;

    const retry = await request('alice');

    assert.equal(retry.status, 200);
    assert.equal(executions, 3);
  } finally {
    finishFirst.resolve();
    await original.catch(() => undefined);
  }

  const retry = await request('alice');

  assert.equal(retry.status, 200);
  assert.equal(executions, 4);
});
