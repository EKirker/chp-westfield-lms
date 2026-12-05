// @ts-check
'use strict';
const { AppError } = require('./errors');

/**
 * A positive whole number from the query string, or a 400 error.
 * @param {unknown} value
 * @param {string} name
 */
function intParam(value, name) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,8}$/.test(value)) {
    throw new AppError('BAD_REQUEST', `${name} must be a positive whole number`, 400);
  }
  return Number(value);
}

/**
 * A real calendar date written YYYY-MM-DD, or a 400 error.
 * @param {unknown} value
 * @param {string} name
 */
function dateParam(value, name) {
  const ok =
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
  if (!ok) throw new AppError('BAD_REQUEST', `${name} must be a date written YYYY-MM-DD`, 400);
  return /** @type {string} */ (value);
}

module.exports = { intParam, dateParam };
