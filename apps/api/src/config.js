// @ts-check
'use strict';

/**
 * Reads and checks configuration once at startup, so a bad setting fails loudly instead of
 * causing confusing errors later. Database settings are read by services/transactions.js.
 * @param {NodeJS.ProcessEnv} env
 */
function loadConfig(env = process.env) {
  const authMode = env.AUTH_MODE ?? 'dev';
  if (authMode !== 'dev') {
    throw new Error(`AUTH_MODE=${authMode} is not supported yet. Only "dev" exists until real sign-in is built.`);
  }
  if (env.NODE_ENV === 'production') {
    throw new Error('AUTH_MODE=dev signs every request in as a demo user. It must never run in production.');
  }
  const port = Number(env.PORT ?? 4000);
  if (!Number.isInteger(port) || port <= 0) throw new Error(`PORT must be a port number, got "${env.PORT}"`);
  return { port, devUserEmail: env.DEV_USER_EMAIL ?? 'jellis@example.edu' };
}

module.exports = { loadConfig };
