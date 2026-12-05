// @ts-check
'use strict';
const { AppError } = require('../http/errors');
const { select, selectIn } = require('./db');
const { gpaAndCredits, letterFor } = require('./grading');

/**
 * Read queries behind the student endpoints. Every function takes the signed-in student's ID
 * from the caller (never from the request) and returns exactly the shape declared in
 * packages/shared, so the web app's HTTP client and mock client are interchangeable.
 *
 * @typedef {import('../http/auth').Db} Db
 * @typedef {import('@lms/shared').User} User
 * @typedef {import('@lms/shared').Term} Term
 * @typedef {import('@lms/shared').CourseSection} CourseSection
 * @typedef {import('@lms/shared').Meeting} Meeting
 * @typedef {import('@lms/shared').StudentProfile} StudentProfile
 * @typedef {import('@lms/shared').TodoItem} TodoItem
 * @typedef {import('@lms/shared').ScheduleEntry} ScheduleEntry
 */

/** Statuses that mean "this student is (or was) in the section". */
const IN_SECTION = "('enrolled', 'completed')";

const JS_DAY_TO_CODE = ['U', 'M', 'T', 'W', 'R', 'F', 'S'];

/** YYYY-MM-DD for today in UTC. */
const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * The term containing the date, else the most recent one that has started, else the first.
 * Same rule as pickDefaultTerm in the web app.
 * @param {Term[]} terms newest first
 * @param {string} iso
 */
function pickTerm(terms, iso) {
  return (
    terms.find((t) => iso >= t.startDate && iso <= t.endDate) ??
    terms.find((t) => t.startDate <= iso) ??
    terms[terms.length - 1] ??
    null
  );
}

/**
 * @param {Db} db
 * @param {number} userId
 * @returns {Promise<User>}
 */
async function getUser(db, userId) {
  const rows = await select(
    db,
    `SELECT user_id AS userId, full_name AS fullName, email, role, university_id AS universityId
       FROM user_account WHERE user_id = ? AND is_active = TRUE`,
    [userId],
  );
  if (!rows.length) throw new AppError('NOT_FOUND', 'Account not found', 404);
  return rows[0];
}

/**
 * @param {Db} db
 * @returns {Promise<Term[]>} newest first
 */
async function getTerms(db) {
  const rows = await select(
    db,
    `SELECT term_id AS termId, name,
            DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate, DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate
       FROM term ORDER BY start_date DESC`,
  );
  return rows;
}

/**
 * @param {Db} db
 * @param {number} studentId
 * @param {number} termId
 * @returns {Promise<CourseSection[]>}
 */
async function getEnrolledSections(db, studentId, termId) {
  const rows = await select(
    db,
    `SELECT s.crn, c.subject_code AS subjectCode, c.course_number AS courseNumber, c.title,
            c.credit_hours AS creditHours, s.section_number AS sectionNumber, s.term_id AS termId,
            s.instructional_method AS instructionalMethod,
            (SELECT COUNT(*) FROM announcement a
               WHERE a.crn = s.crn AND a.posted_at <= UTC_TIMESTAMP()
                 AND NOT EXISTS (SELECT 1 FROM announcement_read ar
                                  WHERE ar.announcement_id = a.announcement_id AND ar.user_id = e.student_id)
            ) AS unreadAnnouncements,
            (SELECT COUNT(*) FROM assignment asg
               WHERE asg.crn = s.crn AND asg.posted_at <= UTC_TIMESTAMP()
                 AND asg.due_at BETWEEN UTC_TIMESTAMP() AND UTC_TIMESTAMP() + INTERVAL 7 DAY
                 AND NOT EXISTS (SELECT 1 FROM submission sub
                                  WHERE sub.assignment_id = asg.assignment_id AND sub.student_id = e.student_id
                                    AND sub.status = 'submitted')
            ) AS assignmentsDueSoon,
            (SELECT ROUND(100 * SUM(g.score) / NULLIF(SUM(asg.max_points), 0), 1)
               FROM grade g JOIN assignment asg ON asg.assignment_id = g.assignment_id
              WHERE asg.crn = s.crn AND g.student_id = e.student_id AND g.released_to_student = TRUE
                AND g.status = 'graded' AND g.score IS NOT NULL
            ) AS gradePercent
       FROM enrollment e
       JOIN section s ON s.crn = e.crn
       JOIN course c ON c.course_id = s.course_id
      WHERE e.student_id = ? AND s.term_id = ? AND e.status IN ${IN_SECTION}
      ORDER BY c.subject_code, c.course_number, s.section_number`,
    [studentId, termId],
  );
  if (!rows.length) return [];

  const crns = rows.map((/** @type {{ crn: string }} */ r) => r.crn);
  const [instructors, meetings] = await Promise.all([
    selectIn(
      db,
      `SELECT si.crn, si.professor_id AS professorId, ua.full_name AS name, si.is_primary AS isPrimary
         FROM section_instructor si JOIN user_account ua ON ua.user_id = si.professor_id
        WHERE si.crn IN (?) ORDER BY si.is_primary DESC, ua.full_name`,
      [crns],
    ),
    selectIn(
      db,
      `SELECT m.crn, m.day_of_week AS day,
              TIME_FORMAT(m.start_time, '%H:%i') AS \`start\`, TIME_FORMAT(m.end_time, '%H:%i') AS \`end\`,
              CASE WHEN r.room_id IS NULL THEN NULL ELSE CONCAT(r.building, ' ', r.room_number) END AS room
         FROM section_meeting m LEFT JOIN room r ON r.room_id = m.room_id
        WHERE m.crn IN (?) ORDER BY FIELD(m.day_of_week, 'M', 'T', 'W', 'R', 'F', 'S', 'U'), m.start_time`,
      [crns],
    ),
  ]);

  return rows.map((/** @type {any} */ r) => ({
    crn: r.crn,
    subjectCode: r.subjectCode,
    courseNumber: r.courseNumber,
    title: r.title,
    creditHours: Number(r.creditHours),
    sectionNumber: r.sectionNumber,
    termId: r.termId,
    instructionalMethod: r.instructionalMethod,
    instructors: instructors
      .filter((/** @type {any} */ i) => i.crn === r.crn)
      .map((/** @type {any} */ i) => ({ professorId: i.professorId, name: i.name, isPrimary: Boolean(i.isPrimary) })),
    meetings: meetings
      .filter((/** @type {any} */ m) => m.crn === r.crn)
      .map((/** @type {any} */ m) => ({ day: m.day, start: m.start, end: m.end, room: m.room })),
    unreadAnnouncements: Number(r.unreadAnnouncements),
    assignmentsDueSoon: Number(r.assignmentsDueSoon),
    currentGrade:
      r.gradePercent === null ? null : { percent: Number(r.gradePercent), letter: letterFor(Number(r.gradePercent)) },
  }));
}

/**
 * @param {Db} db
 * @param {number} studentId
 * @returns {Promise<StudentProfile>}
 */
async function getProfile(db, studentId) {
  const [students, programs, completed, terms] = await Promise.all([
    select(
      db,
      `SELECT st.academic_status AS academicStatus, st.enrollment_status AS enrollmentStatus,
              DATE_FORMAT(ua.created_at, '%Y-%m-%d') AS memberSince
         FROM student st JOIN user_account ua ON ua.user_id = st.student_id
        WHERE st.student_id = ?`,
      [studentId],
    ),
    select(
      db,
      `SELECT p.program_id AS programId, p.title, p.type, parent.title AS parentTitle,
              p.required_credit_hours AS requiredCreditHours, DATE_FORMAT(sp.declared_on, '%Y-%m-%d') AS declaredOn
         FROM student_program sp
         JOIN program p ON p.program_id = sp.program_id
         LEFT JOIN program parent ON parent.program_id = p.parent_program_id
        WHERE sp.student_id = ?
        ORDER BY FIELD(p.type, 'major', 'concentration', 'minor'), p.title`,
      [studentId],
    ),
    select(
      db,
      `SELECT e.final_grade AS finalGrade, c.credit_hours AS creditHours
         FROM enrollment e JOIN section s ON s.crn = e.crn JOIN course c ON c.course_id = s.course_id
        WHERE e.student_id = ? AND e.status = 'completed' AND e.final_grade IS NOT NULL`,
      [studentId],
    ),
    getTerms(db),
  ]);
  if (!students.length) throw new AppError('NOT_FOUND', 'Student record not found', 404);

  const term = pickTerm(terms, todayIso());
  let currentTerm = null;
  if (term) {
    const [load] = await select(
      db,
      `SELECT COUNT(*) AS courseCount, COALESCE(SUM(c.credit_hours), 0) AS creditHours
         FROM enrollment e JOIN section s ON s.crn = e.crn JOIN course c ON c.course_id = s.course_id
        WHERE e.student_id = ? AND s.term_id = ? AND e.status IN ${IN_SECTION}`,
      [studentId, term.termId],
    );
    currentTerm = {
      termId: term.termId,
      name: term.name,
      courseCount: Number(load.courseCount),
      creditHours: Number(load.creditHours),
    };
  }

  return {
    user: await getUser(db, studentId),
    academicStatus: students[0].academicStatus,
    enrollmentStatus: students[0].enrollmentStatus,
    memberSince: students[0].memberSince,
    programs: programs.map((/** @type {any} */ p) => ({ ...p, requiredCreditHours: Number(p.requiredCreditHours) })),
    currentTerm,
    ...gpaAndCredits(
      completed.map((/** @type {any} */ r) => ({ finalGrade: r.finalGrade, creditHours: Number(r.creditHours) })),
    ),
  };
}

/**
 * Upcoming, not-yet-submitted assignments in the student's current sections.
 * @param {Db} db
 * @param {number} studentId
 * @returns {Promise<TodoItem[]>}
 */
async function getTodos(db, studentId) {
  const rows = await select(
    db,
    `SELECT asg.assignment_id AS id, asg.title, s.crn,
            CONCAT(c.subject_code, ' ', c.course_number) AS courseLabel, asg.due_at AS dueAt
       FROM enrollment e
       JOIN section s ON s.crn = e.crn
       JOIN course c ON c.course_id = s.course_id
       JOIN assignment asg ON asg.crn = s.crn
      WHERE e.student_id = ? AND e.status = 'enrolled'
        AND asg.posted_at <= UTC_TIMESTAMP() AND asg.due_at >= UTC_TIMESTAMP()
        AND NOT EXISTS (SELECT 1 FROM submission sub
                         WHERE sub.assignment_id = asg.assignment_id AND sub.student_id = e.student_id
                           AND sub.status = 'submitted')
      ORDER BY asg.due_at, asg.assignment_id
      LIMIT 50`,
    [studentId],
  );
  return rows.map((/** @type {any} */ r) => ({
    id: `assignment-${r.id}`,
    title: r.title,
    crn: r.crn,
    courseLabel: r.courseLabel,
    dueAt: r.dueAt instanceof Date ? r.dueAt.toISOString() : r.dueAt,
    done: false,
  }));
}

/**
 * Class meetings on one date, from the term that date falls in.
 * @param {Db} db
 * @param {number} studentId
 * @param {string} isoDate YYYY-MM-DD
 * @returns {Promise<ScheduleEntry[]>}
 */
async function getScheduleForDay(db, studentId, isoDate) {
  const term = pickTerm(await getTerms(db), isoDate);
  if (!term) return [];
  const day = JS_DAY_TO_CODE[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];
  const rows = await select(
    db,
    `SELECT s.crn, c.subject_code AS subjectCode, c.course_number AS courseNumber, c.title,
            TIME_FORMAT(m.start_time, '%H:%i') AS \`start\`, TIME_FORMAT(m.end_time, '%H:%i') AS \`end\`,
            CASE WHEN r.room_id IS NULL THEN NULL ELSE CONCAT(r.building, ' ', r.room_number) END AS room,
            COALESCE((SELECT ua.full_name FROM section_instructor si
                        JOIN user_account ua ON ua.user_id = si.professor_id
                       WHERE si.crn = s.crn ORDER BY si.is_primary DESC, ua.full_name LIMIT 1), '') AS instructor
       FROM enrollment e
       JOIN section s ON s.crn = e.crn AND s.term_id = ?
       JOIN course c ON c.course_id = s.course_id
       JOIN section_meeting m ON m.crn = s.crn AND m.day_of_week = ?
       LEFT JOIN room r ON r.room_id = m.room_id
      WHERE e.student_id = ? AND e.status IN ${IN_SECTION}
      ORDER BY m.start_time`,
    [term.termId, day, studentId],
  );
  return rows;
}

module.exports = { getUser, getTerms, getEnrolledSections, getProfile, getTodos, getScheduleForDay, pickTerm };
