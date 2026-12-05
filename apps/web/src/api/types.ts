// Types mirror the MySQL schema (schema.sql) in camelCase. When the Express API exists,
// its JSON responses should match these shapes so the screens don't change.

export type DayCode = 'M' | 'T' | 'W' | 'R' | 'F' | 'S' | 'U';

export interface User {
  userId: number;
  fullName: string;
  email: string;
  role: 'student' | 'professor' | 'admin';
  universityId: string;
}

export interface Term {
  termId: number;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
}

export interface Meeting {
  day: DayCode;
  start: string; // HH:MM, 24h
  end: string;
  room: string | null;
}

export interface Instructor {
  professorId: number;
  name: string;
  isPrimary: boolean;
}

/** One section the student is enrolled in (section + course + enrollment, joined). */
export interface CourseSection {
  crn: string;
  subjectCode: string;
  courseNumber: string;
  title: string;
  creditHours: number;
  sectionNumber: string;
  termId: number;
  instructionalMethod: 'in_person' | 'online_async' | 'online_sync' | 'hybrid';
  instructors: Instructor[];
  meetings: Meeting[];
  unreadAnnouncements: number;
  assignmentsDueSoon: number;
  currentGrade: { percent: number; letter: string } | null;
}

export interface TodoItem {
  id: string;
  title: string;
  crn: string | null;
  courseLabel: string | null; // e.g. "CSCI 241"
  dueAt: string | null; // ISO timestamp (UTC)
  done: boolean;
}

export interface ScheduleEntry {
  crn: string;
  subjectCode: string;
  courseNumber: string;
  title: string;
  start: string;
  end: string;
  room: string | null;
  instructor: string;
}

export type AcademicStatus = 'freshman' | 'sophomore' | 'junior' | 'senior' | 'graduate';
export type EnrollmentStatus = 'active' | 'leave' | 'graduated' | 'withdrawn';

/** student_program joined to program (and the parent program for concentrations). */
export interface ProgramDeclaration {
  programId: number;
  title: string;
  type: 'major' | 'minor' | 'concentration';
  parentTitle: string | null;
  requiredCreditHours: number;
  declaredOn: string; // YYYY-MM-DD
}

/** Everything on the Profile page. Every field comes from (or is computed from) schema.sql. */
export interface StudentProfile {
  user: User;
  academicStatus: AcademicStatus; // student.academic_status
  enrollmentStatus: EnrollmentStatus; // student.enrollment_status
  memberSince: string; // user_account.created_at (YYYY-MM-DD)
  programs: ProgramDeclaration[];
  currentTerm: { termId: number; name: string; courseCount: number; creditHours: number } | null;
  creditsEarned: number; // SUM(course.credit_hours) for completed enrollments with a passing final_grade
  cumulativeGpa: number | null; // from enrollment.final_grade on a 4.0 scale
}

export interface LmsApi {
  getCurrentUser(): Promise<User>;
  getProfile(): Promise<StudentProfile>;
  getTerms(): Promise<Term[]>;
  getEnrolledSections(termId: number): Promise<CourseSection[]>;
  getTodos(): Promise<TodoItem[]>;
  getScheduleForDay(isoDate: string): Promise<ScheduleEntry[]>;
}
