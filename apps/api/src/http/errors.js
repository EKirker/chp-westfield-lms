// @ts-check
'use strict';

/** An error that is safe to show the user: a stable code, a plain message and an HTTP status. */
class AppError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number} [status]
   */
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/**
 * Maps any thrown error to a safe { status, code, message } for the HTTP response.
 * AppErrors are ours and safe to show. Known MySQL conflicts get a generic message.
 * Everything else is a 500 with NO internal detail (log the original server-side).
 * @param {any} err
 * @returns {{ status: number, code: string, message: string }}
 */
function toHttpError(err) {
  if (err instanceof AppError) return { status: err.status, code: err.code, message: err.message };
  if (err?.code === 'ER_DUP_ENTRY') {
    return { status: 409, code: 'CONFLICT', message: 'That change conflicts with existing data' };
  }
  if (err?.errno === 1213 || err?.errno === 1205) {
    return { status: 503, code: 'BUSY', message: 'The system is busy; please try again' };
  }
  // Malformed or oversized request bodies from express.json()
  if (err?.type === 'entity.parse.failed')
    return { status: 400, code: 'BAD_REQUEST', message: 'The request was not valid' };
  if (err?.type === 'entity.too.large') return { status: 413, code: 'TOO_LARGE', message: 'The request is too large' };
  return { status: 500, code: 'INTERNAL', message: 'Something went wrong' };
}

module.exports = { AppError, toHttpError };
