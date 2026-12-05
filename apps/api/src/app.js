// @ts-check
'use strict';
const express = require('express');
const helmet = require('helmet').default;
const { rateLimit } = require('express-rate-limit');
const { toHttpError } = require('./http/errors');
const { studentRouter } = require('./routes/student');

/**
 * Builds the Express app. The database and the sign-in middleware are passed in, so tests can
 * swap them; server.js wires up the real ones.
 * @param {{ db: import('./http/auth').Db, authenticate: import('express').RequestHandler, log?: (err: unknown) => void }} deps
 */
function createApp({ db, authenticate, log = (err) => console.error(err) }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback'); // the Vite dev server proxies /api from localhost

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
  // Responses contain student records: browsers and proxies must not cache them.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Unauthenticated: lets deploy tooling and tests check the API can reach the database.
  app.get('/api/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ ok: true });
  });

  app.use('/api', authenticate, studentRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'No such endpoint' });
  });

  /** @type {import('express').ErrorRequestHandler} */
  const onError = (err, _req, res, _next) => {
    const e = toHttpError(err);
    if (e.status >= 500) log(err); // full detail stays in the server log
    res.status(e.status).json({ code: e.code, message: e.message });
  };
  app.use(onError);

  return app;
}

module.exports = { createApp };
