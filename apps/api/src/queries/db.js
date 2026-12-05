// @ts-check
'use strict';

/**
 * Runs a SELECT as a prepared statement and returns its rows.
 * Always pass user input as `params` (never build SQL strings from it).
 * @param {import('../http/auth').Db} db
 * @param {string} sql
 * @param {Array<string | number | boolean | null>} [params]
 * @returns {Promise<any[]>}
 */
async function select(db, sql, params = []) {
  const [rows] = await db.execute(sql, params);
  return /** @type {any[]} */ (rows);
}

/**
 * Like select, for `IN (?)` with an array parameter, which prepared statements can't expand.
 * mysql2 still escapes every value.
 * @param {import('../http/auth').Db} db
 * @param {string} sql
 * @param {unknown[]} params
 * @returns {Promise<any[]>}
 */
async function selectIn(db, sql, params) {
  const [rows] = await db.query(sql, params);
  return /** @type {any[]} */ (rows);
}

module.exports = { select, selectIn };
