import type { CourseSection, LmsApi, ScheduleEntry, StudentProfile, Term, TodoItem, User } from '@lms/shared';
import { dayCodeFor, parseISODate, toISODate } from '@/shared/lib/format';

// ---------------------------------------------------------------------------
// MOCK API. Everything the UI knows comes through the LmsApi interface, so replacing this
// file with real fetch() calls to the Express API is the only change needed later.
// Due dates are generated relative to "now" so the demo always looks current.
// ---------------------------------------------------------------------------

const LATENCY_MS = 250; // small delay so loading states are visible in the demo
const delay = <T>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));

const user: User = {
  userId: 1001,
  fullName: 'Jordan Ellis',
  email: 'jellis@example.edu',
  role: 'student',
  universityId: '00123456',
};

const terms: Term[] = [
  { termId: 3, name: 'Spring 2027', startDate: '2027-01-25', endDate: '2027-05-14' },
  { termId: 2, name: 'Fall 2026', startDate: '2026-08-31', endDate: '2026-12-18' },
  { termId: 1, name: 'Spring 2026', startDate: '2026-01-26', endDate: '2026-05-15' },
];
const FALLBACK_TERM_ID = 2; // used for the schedule panel when "today" is between terms

const letter = (p: number) =>
  p >= 93
    ? 'A'
    : p >= 90
      ? 'A-'
      : p >= 87
        ? 'B+'
        : p >= 83
          ? 'B'
          : p >= 80
            ? 'B-'
            : p >= 77
              ? 'C+'
              : p >= 73
                ? 'C'
                : p >= 70
                  ? 'C-'
                  : p >= 60
                    ? 'D'
                    : 'F';
const grade = (percent: number) => ({ percent, letter: letter(percent) });

type Seed = Omit<CourseSection, 'instructors' | 'unreadAnnouncements' | 'assignmentsDueSoon' | 'currentGrade'> & {
  prof: [number, string];
  unread?: number;
  due?: number;
  pct?: number;
};

const seeds: Seed[] = [
  // ---- Fall 2026 (current) ----
  {
    crn: '20114',
    subjectCode: 'CSCI',
    courseNumber: '241',
    title: 'Data Structures',
    creditHours: 4,
    sectionNumber: '01',
    termId: 2,
    instructionalMethod: 'in_person',
    prof: [2001, 'Dr. Maya Okafor'],
    unread: 2,
    due: 1,
    pct: 92.4,
    meetings: ['M', 'W', 'F'].map((day) => ({
      day: day as 'M',
      start: '09:00',
      end: '09:50',
      room: 'Science Hall 214',
    })),
  },
  {
    crn: '20231',
    subjectCode: 'MATH',
    courseNumber: '215',
    title: 'Discrete Mathematics',
    creditHours: 3,
    sectionNumber: '02',
    termId: 2,
    instructionalMethod: 'in_person',
    prof: [2002, 'Prof. Daniel Cho'],
    unread: 0,
    due: 2,
    pct: 86.1,
    meetings: ['T', 'R'].map((day) => ({ day: day as 'T', start: '10:00', end: '11:15', room: 'Hall of Math 108' })),
  },
  {
    crn: '20377',
    subjectCode: 'ENGL',
    courseNumber: '101',
    title: 'College Writing',
    creditHours: 3,
    sectionNumber: '05',
    termId: 2,
    instructionalMethod: 'hybrid',
    prof: [2003, 'Dr. Priya Raman'],
    unread: 1,
    due: 1,
    pct: 94.8,
    meetings: ['M', 'W', 'F'].map((day) => ({
      day: day as 'M',
      start: '11:00',
      end: '11:50',
      room: 'Library 3rd Floor Studio',
    })),
  },
  {
    crn: '20452',
    subjectCode: 'PSYC',
    courseNumber: '101',
    title: 'Introduction to Psychology',
    creditHours: 3,
    sectionNumber: '03',
    termId: 2,
    instructionalMethod: 'in_person',
    prof: [2004, 'Prof. Samuel Greer'],
    unread: 0,
    due: 0,
    pct: 89.3,
    meetings: ['T', 'R'].map((day) => ({ day: day as 'T', start: '13:00', end: '14:15', room: 'Social Sciences 120' })),
  },
  {
    crn: '20518',
    subjectCode: 'BIOL',
    courseNumber: '110',
    title: 'Principles of Biology',
    creditHours: 4,
    sectionNumber: '01',
    termId: 2,
    instructionalMethod: 'in_person',
    prof: [2005, 'Dr. Elena Voss'],
    unread: 3,
    due: 2,
    pct: 81.7,
    meetings: [
      { day: 'M', start: '14:00', end: '14:50', room: 'Science Hall 101' },
      { day: 'W', start: '14:00', end: '14:50', room: 'Science Hall 101' },
      { day: 'F', start: '13:00', end: '15:50', room: 'Science Hall Lab B' },
    ],
  },

  // ---- Spring 2026 (completed) ----
  {
    crn: '10102',
    subjectCode: 'CSCI',
    courseNumber: '141',
    title: 'Introduction to Programming',
    creditHours: 4,
    sectionNumber: '02',
    termId: 1,
    instructionalMethod: 'in_person',
    prof: [2001, 'Dr. Maya Okafor'],
    pct: 95.2,
    meetings: ['M', 'W', 'F'].map((day) => ({
      day: day as 'M',
      start: '10:00',
      end: '10:50',
      room: 'Science Hall 214',
    })),
  },
  {
    crn: '10244',
    subjectCode: 'MATH',
    courseNumber: '131',
    title: 'Calculus I',
    creditHours: 4,
    sectionNumber: '01',
    termId: 1,
    instructionalMethod: 'in_person',
    prof: [2006, 'Prof. Helen Marsh'],
    pct: 88.0,
    meetings: ['M', 'W', 'R'].map((day) => ({
      day: day as 'M',
      start: '12:00',
      end: '12:50',
      room: 'Hall of Math 210',
    })),
  },
  {
    crn: '10388',
    subjectCode: 'HIST',
    courseNumber: '112',
    title: 'World History Since 1500',
    creditHours: 3,
    sectionNumber: '04',
    termId: 1,
    instructionalMethod: 'online_async',
    prof: [2007, 'Dr. Tomas Ibarra'],
    pct: 91.5,
    meetings: [],
  },
  {
    crn: '10467',
    subjectCode: 'COMM',
    courseNumber: '110',
    title: 'Public Speaking',
    creditHours: 3,
    sectionNumber: '02',
    termId: 1,
    instructionalMethod: 'in_person',
    prof: [2008, 'Prof. Naomi Fisher'],
    pct: 97.0,
    meetings: ['T', 'R'].map((day) => ({ day: day as 'T', start: '14:30', end: '15:45', room: 'Arts Center 12' })),
  },

  // ---- Spring 2027 (registered) ----
  {
    crn: '30120',
    subjectCode: 'CSCI',
    courseNumber: '301',
    title: 'Algorithms',
    creditHours: 4,
    sectionNumber: '01',
    termId: 3,
    instructionalMethod: 'in_person',
    prof: [2001, 'Dr. Maya Okafor'],
    meetings: ['M', 'W', 'F'].map((day) => ({
      day: day as 'M',
      start: '10:00',
      end: '10:50',
      room: 'Science Hall 214',
    })),
  },
  {
    crn: '30233',
    subjectCode: 'MATH',
    courseNumber: '230',
    title: 'Linear Algebra',
    creditHours: 3,
    sectionNumber: '01',
    termId: 3,
    instructionalMethod: 'in_person',
    prof: [2002, 'Prof. Daniel Cho'],
    meetings: ['T', 'R'].map((day) => ({ day: day as 'T', start: '09:30', end: '10:45', room: 'Hall of Math 108' })),
  },
  {
    crn: '30341',
    subjectCode: 'PHIL',
    courseNumber: '210',
    title: 'Ethics and Technology',
    creditHours: 3,
    sectionNumber: '02',
    termId: 3,
    instructionalMethod: 'online_sync',
    prof: [2009, 'Dr. Lena Park'],
    meetings: ['W'].map((day) => ({ day: day as 'W', start: '18:00', end: '20:30', room: null })),
  },
];

const sections: CourseSection[] = seeds.map(({ prof, unread, due, pct, ...s }) => ({
  ...s,
  instructors: [{ professorId: prof[0], name: prof[1], isPrimary: true }],
  unreadAnnouncements: unread ?? 0,
  assignmentsDueSoon: due ?? 0,
  currentGrade: pct === undefined ? null : grade(pct),
}));

function dueIn(days: number, hour = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const todos = (): TodoItem[] => [
  { id: 't1', title: 'Linked List Lab', crn: '20114', courseLabel: 'CSCI 241', dueAt: dueIn(1), done: false },
  { id: 't2', title: 'Problem Set 9', crn: '20231', courseLabel: 'MATH 215', dueAt: dueIn(2), done: false },
  { id: 't3', title: 'Read chapters 11–12', crn: '20452', courseLabel: 'PSYC 101', dueAt: dueIn(3, 9, 0), done: false },
  { id: 't4', title: 'Essay 3 draft', crn: '20377', courseLabel: 'ENGL 101', dueAt: dueIn(4), done: false },
  { id: 't5', title: 'Lab report 4', crn: '20518', courseLabel: 'BIOL 110', dueAt: dueIn(5), done: false },
];

const GRADE_POINTS: Record<string, number> = {
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  D: 1.0,
  F: 0,
};

function buildProfile(): StudentProfile {
  const today = toISODate(new Date());
  const current =
    terms.find((t) => today >= t.startDate && today <= t.endDate) ?? terms.find((t) => t.termId === FALLBACK_TERM_ID)!;
  const currentSections = sections.filter((s) => s.termId === current.termId);

  // "Completed" = terms that have ended; their currentGrade stands in for enrollment.final_grade.
  const completed = sections.filter((s) => {
    const t = terms.find((x) => x.termId === s.termId)!;
    return t.endDate < today && s.currentGrade;
  });
  const passed = completed.filter((s) => s.currentGrade!.letter !== 'F');
  const qualityPoints = completed.reduce((sum, s) => sum + GRADE_POINTS[s.currentGrade!.letter]! * s.creditHours, 0);
  const attempted = completed.reduce((sum, s) => sum + s.creditHours, 0);

  return {
    user,
    academicStatus: 'sophomore',
    enrollmentStatus: 'active',
    memberSince: '2025-08-25',
    programs: [
      {
        programId: 11,
        title: 'Computer Science',
        type: 'major',
        parentTitle: null,
        requiredCreditHours: 51,
        declaredOn: '2026-02-10',
      },
      {
        programId: 14,
        title: 'Software Engineering',
        type: 'concentration',
        parentTitle: 'Computer Science',
        requiredCreditHours: 15,
        declaredOn: '2026-09-02',
      },
      {
        programId: 21,
        title: 'Mathematics',
        type: 'minor',
        parentTitle: null,
        requiredCreditHours: 18,
        declaredOn: '2026-09-15',
      },
    ],
    currentTerm: {
      termId: current.termId,
      name: current.name,
      courseCount: currentSections.length,
      creditHours: currentSections.reduce((sum, s) => sum + s.creditHours, 0),
    },
    creditsEarned: passed.reduce((sum, s) => sum + s.creditHours, 0),
    cumulativeGpa: attempted > 0 ? Math.round((qualityPoints / attempted) * 100) / 100 : null,
  };
}

export const mockClient: LmsApi = {
  getCurrentUser: () => delay(user),
  getProfile: () => delay(buildProfile()),
  getTerms: () => delay(terms),
  getEnrolledSections: (termId) => delay(sections.filter((s) => s.termId === termId)),
  getTodos: () => delay(todos()),

  getScheduleForDay: (isoDate) => {
    const day = dayCodeFor(parseISODate(isoDate));
    const term =
      terms.find((t) => isoDate >= t.startDate && isoDate <= t.endDate) ??
      terms.find((t) => t.termId === FALLBACK_TERM_ID)!;
    const entries: ScheduleEntry[] = sections
      .filter((s) => s.termId === term.termId)
      .flatMap((s) =>
        s.meetings
          .filter((m) => m.day === day)
          .map((m) => ({
            crn: s.crn,
            subjectCode: s.subjectCode,
            courseNumber: s.courseNumber,
            title: s.title,
            start: m.start,
            end: m.end,
            room: m.room,
            instructor: s.instructors[0]?.name ?? '',
          })),
      )
      .sort((a, b) => a.start.localeCompare(b.start));
    return delay(entries);
  },
};
