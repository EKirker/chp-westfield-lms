// @ts-check
'use strict';
const { select } = require('../queries/db');
const { AppError } = require('./errors');

/**
 * @typedef {{ id: number, role: 'student' | 'professor' | 'admin' }} AuthUser
 * @typedef {import('express').Request & { user?: AuthUser }} AuthedRequest
 * @typedef {Pick<import('mysql2/promise').Pool, 'execute' | 'query'>} Db  the connection pool (or a test double)
 */

/**
 * DEVELOPMENT ONLY: signs every request in as one demo user, looked up by email.
 * Replace with real sign-in (university SSO or sessions) before anyone else uses the API.
 * config.js refuses to start this in production.
 * @param {Db} db
 * @param {string} email
 * @returns {import('express').RequestHandler}
 */
function devAuth(db, email) {
  return async (req, _res, next) => {
    const rows = await select(db, 'SELECT user_id, role FROM user_account WHERE email = ? AND is_active = TRUE', [
      email,
    ]);
    if (!rows.length) throw new AppError('UNAUTHENTICATED', 'Sign in required', 401);
    /** @type {AuthedRequest} */ (req).user = { id: rows[0].user_id, role: rows[0].role };
    next();
  };
}

/**
 * The signed-in user. Route handlers must take the user ID from here, never from the URL,
 * query string or body.
 * @param {import('express').Request} req
 * @returns {AuthUser}
 */
function currentUser(req) {
  const user = /** @type {AuthedRequest} */ (req).user;
  if (!user) throw new AppError('UNAUTHENTICATED', 'Sign in required', 401);
  return user;
}

/**
 * @param {...AuthUser['role']} roles
 * @returns {import('express').RequestHandler}
 */
function requireRole(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(currentUser(req).role)) throw new AppError('FORBIDDEN', 'You do not have access to this', 403);
    next();
  };
}

module.exports = { devAuth, currentUser, requireRole };
