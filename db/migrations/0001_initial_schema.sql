-- LMS schema (MySQL 8.0.19+; CHECK constraints are enforced from 8.0.16)
--
-- TIME CONVENTION: every timestamp is stored and compared in UTC. The app opens each
-- connection with SET time_zone = '+00:00' (see transactions.js) so TIMESTAMP columns,
-- DEFAULT CURRENT_TIMESTAMP and UTC_TIMESTAMP() all agree. assignment.due_at is a
-- DATETIME holding a UTC value; the front end converts to/from the viewer's time zone.
--
-- Migration 0001: initial schema. Run against an existing 'lms' database (see db/README.md).

-- ---------- Reference / lookup ----------
CREATE TABLE term (
  term_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE,            -- e.g. 'Spring 2027'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  CHECK (end_date > start_date)
);

CREATE TABLE campus (
  campus_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE room (
  room_id INT AUTO_INCREMENT PRIMARY KEY,
  campus_id INT NOT NULL,
  building VARCHAR(60) NOT NULL,
  room_number VARCHAR(10) NOT NULL,
  capacity INT,
  UNIQUE (campus_id, building, room_number),
  FOREIGN KEY (campus_id) REFERENCES campus(campus_id)
);

-- ---------- People ----------
CREATE TABLE user_account (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  university_id VARCHAR(20) UNIQUE,            -- campus-issued ID (e.g. from SSO)
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255),                  -- NULL if the university uses SSO only
  full_name VARCHAR(120) NOT NULL,
  -- VARCHAR + CHECK (not ENUM) on purpose: MySQL requires foreign-key columns to have
  -- compatible types, and ENUMs with different value lists are not compatible.
  role VARCHAR(10) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,     -- deactivate instead of deleting (FERPA/records)
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (role IN ('student','professor','admin')),
  UNIQUE (user_id, role)                       -- target for the role-pinning FKs below
);

-- student/professor pin their own role through a composite FK, so a professor's
-- account can never be linked to a student row (or vice versa) by mistake or by a bug.
CREATE TABLE student (
  student_id INT PRIMARY KEY,                  -- = user_account.user_id
  role VARCHAR(10) NOT NULL DEFAULT 'student',
  academic_status ENUM('freshman','sophomore','junior','senior','graduate') NOT NULL,
  enrollment_status ENUM('active','leave','graduated','withdrawn') NOT NULL DEFAULT 'active',
  CHECK (role = 'student'),
  FOREIGN KEY (student_id, role) REFERENCES user_account(user_id, role)
);

CREATE TABLE professor (
  professor_id INT PRIMARY KEY,                -- = user_account.user_id
  role VARCHAR(10) NOT NULL DEFAULT 'professor',
  employment_status ENUM('adjunct','full_time') NOT NULL,
  tenure_status ENUM('tenured','tenure_track','non_tenure') NOT NULL DEFAULT 'non_tenure',
  phone VARCHAR(20),
  office_room_id INT,
  CHECK (role = 'professor'),
  FOREIGN KEY (professor_id, role) REFERENCES user_account(user_id, role),
  FOREIGN KEY (office_room_id) REFERENCES room(room_id)
);

CREATE TABLE professor_office_hours (
  office_hours_id INT AUTO_INCREMENT PRIMARY KEY,
  professor_id INT NOT NULL,
  day_of_week ENUM('M','T','W','R','F','S','U') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CHECK (end_time > start_time),
  FOREIGN KEY (professor_id) REFERENCES professor(professor_id)
);

-- ---------- Catalog: courses (what) vs sections (when/where/who) ----------
CREATE TABLE subject (
  subject_code VARCHAR(10) PRIMARY KEY,        -- 'CSCI'
  name VARCHAR(100) NOT NULL
);

CREATE TABLE course (
  course_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_code VARCHAR(10) NOT NULL,
  course_number VARCHAR(10) NOT NULL,          -- '101'
  title VARCHAR(150) NOT NULL,
  credit_hours DECIMAL(3,1) NOT NULL,
  description TEXT,
  CHECK (credit_hours >= 0),
  UNIQUE (subject_code, course_number),
  FOREIGN KEY (subject_code) REFERENCES subject(subject_code)
);

-- Prerequisites and corequisites: self-referencing join table
CREATE TABLE course_requisite (
  course_id INT NOT NULL,
  required_course_id INT NOT NULL,
  type ENUM('prerequisite','corequisite') NOT NULL,
  PRIMARY KEY (course_id, required_course_id, type),
  FOREIGN KEY (course_id) REFERENCES course(course_id),
  FOREIGN KEY (required_course_id) REFERENCES course(course_id),
  CHECK (course_id <> required_course_id)
);

CREATE TABLE section (
  crn CHAR(5) PRIMARY KEY,
  course_id INT NOT NULL,
  term_id INT NOT NULL,
  campus_id INT NOT NULL,
  section_number VARCHAR(5) NOT NULL,
  schedule_type ENUM('lecture','lab','seminar','independent_study','other') NOT NULL,
  instructional_method ENUM('in_person','online_async','online_sync','hybrid') NOT NULL,
  enrollment_max INT NOT NULL,
  CHECK (enrollment_max > 0),
  UNIQUE (course_id, term_id, section_number),
  FOREIGN KEY (course_id) REFERENCES course(course_id),
  FOREIGN KEY (term_id) REFERENCES term(term_id),
  FOREIGN KEY (campus_id) REFERENCES campus(campus_id)
);

-- Handles "Meeting Time" AND "Misc. Meeting Time" (just extra rows)
CREATE TABLE section_meeting (
  meeting_id INT AUTO_INCREMENT PRIMARY KEY,
  crn CHAR(5) NOT NULL,
  room_id INT,                                 -- NULL for online
  day_of_week ENUM('M','T','W','R','F','S','U') NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_misc BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (end_time > start_time),
  FOREIGN KEY (crn) REFERENCES section(crn),
  FOREIGN KEY (room_id) REFERENCES room(room_id)
);

CREATE TABLE section_restriction (
  restriction_id INT AUTO_INCREMENT PRIMARY KEY,
  crn CHAR(5) NOT NULL,
  restriction_type ENUM('major','class_standing','campus','permission') NOT NULL,
  value VARCHAR(100) NOT NULL,
  is_allowed BOOLEAN NOT NULL DEFAULT TRUE,   -- TRUE = only these allowed; FALSE = these blocked
  FOREIGN KEY (crn) REFERENCES section(crn)
);

CREATE TABLE section_instructor (
  crn CHAR(5) NOT NULL,
  professor_id INT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (crn, professor_id),
  FOREIGN KEY (crn) REFERENCES section(crn),
  FOREIGN KEY (professor_id) REFERENCES professor(professor_id)
);

-- "Enrolled Students" is NOT a column: it's COUNT(*) on this table
CREATE TABLE enrollment (
  student_id INT NOT NULL,
  crn CHAR(5) NOT NULL,
  status ENUM('enrolled','waitlisted','dropped','withdrawn','completed') NOT NULL DEFAULT 'enrolled',
  final_grade ENUM('A','A-','B+','B','B-','C+','C','C-','D+','D','D-','F','I','W'),
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, crn),
  FOREIGN KEY (student_id) REFERENCES student(student_id),
  FOREIGN KEY (crn) REFERENCES section(crn)
);

-- ---------- Programs (majors / minors / concentrations in one table) ----------
CREATE TABLE program (
  program_id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  type ENUM('major','minor','concentration') NOT NULL,
  parent_program_id INT NULL,                  -- concentration -> its major
  required_credit_hours INT NOT NULL,
  CHECK (required_credit_hours >= 0),
  -- only concentrations have a parent program; majors/minors never do
  CHECK ((type = 'concentration') = (parent_program_id IS NOT NULL)),
  UNIQUE (title, type),
  FOREIGN KEY (parent_program_id) REFERENCES program(program_id)
);

CREATE TABLE program_course (
  program_id INT NOT NULL,
  course_id INT NOT NULL,
  requirement_type ENUM('required','elective') NOT NULL DEFAULT 'required',
  PRIMARY KEY (program_id, course_id),
  FOREIGN KEY (program_id) REFERENCES program(program_id),
  FOREIGN KEY (course_id) REFERENCES course(course_id)
);

CREATE TABLE student_program (
  student_id INT NOT NULL,
  program_id INT NOT NULL,
  declared_on DATE NOT NULL,
  PRIMARY KEY (student_id, program_id),
  FOREIGN KEY (student_id) REFERENCES student(student_id),
  FOREIGN KEY (program_id) REFERENCES program(program_id)
);

-- ---------- Coursework ----------
CREATE TABLE assignment (
  assignment_id INT AUTO_INCREMENT PRIMARY KEY,
  crn CHAR(5) NOT NULL,
  posted_by INT NOT NULL,                      -- professor
  title VARCHAR(200) NOT NULL,
  description TEXT,
  max_points DECIMAL(6,2) NOT NULL,            -- 0 allowed (e.g. ungraded / pass-fail tasks)
  allow_text_answer BOOLEAN NOT NULL DEFAULT TRUE,
  allow_attachments BOOLEAN NOT NULL DEFAULT TRUE,
  -- Attempts: FALSE = exactly one attempt.
  -- TRUE + max_attempts NULL = unlimited; TRUE + max_attempts N = up to N attempts.
  allow_multiple_attempts BOOLEAN NOT NULL DEFAULT FALSE,
  max_attempts INT NULL,
  posted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  due_at DATETIME NOT NULL,
  CONSTRAINT chk_max_points CHECK (max_points >= 0),
  CONSTRAINT chk_has_input_channel CHECK (allow_text_answer OR allow_attachments),
  CONSTRAINT chk_attempts_consistent CHECK (
    (allow_multiple_attempts = FALSE AND max_attempts IS NULL)
    OR (allow_multiple_attempts = TRUE AND (max_attempts IS NULL OR max_attempts >= 2))
  ),
  FOREIGN KEY (crn) REFERENCES section(crn),
  FOREIGN KEY (posted_by) REFERENCES professor(professor_id)
);

-- What the student turned in: optional text answer + optional comment + 0..n files
CREATE TABLE submission (
  submission_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  -- 'draft' = attempt started, files may still be uploaded; 'submitted' = final, locked
  status ENUM('draft','submitted') NOT NULL DEFAULT 'draft',
  text_answer MEDIUMTEXT,                      -- typed answer (optional)
  student_comment TEXT,                        -- the "comments" box (optional)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP NULL,                 -- NULL while draft
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (assignment_id, student_id, attempt_number),
  UNIQUE (submission_id, assignment_id, student_id),   -- FK target: lets grade prove it points at the right student's work
  CHECK (attempt_number >= 1),
  FOREIGN KEY (assignment_id) REFERENCES assignment(assignment_id),
  FOREIGN KEY (student_id) REFERENCES student(student_id)
);

-- Any file type. The file bytes live in object storage (S3, Azure Blob, etc.),
-- NOT in MySQL; this table only stores metadata and a pointer.
CREATE TABLE submission_attachment (
  attachment_id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  storage_key VARCHAR(500) NOT NULL UNIQUE,    -- path/key in object storage
  mime_type VARCHAR(127) NOT NULL,             -- 'application/pdf', 'image/png', ...
  size_bytes BIGINT NOT NULL,
  sha256 CHAR(64),                             -- integrity / duplicate detection
  scan_status ENUM('pending','clean','infected','failed') NOT NULL DEFAULT 'pending',
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (attachment_id, submission_id),       -- FK target for submission_comment
  CHECK (size_bytes > 0),
  FOREIGN KEY (submission_id) REFERENCES submission(submission_id) ON DELETE CASCADE
);

-- Bulk grade entry: one batch = one "enter all grades" action (UI grid or CSV import)
CREATE TABLE grade_batch (
  batch_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  professor_id INT NOT NULL,
  source ENUM('ui_grid','csv_import','api') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assignment_id) REFERENCES assignment(assignment_id),
  FOREIGN KEY (professor_id) REFERENCES professor(professor_id)
);

-- Grade is separate from submission so professors can grade students who
-- submitted nothing (zeros, excused, paper/in-class work) during bulk entry.
CREATE TABLE grade (
  grade_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  submission_id INT NULL,                      -- NULL if nothing was submitted
  score DECIMAL(6,2),                          -- NULL = not yet graded
  status ENUM('graded','excused','missing','incomplete') NOT NULL DEFAULT 'graded',
  overall_feedback TEXT,                       -- general feedback on the whole assignment
  graded_by INT NOT NULL,
  batch_id INT NULL,                           -- set when entered in bulk
  graded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  released_to_student BOOLEAN NOT NULL DEFAULT FALSE,  -- grade in drafts until released
  UNIQUE (assignment_id, student_id),
  CHECK (score IS NULL OR score >= 0),
  FOREIGN KEY (assignment_id) REFERENCES assignment(assignment_id),
  FOREIGN KEY (student_id) REFERENCES student(student_id),
  -- composite FK: the linked submission must belong to this same assignment AND student
  -- (NULL submission_id skips the check). No SET NULL action: submissions are never deleted.
  FOREIGN KEY (submission_id, assignment_id, student_id)
    REFERENCES submission(submission_id, assignment_id, student_id),
  FOREIGN KEY (graded_by) REFERENCES professor(professor_id),
  FOREIGN KEY (batch_id) REFERENCES grade_batch(batch_id)
);

-- Every overwritten grade is snapshotted here first (see bulkGrade). Grades are
-- education records; "who changed this and what was it before" must be answerable.
CREATE TABLE grade_history (
  history_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  grade_id INT NOT NULL,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  old_score DECIMAL(6,2),
  old_status ENUM('graded','excused','missing','incomplete') NOT NULL,
  old_feedback TEXT,
  old_released BOOLEAN NOT NULL,
  old_graded_by INT NOT NULL,
  old_graded_at TIMESTAMP NULL,
  replaced_by_batch_id INT NULL,
  replaced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (grade_id) REFERENCES grade(grade_id),
  FOREIGN KEY (replaced_by_batch_id) REFERENCES grade_batch(batch_id)
);

-- Inline comments on a specific portion of a submission.
-- Anchors to either a range in the typed answer OR a spot in an attachment.
CREATE TABLE submission_comment (
  comment_id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  attachment_id INT NULL,                      -- NULL = comment is on the text answer
  professor_id INT NOT NULL,
  body TEXT NOT NULL,
  -- anchor for text answer
  char_start INT NULL,
  char_end INT NULL,
  -- anchor for PDFs/images (percent coords so it scales with zoom)
  page_number INT NULL,
  x_pct DECIMAL(5,2) NULL,
  y_pct DECIMAL(5,2) NULL,
  width_pct DECIMAL(5,2) NULL,
  height_pct DECIMAL(5,2) NULL,
  -- anchor for plain-text attachments (.txt, code)
  line_start INT NULL,
  line_end INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- ranges must be sane, and a comment uses at most ONE kind of anchor
  CHECK (char_end IS NULL OR (char_start IS NOT NULL AND char_end >= char_start)),
  CHECK (line_end IS NULL OR (line_start IS NOT NULL AND line_end >= line_start)),
  CHECK (x_pct IS NULL OR (x_pct BETWEEN 0 AND 100 AND y_pct BETWEEN 0 AND 100
         AND width_pct BETWEEN 0 AND 100 AND height_pct BETWEEN 0 AND 100
         AND page_number >= 1)),
  CHECK ((char_start IS NOT NULL) + (line_start IS NOT NULL) + (x_pct IS NOT NULL) <= 1),
  FOREIGN KEY (submission_id) REFERENCES submission(submission_id) ON DELETE CASCADE,
  -- composite FK: the attachment must belong to THIS submission (NULL attachment_id skips it)
  FOREIGN KEY (attachment_id, submission_id)
    REFERENCES submission_attachment(attachment_id, submission_id) ON DELETE CASCADE,
  FOREIGN KEY (professor_id) REFERENCES professor(professor_id)
);

CREATE TABLE announcement (
  announcement_id INT AUTO_INCREMENT PRIMARY KEY,
  crn CHAR(5) NOT NULL,
  professor_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  posted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (crn) REFERENCES section(crn),
  FOREIGN KEY (professor_id) REFERENCES professor(professor_id)
);

CREATE INDEX idx_enrollment_crn ON enrollment(crn);
CREATE INDEX idx_assignment_crn ON assignment(crn, due_at);
CREATE INDEX idx_announcement_crn ON announcement(crn, posted_at);
CREATE INDEX idx_attachment_submission ON submission_attachment(submission_id);
CREATE INDEX idx_comment_submission ON submission_comment(submission_id);
CREATE INDEX idx_grade_student ON grade(student_id);
CREATE INDEX idx_grade_history_grade ON grade_history(grade_id, replaced_at);
CREATE INDEX idx_submission_student ON submission(student_id, assignment_id, status);
CREATE INDEX idx_section_instructor_prof ON section_instructor(professor_id);
