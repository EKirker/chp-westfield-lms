// Unit tests for the HTTP layer: no database needed (a fake one answers instead).
'use strict';
const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../../src/app');
const { devAuth } = require('../../src/http/auth');

/** Fake pool: knows two users; any other query fails like a broken database would. */
function fakeDb() {
  const users = { 'student@example.edu': 'student', 'prof@example.edu': 'professor' };
  const answer = async (sql, params = []) => {
    if (sql.includes('SELECT 1')) return [[{ 1: 1 }]];
    if (sql.includes('FROM user_account WHERE email')) {
      const role = users[params[0]];
      return [role ? [{ user_id: 7, role }] : []];
    }
    throw new Error("ER_NO_SUCH_TABLE: Table 'lms.secret_internal_table' doesn't exist");
  };
  return { execute: answer, query: answer };
}

/** Starts an app signed in as `email` on a free port; returns a fetch helper. */
async function start(email) {
  const logged = [];
  const db = fakeDb();
  const app = createApp({ db, authenticate: devAuth(db, email), log: (e) => logged.push(e) });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    get: (path, init) => fetch(base + path, init),
    logged,
    close: () => new Promise((r) => server.close(r)),
  };
}

describe('API as a signed-in student', () => {
  let api;
  before(async () => {
    api = await start('student@example.edu');
  });
  after(() => api.close());

  it('health check reaches the database without signing in', async () => {
    const res = await api.get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
  });

  it('rejects bad parameters before touching the database', async () => {
    for (const path of [
      '/api/me/sections',
      '/api/me/sections?term=abc',
      '/api/me/sections?term=-1',
      '/api/me/sections?term=1;DROP',
      '/api/me/schedule?date=2026-02-30',
      '/api/me/schedule?date=tomorrow',
    ]) {
      const res = await api.get(path);
      assert.equal(res.status, 400, path);
      assert.equal((await res.json()).code, 'BAD_REQUEST', path);
    }
  });

  it('hides database errors from the client but logs them', async () => {
    const res = await api.get('/api/terms');
    assert.equal(res.status, 500);
    const body = await res.text();
    assert.deepEqual(JSON.parse(body), { code: 'INTERNAL', message: 'Something went wrong' });
    assert.ok(!body.includes('secret'), 'internal details leaked');
    assert.equal(api.logged.length, 1);
  });

  it('answers unknown endpoints with JSON 404', async () => {
    const res = await api.get('/api/nope');
    assert.equal(res.status, 404);
    assert.equal((await res.json()).code, 'NOT_FOUND');
  });

  it('rejects malformed JSON bodies with 400', async () => {
    const res = await api.get('/api/me', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{oops',
    });
    assert.equal(res.status, 400);
  });

  it('sends security headers and forbids caching student data', async () => {
    const res = await api.get('/api/health');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
  });
});

describe('API sign-in and roles', () => {
  it('returns 401 when the user does not exist', async () => {
    const api = await start('nobody@example.edu');
    const res = await api.get('/api/me');
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'UNAUTHENTICATED');
    await api.close();
  });

  it('keeps professors out of student-only endpoints', async () => {
    const api = await start('prof@example.edu');
    const res = await api.get('/api/me/sections?term=2');
    assert.equal(res.status, 403);
    await api.close();
  });
});
