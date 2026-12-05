-- Demo data for development and automated tests. Matches the web app's mock data:
-- student Jordan Ellis (jellis@example.edu) with five Fall 2026 courses, four completed
-- Spring 2026 courses and three registered for Spring 2027.
--
-- FAKE PEOPLE ONLY. Never put real student records in this repository (FERPA).
--
-- Due dates are relative to the moment the seed runs, so the demo always has upcoming work.
-- All times are UTC. Load into an empty database that has every migration applied.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ---------- Places, subjects, courses, terms ----------
INSERT INTO campus (campus_id, name) VALUES (1, 'Main Campus');

INSERT INTO room (room_id, campus_id, building, room_number, capacity) VALUES
  (1, 1, 'Science Hall', '214', 40),
  (2, 1, 'Science Hall', '101', 120),
  (3, 1, 'Science Hall', 'Lab B', 24),
  (4, 1, 'Hall of Math', '108', 35),
  (5, 1, 'Hall of Math', '210', 35),
  (6, 1, 'Library', '301', 20),
  (7, 1, 'Social Sciences', '120', 80),
  (8, 1, 'Arts Center', '12', 30);

INSERT INTO subject (subject_code, name) VALUES
  ('BIOL', 'Biology'), ('COMM', 'Communication'), ('CSCI', 'Computer Science'), ('ENGL', 'English'),
  ('HIST', 'History'), ('MATH', 'Mathematics'), ('PHIL', 'Philosophy'), ('PSYC', 'Psychology');

INSERT INTO course (course_id, subject_code, course_number, title, credit_hours) VALUES
  (1, 'CSCI', '241', 'Data Structures', 4),
  (2, 'MATH', '215', 'Discrete Mathematics', 3),
  (3, 'ENGL', '101', 'College Writing', 3),
  (4, 'PSYC', '101', 'Introduction to Psychology', 3),
  (5, 'BIOL', '110', 'Principles of Biology', 4),
  (6, 'CSCI', '141', 'Introduction to Programming', 4),
  (7, 'MATH', '131', 'Calculus I', 4),
  (8, 'HIST', '112', 'World History Since 1500', 3),
  (9, 'COMM', '110', 'Public Speaking', 3),
  (10, 'CSCI', '301', 'Algorithms', 4),
  (11, 'MATH', '230', 'Linear Algebra', 3),
  (12, 'PHIL', '210', 'Ethics and Technology', 3);

INSERT INTO course_requisite (course_id, required_course_id, type) VALUES
  (1, 6, 'prerequisite'),   -- Data Structures needs Intro to Programming
  (10, 1, 'prerequisite'),  -- Algorithms needs Data Structures
  (11, 7, 'prerequisite');  -- Linear Algebra needs Calculus I

INSERT INTO term (term_id, name, start_date, end_date) VALUES
  (1, 'Spring 2026', '2026-01-26', '2026-05-15'),
  (2, 'Fall 2026', '2026-08-31', '2026-12-18'),
  (3, 'Spring 2027', '2027-01-25', '2027-05-14');

-- ---------- People ----------
INSERT INTO user_account (user_id, university_id, email, password_hash, full_name, role, created_at) VALUES
  (1001, '00123456', 'jellis@example.edu', NULL, 'Jordan Ellis', 'student', '2025-08-25 12:00:00'),
  (2001, '90000001', 'mokafor@example.edu', NULL, 'Dr. Maya Okafor', 'professor', '2019-08-01 12:00:00'),
  (2002, '90000002', 'dcho@example.edu', NULL, 'Prof. Daniel Cho', 'professor', '2020-08-01 12:00:00'),
  (2003, '90000003', 'praman@example.edu', NULL, 'Dr. Priya Raman', 'professor', '2018-08-01 12:00:00'),
  (2004, '90000004', 'sgreer@example.edu', NULL, 'Prof. Samuel Greer', 'professor', '2021-08-01 12:00:00'),
  (2005, '90000005', 'evoss@example.edu', NULL, 'Dr. Elena Voss', 'professor', '2017-08-01 12:00:00'),
  (2006, '90000006', 'hmarsh@example.edu', NULL, 'Prof. Helen Marsh', 'professor', '2016-08-01 12:00:00'),
  (2007, '90000007', 'tibarra@example.edu', NULL, 'Dr. Tomas Ibarra', 'professor', '2022-08-01 12:00:00'),
  (2008, '90000008', 'nfisher@example.edu', NULL, 'Prof. Naomi Fisher', 'professor', '2023-08-01 12:00:00'),
  (2009, '90000009', 'lpark@example.edu', NULL, 'Dr. Lena Park', 'professor', '2024-08-01 12:00:00');

INSERT INTO student (student_id, academic_status, enrollment_status) VALUES (1001, 'sophomore', 'active');

INSERT INTO professor (professor_id, employment_status, tenure_status, office_room_id) VALUES
  (2001, 'full_time', 'tenured', 1),
  (2002, 'full_time', 'tenure_track', 4),
  (2003, 'full_time', 'tenured', 6),
  (2004, 'adjunct', 'non_tenure', NULL),
  (2005, 'full_time', 'tenured', 2),
  (2006, 'full_time', 'tenured', 5),
  (2007, 'full_time', 'tenure_track', NULL),
  (2008, 'adjunct', 'non_tenure', NULL),
  (2009, 'full_time', 'tenure_track', NULL);

-- ---------- Sections, meetings, instructors ----------
INSERT INTO section (crn, course_id, term_id, campus_id, section_number, schedule_type, instructional_method, enrollment_max) VALUES
  -- Fall 2026
  ('20114', 1, 2, 1, '01', 'lecture', 'in_person', 30),
  ('20231', 2, 2, 1, '02', 'lecture', 'in_person', 30),
  ('20377', 3, 2, 1, '05', 'lecture', 'hybrid', 20),
  ('20452', 4, 2, 1, '03', 'lecture', 'in_person', 80),
  ('20518', 5, 2, 1, '01', 'lecture', 'in_person', 24),
  -- Spring 2026
  ('10102', 6, 1, 1, '02', 'lecture', 'in_person', 30),
  ('10244', 7, 1, 1, '01', 'lecture', 'in_person', 35),
  ('10388', 8, 1, 1, '04', 'lecture', 'online_async', 40),
  ('10467', 9, 1, 1, '02', 'lecture', 'in_person', 25),
  -- Spring 2027
  ('30120', 10, 3, 1, '01', 'lecture', 'in_person', 30),
  ('30233', 11, 3, 1, '01', 'lecture', 'in_person', 35),
  ('30341', 12, 3, 1, '02', 'seminar', 'online_sync', 25);

INSERT INTO section_meeting (crn, room_id, day_of_week, start_time, end_time, is_misc) VALUES
  ('20114', 1, 'M', '09:00', '09:50', FALSE), ('20114', 1, 'W', '09:00', '09:50', FALSE), ('20114', 1, 'F', '09:00', '09:50', FALSE),
  ('20231', 4, 'T', '10:00', '11:15', FALSE), ('20231', 4, 'R', '10:00', '11:15', FALSE),
  ('20377', 6, 'M', '11:00', '11:50', FALSE), ('20377', 6, 'W', '11:00', '11:50', FALSE), ('20377', 6, 'F', '11:00', '11:50', FALSE),
  ('20452', 7, 'T', '13:00', '14:15', FALSE), ('20452', 7, 'R', '13:00', '14:15', FALSE),
  ('20518', 2, 'M', '14:00', '14:50', FALSE), ('20518', 2, 'W', '14:00', '14:50', FALSE),
  ('20518', 3, 'F', '13:00', '15:50', TRUE),  -- weekly lab ("misc. meeting time")
  ('10102', 1, 'M', '10:00', '10:50', FALSE), ('10102', 1, 'W', '10:00', '10:50', FALSE), ('10102', 1, 'F', '10:00', '10:50', FALSE),
  ('10244', 5, 'M', '12:00', '12:50', FALSE), ('10244', 5, 'W', '12:00', '12:50', FALSE), ('10244', 5, 'R', '12:00', '12:50', FALSE),
  ('10467', 8, 'T', '14:30', '15:45', FALSE), ('10467', 8, 'R', '14:30', '15:45', FALSE),
  ('30120', 1, 'M', '10:00', '10:50', FALSE), ('30120', 1, 'W', '10:00', '10:50', FALSE), ('30120', 1, 'F', '10:00', '10:50', FALSE),
  ('30233', 4, 'T', '09:30', '10:45', FALSE), ('30233', 4, 'R', '09:30', '10:45', FALSE),
  ('30341', NULL, 'W', '18:00', '20:30', FALSE);

INSERT INTO section_instructor (crn, professor_id, is_primary) VALUES
  ('20114', 2001, TRUE), ('20231', 2002, TRUE), ('20377', 2003, TRUE), ('20452', 2004, TRUE), ('20518', 2005, TRUE),
  ('10102', 2001, TRUE), ('10244', 2006, TRUE), ('10388', 2007, TRUE), ('10467', 2008, TRUE),
  ('30120', 2001, TRUE), ('30233', 2002, TRUE), ('30341', 2009, TRUE);

-- ---------- Enrollment ----------
INSERT INTO enrollment (student_id, crn, status, final_grade, enrolled_at) VALUES
  (1001, '20114', 'enrolled', NULL, '2026-04-10 14:00:00'),
  (1001, '20231', 'enrolled', NULL, '2026-04-10 14:00:00'),
  (1001, '20377', 'enrolled', NULL, '2026-04-10 14:00:00'),
  (1001, '20452', 'enrolled', NULL, '2026-04-10 14:00:00'),
  (1001, '20518', 'enrolled', NULL, '2026-04-10 14:00:00'),
  (1001, '10102', 'completed', 'A', '2025-11-12 14:00:00'),
  (1001, '10244', 'completed', 'B+', '2025-11-12 14:00:00'),
  (1001, '10388', 'completed', 'A-', '2025-11-12 14:00:00'),
  (1001, '10467', 'completed', 'A', '2025-11-12 14:00:00'),
  (1001, '30120', 'enrolled', NULL, '2026-11-09 14:00:00'),
  (1001, '30233', 'enrolled', NULL, '2026-11-09 14:00:00'),
  (1001, '30341', 'enrolled', NULL, '2026-11-09 14:00:00');

-- ---------- Programs ----------
INSERT INTO program (program_id, title, type, parent_program_id, required_credit_hours) VALUES
  (11, 'Computer Science', 'major', NULL, 51),
  (21, 'Mathematics', 'minor', NULL, 18);
INSERT INTO program (program_id, title, type, parent_program_id, required_credit_hours) VALUES
  (14, 'Software Engineering', 'concentration', 11, 15);

INSERT INTO program_course (program_id, course_id, requirement_type) VALUES
  (11, 6, 'required'), (11, 1, 'required'), (11, 10, 'required'), (11, 2, 'required'),
  (14, 10, 'required'),
  (21, 7, 'required'), (21, 2, 'elective'), (21, 11, 'required');

INSERT INTO student_program (student_id, program_id, declared_on) VALUES
  (1001, 11, '2026-02-10'),
  (1001, 14, '2026-09-02'),
  (1001, 21, '2026-09-15');

-- ---------- Assignments ----------
-- Upcoming work (shows in To-Do and as "due soon")
INSERT INTO assignment (assignment_id, crn, posted_by, title, description, max_points, posted_at, due_at) VALUES
  (1, '20114', 2001, 'Linked List Lab', 'Implement a doubly linked list.', 100,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 1 DAY, '23:59:00')),
  (2, '20231', 2002, 'Problem Set 9', 'Graphs and trees.', 50,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 2 DAY, '23:59:00')),
  (3, '20452', 2004, 'Read chapters 11–12', 'Reading response.', 10,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 3 DAY, '09:00:00')),
  (4, '20377', 2003, 'Essay 3 draft', 'First draft, 1,500 words.', 100,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 4 DAY, '23:59:00')),
  (5, '20518', 2005, 'Lab report 4', 'Enzyme kinetics.', 50,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 5 DAY, '23:59:00')),
  (6, '20231', 2002, 'Quiz 5', NULL, 20,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 6 DAY, '10:00:00')),
  (7, '20518', 2005, 'Pre-lab quiz 5', NULL, 10,
     UTC_TIMESTAMP() - INTERVAL 7 DAY, TIMESTAMP(UTC_DATE() + INTERVAL 6 DAY, '12:00:00'));

-- Graded work. One 100-point item per course so "grade to date" matches the mock exactly.
INSERT INTO assignment (assignment_id, crn, posted_by, title, max_points, posted_at, due_at) VALUES
  (101, '20114', 2001, 'Coursework to date', 100, UTC_TIMESTAMP() - INTERVAL 40 DAY, UTC_TIMESTAMP() - INTERVAL 10 DAY),
  (102, '20231', 2002, 'Coursework to date', 100, UTC_TIMESTAMP() - INTERVAL 40 DAY, UTC_TIMESTAMP() - INTERVAL 10 DAY),
  (103, '20377', 2003, 'Coursework to date', 100, UTC_TIMESTAMP() - INTERVAL 40 DAY, UTC_TIMESTAMP() - INTERVAL 10 DAY),
  (104, '20452', 2004, 'Coursework to date', 100, UTC_TIMESTAMP() - INTERVAL 40 DAY, UTC_TIMESTAMP() - INTERVAL 10 DAY),
  (105, '20518', 2005, 'Coursework to date', 100, UTC_TIMESTAMP() - INTERVAL 40 DAY, UTC_TIMESTAMP() - INTERVAL 10 DAY),
  (111, '10102', 2001, 'Final course grade', 100, '2026-04-01 12:00:00', '2026-05-08 23:59:00'),
  (112, '10244', 2006, 'Final course grade', 100, '2026-04-01 12:00:00', '2026-05-08 23:59:00'),
  (113, '10388', 2007, 'Final course grade', 100, '2026-04-01 12:00:00', '2026-05-08 23:59:00'),
  (114, '10467', 2008, 'Final course grade', 100, '2026-04-01 12:00:00', '2026-05-08 23:59:00');

INSERT INTO grade (assignment_id, student_id, submission_id, score, status, graded_by, released_to_student) VALUES
  (101, 1001, NULL, 92.4, 'graded', 2001, TRUE),
  (102, 1001, NULL, 86.1, 'graded', 2002, TRUE),
  (103, 1001, NULL, 94.8, 'graded', 2003, TRUE),
  (104, 1001, NULL, 89.3, 'graded', 2004, TRUE),
  (105, 1001, NULL, 81.7, 'graded', 2005, TRUE),
  (111, 1001, NULL, 95.2, 'graded', 2001, TRUE),
  (112, 1001, NULL, 88.0, 'graded', 2006, TRUE),
  (113, 1001, NULL, 91.5, 'graded', 2007, TRUE),
  (114, 1001, NULL, 97.0, 'graded', 2008, TRUE);

-- ---------- Announcements (all unread by the student) ----------
INSERT INTO announcement (crn, professor_id, title, body, posted_at) VALUES
  ('20114', 2001, 'Office hours moved', 'This week only, office hours are Thursday 2–4 PM.', UTC_TIMESTAMP() - INTERVAL 1 DAY),
  ('20114', 2001, 'Exam 2 study guide', 'The study guide is posted under Files.', UTC_TIMESTAMP() - INTERVAL 3 DAY),
  ('20377', 2003, 'Peer review pairs', 'Pairs for Essay 3 peer review are posted.', UTC_TIMESTAMP() - INTERVAL 2 DAY),
  ('20518', 2005, 'Lab safety reminder', 'Closed-toe shoes are required in the lab.', UTC_TIMESTAMP() - INTERVAL 1 DAY),
  ('20518', 2005, 'Lab B schedule', 'Friday lab runs until 3:50 PM this week.', UTC_TIMESTAMP() - INTERVAL 2 DAY),
  ('20518', 2005, 'Review session', 'Optional review session Monday at 5 PM.', UTC_TIMESTAMP() - INTERVAL 3 DAY);
