// Integration tests: the real API against a real MySQL database that has every migration and
// db/seeds/0001_demo_data.sql loaded. CI runs these against a MySQL container (.github/workflows/ci.yml).
// Locally: start the database (`npm run db:up`), set DB_* variables, then `npm run test:integration -w @lms/api`.
'use strict';
const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');

const haveDb = Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_PASSWORD);

describe('API against MySQL', { skip: haveDb ? false : 'set DB_HOST, DB_USER and DB_PASSWORD to run' }, () => {
  /** @type {import('../../src/services/transactions')} */
  let tx;
  let base;
  let server;
  const get = async (path) => {
    const res = await fetch(base + path);
    return { status: res.status, body: await res.json() };
  };
  const sql = (q, p = []) => tx.pool.query(q, p).then(([rows]) => rows);
  const sortedKeys = (o) => Object.keys(o).sort();

  before(async () => {
    tx = require('../../src/services/transactions');
    const { createApp } = require('../../src/app');
    const { devAuth } = require('../../src/http/auth');
    const app = createApp({ db: tx.pool, authenticate: devAuth(tx.pool, 'jellis@example.edu') });
    server = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    await new Promise((r) => server.close(r));
    await tx.closePool();
  });

  it('health check reaches the database', async () => {
    assert.deepEqual(await get('/health'), { status: 200, body: { ok: true } });
  });

  it('GET /me returns the signed-in user', async () => {
    const { status, body } = await get('/me');
    assert.equal(status, 200);
    assert.deepEqual(body, {
      userId: 1001,
      fullName: 'Jordan Ellis',
      email: 'jellis@example.edu',
      role: 'student',
      universityId: '00123456',
    });
  });

  it('GET /terms lists terms newest first with plain dates', async () => {
    const { body } = await get('/terms');
    assert.deepEqual(
      body.map((t) => [t.termId, t.name, t.startDate, t.endDate]),
      [
        [3, 'Spring 2027', '2027-01-25', '2027-05-14'],
        [2, 'Fall 2026', '2026-08-31', '2026-12-18'],
        [1, 'Spring 2026', '2026-01-26', '2026-05-15'],
      ],
    );
  });

  it('GET /me/sections returns the shape the web app expects', async () => {
    const { status, body } = await get('/me/sections?term=2');
    assert.equal(status, 200);
    assert.equal(body.length, 5);
    const csci = body.find((s) => s.crn === '20114');
    assert.deepEqual(sortedKeys(csci), [
      'assignmentsDueSoon',
      'courseNumber',
      'creditHours',
      'crn',
      'currentGrade',
      'instructionalMethod',
      'instructors',
      'meetings',
      'sectionNumber',
      'subjectCode',
      'termId',
      'title',
      'unreadAnnouncements',
    ]);
    assert.deepEqual(csci, {
      crn: '20114',
      subjectCode: 'CSCI',
      courseNumber: '241',
      title: 'Data Structures',
      creditHours: 4,
      sectionNumber: '01',
      termId: 2,
      instructionalMethod: 'in_person',
      instructors: [{ professorId: 2001, name: 'Dr. Maya Okafor', isPrimary: true }],
      meetings: ['M', 'W', 'F'].map((day) => ({ day, start: '09:00', end: '09:50', room: 'Science Hall 214' })),
      unreadAnnouncements: 2,
      assignmentsDueSoon: 1,
      currentGrade: { percent: 92.4, letter: 'A-' },
    });
    const biol = body.find((s) => s.crn === '20518');
    // meetings come in weekday order, then by time
    assert.deepEqual(
      biol.meetings.map((m) => m.day),
      ['M', 'W', 'F'],
    );
    assert.deepEqual(
      biol.meetings.find((m) => m.day === 'F'),
      { day: 'F', start: '13:00', end: '15:50', room: 'Science Hall Lab B' },
    );
    assert.equal(biol.assignmentsDueSoon, 2);
    assert.equal(biol.unreadAnnouncements, 3);
  });

  it('GET /me/sections handles future and unknown terms', async () => {
    const spring = (await get('/me/sections?term=3')).body;
    assert.equal(spring.length, 3);
    const phil = spring.find((s) => s.subjectCode === 'PHIL');
    assert.equal(phil.meetings[0].room, null);
    assert.equal(phil.currentGrade, null);
    assert.deepEqual(await get('/me/sections?term=999'), { status: 200, body: [] });
  });

  it('GET /me/profile computes GPA, credits and programs', async () => {
    const { body } = await get('/me/profile');
    assert.deepEqual(sortedKeys(body), [
      'academicStatus',
      'creditsEarned',
      'cumulativeGpa',
      'currentTerm',
      'enrollmentStatus',
      'memberSince',
      'programs',
      'user',
    ]);
    assert.equal(body.user.fullName, 'Jordan Ellis');
    assert.equal(body.academicStatus, 'sophomore');
    assert.equal(body.enrollmentStatus, 'active');
    assert.equal(body.memberSince, '2025-08-25');
    assert.equal(body.cumulativeGpa, 3.74);
    assert.equal(body.creditsEarned, 14);
    assert.deepEqual(
      body.programs.map((p) => [p.type, p.title, p.parentTitle, p.requiredCreditHours, p.declaredOn]),
      [
        ['major', 'Computer Science', null, 51, '2026-02-10'],
        ['concentration', 'Software Engineering', 'Computer Science', 15, '2026-09-02'],
        ['minor', 'Mathematics', null, 18, '2026-09-15'],
      ],
    );
    assert.ok(body.currentTerm && typeof body.currentTerm.courseCount === 'number');
  });

  it('GET /me/todos lists upcoming unsubmitted work, soonest first', async () => {
    const { body } = await get('/me/todos');
    assert.equal(body.length, 7);
    assert.deepEqual(body[0], {
      id: 'assignment-1',
      title: 'Linked List Lab',
      crn: '20114',
      courseLabel: 'CSCI 241',
      dueAt: body[0].dueAt,
      done: false,
    });
    assert.match(body[0].dueAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    const due = body.map((t) => t.dueAt);
    assert.deepEqual(due, [...due].sort());
  });

  it('GET /me/schedule returns that day’s classes in order', async () => {
    const friday = (await get('/me/schedule?date=2026-12-04')).body;
    assert.deepEqual(
      friday.map((e) => [e.subjectCode, e.start, e.end, e.room, e.instructor]),
      [
        ['CSCI', '09:00', '09:50', 'Science Hall 214', 'Dr. Maya Okafor'],
        ['ENGL', '11:00', '11:50', 'Library 301', 'Dr. Priya Raman'],
        ['BIOL', '13:00', '15:50', 'Science Hall Lab B', 'Dr. Elena Voss'],
      ],
    );
    const tuesday = (await get('/me/schedule?date=2026-12-01')).body;
    assert.deepEqual(
      tuesday.map((e) => e.subjectCode),
      ['MATH', 'PSYC'],
    );
    assert.deepEqual((await get('/me/schedule?date=2026-12-05')).body, []);
  });

  it('marking an announcement read lowers the unread count (migration 0002)', async () => {
    const [ann] = await sql('SELECT announcement_id FROM announcement WHERE crn = ? ORDER BY announcement_id LIMIT 1', [
      '20114',
    ]);
    await sql('INSERT INTO announcement_read (announcement_id, user_id) VALUES (?, ?)', [ann.announcement_id, 1001]);
    try {
      const csci = (await get('/me/sections?term=2')).body.find((s) => s.crn === '20114');
      assert.equal(csci.unreadAnnouncements, 1);
    } finally {
      await sql('DELETE FROM announcement_read WHERE user_id = ?', [1001]);
    }
  });

  it('transactions: submit, bulk-grade, re-grade with history, release', async () => {
    try {
      // Student submits the Linked List Lab (text only)
      const sub = await tx.submitAssignment(1001, 1, { textAnswer: 'My answer', studentComment: 'Thanks!' });
      assert.equal(sub.attemptNumber, 1);
      assert.equal(sub.isLate, false);
      assert.equal(sub.attemptsRemaining, 0);
      await assert.rejects(tx.submitAssignment(1001, 1, { textAnswer: 'again' }), { code: 'NO_MORE_ATTEMPTS' });

      const todos = (await get('/me/todos')).body;
      assert.ok(!todos.some((t) => t.id === 'assignment-1'), 'submitted work left the To-Do list');
      const csci = (await get('/me/sections?term=2')).body.find((s) => s.crn === '20114');
      assert.equal(csci.assignmentsDueSoon, 0);

      // Professor grades Problem Set 9, then corrects the grade
      const first = await tx.bulkGrade(2002, 2, [{ studentId: 1001, score: 45, feedback: 'Good work' }]);
      assert.equal(first.gradesSaved, 1);
      await tx.bulkGrade(2002, 2, [{ studentId: 1001, score: 47 }]);
      const history = await sql('SELECT old_score FROM grade_history WHERE assignment_id = 2 AND student_id = 1001');
      assert.deepEqual(
        history.map((h) => Number(h.old_score)),
        [45],
      );
      await assert.rejects(tx.bulkGrade(2001, 2, [{ studentId: 1001, score: 1 }]), { code: 'FORBIDDEN' });
      await assert.rejects(tx.bulkGrade(2002, 2, [{ studentId: 1001, score: 51 }]), { code: 'BAD_SCORE' });

      // Not visible to the student until released
      let math = (await get('/me/sections?term=2')).body.find((s) => s.crn === '20231');
      assert.deepEqual(math.currentGrade, { percent: 86.1, letter: 'B' });
      assert.equal((await tx.releaseGrades(2002, 2)).released, 1);
      math = (await get('/me/sections?term=2')).body.find((s) => s.crn === '20231');
      // (86.1 + 47) / (100 + 50) = 88.7%
      assert.deepEqual(math.currentGrade, { percent: 88.7, letter: 'B+' });
    } finally {
      await sql('DELETE FROM grade_history WHERE assignment_id = 2');
      await sql('DELETE FROM grade WHERE assignment_id = 2');
      await sql('DELETE FROM grade_batch WHERE assignment_id = 2');
      await sql('DELETE FROM submission WHERE assignment_id = 1 AND student_id = 1001');
    }
  });
});
