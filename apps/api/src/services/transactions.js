'use strict';
/**
 * LMS transactions (Node.js + mysql2/promise)
 *
 *   npm i mysql2
 *
 * Conventions used throughout:
 *  - Every multi-statement write runs inside withTransaction() (BEGIN/COMMIT/ROLLBACK,
 *    automatic retry on deadlock / lock-wait timeout).
 *  - Concurrency is controlled with pessimistic row locks (SELECT ... FOR UPDATE).
 *    For a student's work, the lock is taken on their `enrollment` row first, so two
 *    requests from the same student (double-click, two tabs) are serialized and
 *    can't create duplicate attempts or blow past max_attempts.
 *  - Locks are always acquired in the same order (enrollment -> assignment -> submission)
 *    to avoid deadlocks.
 *  - Anything that is NOT the database (object storage) is kept OUTSIDE the transaction
 *    and handled with compensation (delete the object if the DB write fails).
 *  - All queries are parameterized.
 *
 * SECURITY CONTRACT (read before wiring routes):
 *  - Every function takes a studentId / professorId. Those MUST come from the verified
 *    session/JWT in your auth middleware, NEVER from the request body, query or URL.
 *    These functions enforce "is this person enrolled / teaching this section" but
 *    they cannot tell whether the caller is really who they claim to be.
 *  - Never send raw database errors to clients. Run every caught error through
 *    toHttpError() and send only what it returns; log the original server-side.
 *  - Files are only ever served through getAttachmentForDownload() + a short-lived
 *    signed URL / streamed response with `Content-Disposition: attachment` and
 *    `X-Content-Type-Options: nosniff`, ideally from a separate cookieless domain.
 */

const crypto = require('node:crypto');
const mysql = require('mysql2/promise');

for (const name of ['DB_HOST', 'DB_USER', 'DB_PASSWORD']) {
  if (!process.env[name]) throw new Error(`Missing required environment variable ${name}`);
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'lms',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE || 20),
  queueLimit: 200, // fail fast under overload instead of queueing forever
  connectTimeout: 10000,
  charset: 'UTF8MB4_0900_AI_CI', // must match the database collation
  timezone: 'Z', // JS Date <-> UTC
  decimalNumbers: true, // DECIMAL columns come back as numbers, not strings
  // TLS to the database. Set DB_SSL=true in any non-local environment.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true, ca: process.env.DB_SSL_CA || undefined } : undefined,
});

// Make the SESSION time zone UTC too, so TIMESTAMP columns, DEFAULT CURRENT_TIMESTAMP and
// UTC_TIMESTAMP() agree. (The `timezone` option above only affects JS-side conversion.)
pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

// ---------------------------------------------------------------------------
// Config + helpers
// ---------------------------------------------------------------------------
const LIMITS = {
  // Per-file cap. Whole file is buffered in memory today, so keep this modest until you
  // move to streaming uploads; raise via env once you have.
  MAX_FILE_BYTES: Number(process.env.MAX_FILE_BYTES || 25 * 1024 * 1024),
  MAX_FILES_PER_ATTEMPT: 20,
  MAX_TEXT_ANSWER_CHARS: 200000,
  MAX_COMMENT_CHARS: 5000,
  MAX_FEEDBACK_CHARS: 10000,
  MAX_GRADES_PER_BATCH: 2000,
};

// If true (default), a student cannot submit while a file is still 'pending' virus-scan.
// This REQUIRES a scanner worker that moves scan_status to clean/infected/failed.
// Until that worker exists, set REQUIRE_SCAN=false in dev or nobody can ever submit.
const REQUIRE_SCAN = process.env.REQUIRE_SCAN !== 'false';

class AppError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/**
 * Maps any thrown error to a safe { status, code, message } for the HTTP response.
 * AppErrors are ours and safe to show. Known MySQL conflicts get a generic message.
 * Everything else is a 500 with NO internal detail.
 */
function toHttpError(err) {
  if (err instanceof AppError) return { status: err.status, code: err.code, message: err.message };
  if (err && err.code === 'ER_DUP_ENTRY') {
    return { status: 409, code: 'CONFLICT', message: 'That change conflicts with existing data' };
  }
  if (err && (err.errno === 1213 || err.errno === 1205)) {
    return { status: 503, code: 'BUSY', message: 'The system is busy; please try again' };
  }
  return { status: 500, code: 'INTERNAL', message: 'Something went wrong' };
}

/** Display-only filename: strips paths, control chars and bidi-override tricks. */
function sanitizeFilename(name) {
  let s = String(name ?? '').normalize('NFC');
  s = s.split(/[\\/]/).pop(); // drop any directory part
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control characters is the point
  s = s.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''); // control + bidi
  s = s.replace(/^\.+/, '').trim(); // no leading dots
  if (!s) s = 'file';
  if (s.length > 255) {
    // keep the extension when truncating
    const dot = s.lastIndexOf('.');
    const ext = dot > 0 && s.length - dot <= 20 ? s.slice(dot) : '';
    s = s.slice(0, 255 - ext.length) + ext;
  }
  return s;
}

const isId = (v) => Number.isInteger(v) && v > 0;
function requireId(v, label) {
  if (!isId(v)) throw new AppError('BAD_REQUEST', `${label} must be a positive integer`, 400);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RETRYABLE = new Set([1213 /* deadlock */, 1205 /* lock wait timeout */]);

/** Runs fn(conn) in a transaction. Commits on success, rolls back on any error. */
async function withTransaction(fn, { retries = 3 } = {}) {
  for (let attempt = 1; ; attempt++) {
    const conn = await pool.getConnection();
    try {
      await conn.query("SET time_zone = '+00:00'"); // certain, even if the pool event raced
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      try {
        await conn.rollback();
      } catch (_) {
        /* connection may be dead */
      }
      if (RETRYABLE.has(err.errno) && attempt < retries) {
        await sleep(50 * 2 ** attempt + Math.random() * 50);
        continue;
      }
      throw err;
    } finally {
      conn.release();
    }
  }
}

/**
 * Pluggable object-storage adapter (S3, Azure Blob, GCS, local disk in dev).
 * Must implement: put(key, buffer, mimeType) and remove(key).
 */
let storage = {
  async put() {
    throw new Error('Configure storage with setStorage()');
  },
  async remove() {},
};
function setStorage(adapter) {
  storage = adapter;
}

/**
 * Loads everything needed to act as a student on an assignment, taking locks in a
 * fixed order. Must be called inside a transaction.
 */
async function loadStudentContext(conn, studentId, assignmentId) {
  const [pre] = await conn.execute('SELECT crn FROM assignment WHERE assignment_id = ?', [assignmentId]);
  if (!pre.length) throw new AppError('NOT_FOUND', 'Assignment not found', 404);
  const crn = pre[0].crn;

  // 1) lock the student's enrollment row (serializes this student's activity)
  const [enr] = await conn.execute(`SELECT status FROM enrollment WHERE student_id = ? AND crn = ? FOR UPDATE`, [
    studentId,
    crn,
  ]);
  if (!enr.length || enr[0].status !== 'enrolled') {
    throw new AppError('NOT_ENROLLED', 'You are not enrolled in this course section', 403);
  }

  // 2) share-lock the assignment so a professor can't change attempt rules mid-transaction
  // (availability is compared inside MySQL, in UTC, so server clock/time zone can't skew it)
  const [asg] = await conn.execute(
    `SELECT *, (posted_at <= UTC_TIMESTAMP()) AS is_posted
       FROM assignment WHERE assignment_id = ? FOR SHARE`,
    [assignmentId],
  );
  const assignment = asg[0];
  if (!assignment.is_posted) {
    throw new AppError('NOT_POSTED', 'Assignment is not available yet', 403);
  }
  return assignment;
}

/**
 * Returns the student's open draft for this assignment, or creates the next attempt
 * if the professor's attempt rules allow one. Must be called after loadStudentContext.
 */
async function getOrCreateDraft(conn, assignment, studentId) {
  const [drafts] = await conn.execute(
    `SELECT * FROM submission
      WHERE assignment_id = ? AND student_id = ? AND status = 'draft' FOR UPDATE`,
    [assignment.assignment_id, studentId],
  );
  if (drafts.length) return drafts[0];

  const [[prior]] = await conn.execute(
    `SELECT COUNT(*) AS used, COALESCE(MAX(attempt_number), 0) AS last
       FROM submission
      WHERE assignment_id = ? AND student_id = ? AND status = 'submitted' FOR UPDATE`,
    [assignment.assignment_id, studentId],
  );

  if (prior.used >= 1) {
    if (!assignment.allow_multiple_attempts) {
      throw new AppError('NO_MORE_ATTEMPTS', 'This assignment allows only one attempt', 409);
    }
    // max_attempts NULL = unlimited
    if (assignment.max_attempts !== null && prior.used >= assignment.max_attempts) {
      throw new AppError('NO_MORE_ATTEMPTS', `All ${assignment.max_attempts} attempts have been used`, 409);
    }
  }

  const attemptNumber = prior.last + 1;
  const [res] = await conn.execute(
    `INSERT INTO submission (assignment_id, student_id, attempt_number, status)
     VALUES (?, ?, ?, 'draft')`,
    [assignment.assignment_id, studentId, attemptNumber],
  );
  return {
    submission_id: res.insertId,
    assignment_id: assignment.assignment_id,
    student_id: studentId,
    attempt_number: attemptNumber,
    status: 'draft',
  };
}

// ---------------------------------------------------------------------------
// 1) FILE UPLOAD
//    Order of operations (prevents orphaned DB rows AND dangling files):
//      a. validate + hash the file (no DB)
//      b. write bytes to object storage under a unique key (no DB)
//      c. DB transaction: lock -> validate rules -> insert attachment metadata
//      d. if (c) fails for any reason, delete the object (compensation)
//    A periodic cleanup job should also delete storage objects with no matching row,
//    covering the case where the process dies between (b) and (d).
//
//    `file` = { originalname, mimetype, buffer }   (e.g. from multer memoryStorage;
//    for very large files, switch to streaming + multipart upload and hash on the fly)
// ---------------------------------------------------------------------------
async function uploadAttachment(studentId, assignmentId, file) {
  // a) pre-validation
  requireId(studentId, 'studentId');
  requireId(assignmentId, 'assignmentId');
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new AppError('EMPTY_FILE', 'File is empty');
  }
  if (file.buffer.length > LIMITS.MAX_FILE_BYTES) {
    throw new AppError('FILE_TOO_LARGE', 'File exceeds the size limit', 413);
  }
  const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
  // Never trust the user's filename for storage paths; keep it only as display metadata.
  const storageKey = `submissions/${assignmentId}/${studentId}/${crypto.randomUUID()}`;
  const originalFilename = sanitizeFilename(file.originalname);
  // The client-supplied MIME type is UNTRUSTED metadata. It is stored for display only and
  // must never decide how a file is served (see header). For inline previews, sniff the
  // real type server-side (e.g. the `file-type` package) before trusting it.
  const mimeType = String(file.mimetype || 'application/octet-stream').slice(0, 127);

  // b) store the bytes
  await storage.put(storageKey, file.buffer, mimeType);

  try {
    // c) record metadata atomically with the draft/attempt logic
    return await withTransaction(async (conn) => {
      const assignment = await loadStudentContext(conn, studentId, assignmentId);
      if (!assignment.allow_attachments) {
        throw new AppError('ATTACHMENTS_DISABLED', 'This assignment does not accept file attachments', 403);
      }
      const draft = await getOrCreateDraft(conn, assignment, studentId);

      const [[{ n }]] = await conn.execute('SELECT COUNT(*) AS n FROM submission_attachment WHERE submission_id = ?', [
        draft.submission_id,
      ]);
      if (n >= LIMITS.MAX_FILES_PER_ATTEMPT) {
        throw new AppError('TOO_MANY_FILES', `A maximum of ${LIMITS.MAX_FILES_PER_ATTEMPT} files is allowed`, 409);
      }

      const [res] = await conn.execute(
        `INSERT INTO submission_attachment
           (submission_id, original_filename, storage_key, mime_type, size_bytes, sha256, scan_status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [draft.submission_id, originalFilename, storageKey, mimeType, file.buffer.length, sha256],
      );

      return {
        attachmentId: res.insertId,
        submissionId: draft.submission_id,
        attemptNumber: draft.attempt_number,
        scanStatus: 'pending', // a worker should scan the object and update scan_status
      };
    });
  } catch (err) {
    // d) compensation
    await storage.remove(storageKey).catch(() => {});
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 2) REMOVE AN ATTACHMENT FROM A DRAFT (before final submit)
//    Row is deleted in the transaction; the storage object is deleted AFTER commit
//    (if that fails, the cleanup job catches the orphan -- safer than the reverse).
// ---------------------------------------------------------------------------
async function removeAttachment(studentId, attachmentId) {
  requireId(studentId, 'studentId');
  requireId(attachmentId, 'attachmentId');
  const storageKey = await withTransaction(async (conn) => {
    const [rows] = await conn.execute(
      `SELECT att.storage_key, s.assignment_id, s.status
         FROM submission_attachment att
         JOIN submission s ON s.submission_id = att.submission_id
        WHERE att.attachment_id = ? AND s.student_id = ?`,
      [attachmentId, studentId],
    );
    if (!rows.length) throw new AppError('NOT_FOUND', 'Attachment not found', 404);

    await loadStudentContext(conn, studentId, rows[0].assignment_id);

    // re-read under lock: the submission may have been finalized in the meantime
    const [locked] = await conn.execute(
      `SELECT s.status, att.storage_key
         FROM submission_attachment att
         JOIN submission s ON s.submission_id = att.submission_id
        WHERE att.attachment_id = ? AND s.student_id = ? FOR UPDATE`,
      [attachmentId, studentId],
    );
    if (!locked.length) throw new AppError('NOT_FOUND', 'Attachment not found', 404);
    if (locked[0].status !== 'draft') {
      throw new AppError('LOCKED', 'Submitted work cannot be changed', 409);
    }
    await conn.execute('DELETE FROM submission_attachment WHERE attachment_id = ?', [attachmentId]);
    return locked[0].storage_key;
  });
  await storage.remove(storageKey).catch(() => {});
}

// ---------------------------------------------------------------------------
// 3) SUBMIT AN ASSIGNMENT
//    Finalizes the student's current draft (creating the attempt first if the student
//    is submitting text only). Enforces the professor's attempt rules:
//      allow_multiple_attempts = FALSE         -> exactly 1 attempt
//      allow_multiple_attempts = TRUE, max NULL -> unlimited
//      allow_multiple_attempts = TRUE, max N    -> up to N
// ---------------------------------------------------------------------------
async function submitAssignment(studentId, assignmentId, { textAnswer = null, studentComment = null } = {}) {
  requireId(studentId, 'studentId');
  requireId(assignmentId, 'assignmentId');
  for (const [label, v, max] of [
    ['textAnswer', textAnswer, LIMITS.MAX_TEXT_ANSWER_CHARS],
    ['studentComment', studentComment, LIMITS.MAX_COMMENT_CHARS],
  ]) {
    if (v !== null && v !== undefined) {
      if (typeof v !== 'string') throw new AppError('BAD_REQUEST', `${label} must be text`);
      if (v.length > max) throw new AppError('TOO_LONG', `${label} is limited to ${max} characters`, 413);
    }
  }
  studentComment = studentComment?.trim() ? studentComment : null;

  return withTransaction(async (conn) => {
    const assignment = await loadStudentContext(conn, studentId, assignmentId);
    const draft = await getOrCreateDraft(conn, assignment, studentId);

    const text = textAnswer?.trim() ? textAnswer : null;
    if (text && !assignment.allow_text_answer) {
      throw new AppError('TEXT_DISABLED', 'This assignment does not accept a typed answer', 403);
    }

    const [atts] = await conn.execute(
      `SELECT scan_status FROM submission_attachment WHERE submission_id = ? FOR UPDATE`,
      [draft.submission_id],
    );

    if (!text && atts.length === 0) {
      throw new AppError('EMPTY_SUBMISSION', 'Add a text answer or at least one file before submitting');
    }
    if (atts.some((a) => a.scan_status === 'infected' || a.scan_status === 'failed')) {
      throw new AppError('BAD_ATTACHMENT', 'Remove the flagged file(s) before submitting', 409);
    }
    if (REQUIRE_SCAN && atts.some((a) => a.scan_status === 'pending')) {
      throw new AppError('SCAN_PENDING', 'Files are still being scanned; try again in a moment', 409);
    }

    // finalize: all-or-nothing flip from draft -> submitted
    const [upd] = await conn.execute(
      `UPDATE submission
          SET status = 'submitted',
              text_answer = ?,
              student_comment = ?,
              submitted_at = UTC_TIMESTAMP(),
              is_late = (UTC_TIMESTAMP() > ?)
        WHERE submission_id = ? AND status = 'draft'`,
      [text, studentComment, assignment.due_at, draft.submission_id],
    );
    if (upd.affectedRows !== 1) {
      throw new AppError('CONFLICT', 'Submission was already finalized', 409);
    }

    const [[row]] = await conn.execute('SELECT is_late FROM submission WHERE submission_id = ?', [draft.submission_id]);
    return {
      submissionId: draft.submission_id,
      attemptNumber: draft.attempt_number,
      isLate: !!row.is_late,
      attemptsRemaining: !assignment.allow_multiple_attempts
        ? 0
        : assignment.max_attempts === null
          ? null // unlimited
          : assignment.max_attempts - draft.attempt_number,
    };
  });
}

// ---------------------------------------------------------------------------
// 4) BULK GRADING
//    One transaction for the whole batch: either every grade in the grid/CSV is saved
//    or none are, and the grade_batch row makes the action auditable / reversible.
//    grades = [{ studentId, score, status?, feedback? }, ...]
//    Uses UPSERT so re-grading is safe. Each grade points at the student's latest
//    submitted attempt (change the query if your policy is "highest score counts").
// ---------------------------------------------------------------------------
async function bulkGrade(professorId, assignmentId, grades, { source = 'ui_grid', release = false } = {}) {
  requireId(professorId, 'professorId');
  requireId(assignmentId, 'assignmentId');
  if (!['ui_grid', 'csv_import', 'api'].includes(source)) {
    throw new AppError('BAD_REQUEST', 'Invalid batch source');
  }
  if (!Array.isArray(grades) || grades.length === 0) {
    throw new AppError('EMPTY_BATCH', 'No grades provided');
  }
  if (grades.length > LIMITS.MAX_GRADES_PER_BATCH) {
    throw new AppError('BATCH_TOO_LARGE', `A batch is limited to ${LIMITS.MAX_GRADES_PER_BATCH} grades`, 413);
  }
  // Shape checks that need no database. NaN/Infinity pass a naive `typeof === 'number'`
  // test and would slip past range checks, so numbers must be finite.
  const seen = new Set();
  for (const g of grades) {
    if (!g || !isId(g.studentId)) {
      throw new AppError('BAD_REQUEST', 'Every grade needs a valid studentId', 422);
    }
    if (seen.has(g.studentId)) {
      throw new AppError('DUPLICATE_STUDENT', `Student ${g.studentId} appears more than once`, 422);
    }
    seen.add(g.studentId);
    if (g.feedback != null && (typeof g.feedback !== 'string' || g.feedback.length > LIMITS.MAX_FEEDBACK_CHARS)) {
      throw new AppError(
        'BAD_FEEDBACK',
        `Feedback for student ${g.studentId} must be text up to ${LIMITS.MAX_FEEDBACK_CHARS} characters`,
        422,
      );
    }
    if (
      g.score != null &&
      (typeof g.score !== 'number' || !Number.isFinite(g.score) || Math.round(g.score * 100) / 100 !== g.score)
    ) {
      throw new AppError('BAD_SCORE', `Score for student ${g.studentId} must be a number with at most 2 decimals`, 422);
    }
  }

  return withTransaction(async (conn) => {
    // authorization: professor must teach the section this assignment belongs to
    const [asg] = await conn.execute(
      `SELECT a.assignment_id, a.crn, a.max_points
         FROM assignment a
         JOIN section_instructor si ON si.crn = a.crn AND si.professor_id = ?
        WHERE a.assignment_id = ? FOR SHARE`,
      [professorId, assignmentId],
    );
    if (!asg.length) throw new AppError('FORBIDDEN', 'You do not teach this course section', 403);
    const { crn, max_points: maxPoints } = asg[0];

    // all students in the batch must be enrolled in that section
    const ids = [...new Set(grades.map((g) => g.studentId))].sort((a, b) => a - b);
    const [enrolled] = await conn.query(
      `SELECT student_id FROM enrollment
        WHERE crn = ? AND status IN ('enrolled','completed') AND student_id IN (?)`,
      [crn, ids],
    );
    const enrolledSet = new Set(enrolled.map((r) => r.student_id));
    const notEnrolled = ids.filter((id) => !enrolledSet.has(id));
    if (notEnrolled.length) {
      throw new AppError('NOT_ENROLLED', `Students not enrolled in this section: ${notEnrolled.join(', ')}`, 422);
    }

    // validate every row up front so we fail the whole batch with a useful message
    for (const g of grades) {
      const status = g.status || 'graded';
      if (!['graded', 'excused', 'missing', 'incomplete'].includes(status)) {
        throw new AppError('BAD_STATUS', `Invalid status for student ${g.studentId}`, 422);
      }
      if (status === 'graded') {
        if (typeof g.score !== 'number' || !Number.isFinite(g.score) || g.score < 0 || g.score > maxPoints) {
          throw new AppError('BAD_SCORE', `Score for student ${g.studentId} must be between 0 and ${maxPoints}`, 422);
        }
      }
    }

    const [batch] = await conn.execute(
      'INSERT INTO grade_batch (assignment_id, professor_id, source) VALUES (?, ?, ?)',
      [assignmentId, professorId, source],
    );

    // latest submitted attempt per student
    const [subs] = await conn.query(
      `SELECT s.student_id, s.submission_id
         FROM submission s
         JOIN (SELECT student_id, MAX(attempt_number) AS a
                 FROM submission
                WHERE assignment_id = ? AND status = 'submitted' AND student_id IN (?)
                GROUP BY student_id) m
           ON m.student_id = s.student_id AND m.a = s.attempt_number
        WHERE s.assignment_id = ?`,
      [assignmentId, ids, assignmentId],
    );
    const latest = new Map(subs.map((r) => [r.student_id, r.submission_id]));

    // Snapshot whatever is about to be overwritten, in the same transaction, so every
    // grade change is traceable (who/what/when) and a bad batch can be reverted.
    await conn.query(
      `INSERT INTO grade_history
         (grade_id, assignment_id, student_id, old_score, old_status, old_feedback,
          old_released, old_graded_by, old_graded_at, replaced_by_batch_id)
       SELECT grade_id, assignment_id, student_id, score, status, overall_feedback,
              released_to_student, graded_by, graded_at, ?
         FROM grade
        WHERE assignment_id = ? AND student_id IN (?)`,
      [batch.insertId, assignmentId, ids],
    );

    // sorted insert order => consistent lock order => no deadlocks between two graders
    const rows = [...grades]
      .sort((a, b) => a.studentId - b.studentId)
      .map((g) => [
        assignmentId,
        g.studentId,
        latest.get(g.studentId) ?? null,
        (g.status || 'graded') === 'graded' ? g.score : null,
        g.status || 'graded',
        g.feedback ?? null,
        professorId,
        batch.insertId,
        release ? 1 : 0,
      ]);

    await conn.query(
      `INSERT INTO grade
         (assignment_id, student_id, submission_id, score, status,
          overall_feedback, graded_by, batch_id, released_to_student)
       VALUES ?
       ON DUPLICATE KEY UPDATE
         submission_id = VALUES(submission_id),
         score = VALUES(score),
         status = VALUES(status),
         overall_feedback = COALESCE(VALUES(overall_feedback), overall_feedback),
         graded_by = VALUES(graded_by),
         batch_id = VALUES(batch_id),
         -- never silently HIDE a grade the student could already see
         released_to_student = GREATEST(released_to_student, VALUES(released_to_student))`,
      [rows],
    );

    return { batchId: batch.insertId, gradesSaved: rows.length };
  });
}

// ---------------------------------------------------------------------------
// 5) RELEASE GRADES (draft -> visible to students) for a whole assignment
// ---------------------------------------------------------------------------
async function releaseGrades(professorId, assignmentId) {
  requireId(professorId, 'professorId');
  requireId(assignmentId, 'assignmentId');
  return withTransaction(async (conn) => {
    const [ok] = await conn.execute(
      `SELECT 1 FROM assignment a
         JOIN section_instructor si ON si.crn = a.crn AND si.professor_id = ?
        WHERE a.assignment_id = ?`,
      [professorId, assignmentId],
    );
    if (!ok.length) throw new AppError('FORBIDDEN', 'You do not teach this course section', 403);

    const [res] = await conn.execute(
      `UPDATE grade SET released_to_student = TRUE
        WHERE assignment_id = ? AND (score IS NOT NULL OR status <> 'graded')`,
      [assignmentId],
    );
    return { released: res.affectedRows };
  });
}

// ---------------------------------------------------------------------------
// 6) ENROLL IN A SECTION
//    Classic race: two students grab the last seat at the same time. Locking the
//    section row serializes the capacity check + insert.
//    (Prerequisite / restriction checks belong here too -- run them inside this
//    transaction against course_requisite / section_restriction before inserting.)
// ---------------------------------------------------------------------------
async function enrollInSection(studentId, crn) {
  requireId(studentId, 'studentId');
  if (typeof crn !== 'string' || !/^\d{5}$/.test(crn)) {
    throw new AppError('BAD_REQUEST', 'crn must be a 5-digit string', 400);
  }
  return withTransaction(async (conn) => {
    const [sec] = await conn.execute(
      `SELECT s.enrollment_max, (t.end_date < UTC_DATE()) AS term_over
         FROM section s JOIN term t ON t.term_id = s.term_id
        WHERE s.crn = ? FOR UPDATE`,
      [crn],
    );
    if (!sec.length) throw new AppError('NOT_FOUND', 'Section not found', 404);
    if (sec[0].term_over) throw new AppError('TERM_OVER', 'This term has ended', 409);

    const [stu] = await conn.execute(`SELECT enrollment_status FROM student WHERE student_id = ?`, [studentId]);
    if (!stu.length || stu[0].enrollment_status !== 'active') {
      throw new AppError('NOT_ACTIVE', 'Only active students can enroll', 403);
    }

    const [existing] = await conn.execute('SELECT status FROM enrollment WHERE student_id = ? AND crn = ? FOR UPDATE', [
      studentId,
      crn,
    ]);
    if (existing.length && ['enrolled', 'waitlisted'].includes(existing[0].status)) {
      throw new AppError('ALREADY_ENROLLED', 'Already enrolled or waitlisted', 409);
    }

    const [[{ taken }]] = await conn.execute(
      `SELECT COUNT(*) AS taken FROM enrollment WHERE crn = ? AND status = 'enrolled'`,
      [crn],
    );
    const status = taken < sec[0].enrollment_max ? 'enrolled' : 'waitlisted';

    if (existing.length) {
      await conn.execute(
        'UPDATE enrollment SET status = ?, enrolled_at = UTC_TIMESTAMP() WHERE student_id = ? AND crn = ?',
        [status, studentId, crn],
      );
    } else {
      await conn.execute('INSERT INTO enrollment (student_id, crn, status) VALUES (?, ?, ?)', [studentId, crn, status]);
    }
    return { crn, status };
  });
}

// ---------------------------------------------------------------------------
// 7) AUTHORIZE A FILE DOWNLOAD
//    The ONLY way a stored file should ever be reached. Returns what the route needs to
//    stream the object or mint a short-lived signed URL; it never returns a public URL.
//    user = { id, role } from the verified session.
//      student   -> only their own files
//      professor -> files for sections they teach
//      admin     -> any
//    Unauthorized callers get 404 (not 403) so attachment IDs can't be probed.
// ---------------------------------------------------------------------------
async function getAttachmentForDownload(user, attachmentId) {
  if (!user || !isId(user.id) || !['student', 'professor', 'admin'].includes(user.role)) {
    throw new AppError('UNAUTHENTICATED', 'Sign in required', 401);
  }
  requireId(attachmentId, 'attachmentId');

  const [rows] = await pool.execute(
    `SELECT att.storage_key, att.original_filename, att.mime_type, att.size_bytes,
            att.scan_status, sub.student_id, a.crn
       FROM submission_attachment att
       JOIN submission sub ON sub.submission_id = att.submission_id
       JOIN assignment a   ON a.assignment_id = sub.assignment_id
      WHERE att.attachment_id = ?`,
    [attachmentId],
  );
  const f = rows[0];
  const notFound = new AppError('NOT_FOUND', 'Attachment not found', 404);
  if (!f) throw notFound;

  let allowed = user.role === 'admin';
  if (user.role === 'student') allowed = f.student_id === user.id;
  if (user.role === 'professor') {
    const [t] = await pool.execute('SELECT 1 FROM section_instructor WHERE crn = ? AND professor_id = ?', [
      f.crn,
      user.id,
    ]);
    allowed = t.length > 0;
  }
  if (!allowed) throw notFound;

  if (f.scan_status === 'infected' || f.scan_status === 'failed') {
    throw new AppError('BLOCKED', 'This file failed its security scan', 403);
  }
  if (f.scan_status === 'pending' && REQUIRE_SCAN) {
    throw new AppError('SCAN_PENDING', 'This file is still being scanned', 409);
  }
  return {
    storageKey: f.storage_key,
    filename: f.original_filename, // already sanitized at upload; still send via Content-Disposition
    mimeType: f.mime_type, // untrusted: serve as attachment + nosniff regardless
    sizeBytes: f.size_bytes,
  };
}

/** Call on SIGTERM/SIGINT so in-flight transactions finish and connections close cleanly. */
async function closePool() {
  await pool.end();
}

module.exports = {
  AppError,
  toHttpError,
  sanitizeFilename,
  setStorage,
  withTransaction,
  uploadAttachment,
  removeAttachment,
  submitAssignment,
  bulkGrade,
  releaseGrades,
  enrollInSection,
  getAttachmentForDownload,
  closePool,
  pool, // for read-only GET queries in route handlers (UTC session is set on every connection)
};
