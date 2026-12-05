import type { CourseSection, ScheduleEntry, StudentProfile, Term, TodoItem, User } from './domain';

/**
 * Everything the web app can ask the backend for. The web app has two implementations:
 * a mock (in-memory data) and an HTTP client for the real API. Add a method here first,
 * then implement it in both; the compiler points at every place that needs updating.
 */
export interface LmsApi {
  getCurrentUser(): Promise<User>;
  getProfile(): Promise<StudentProfile>;
  getTerms(): Promise<Term[]>;
  getEnrolledSections(termId: number): Promise<CourseSection[]>;
  getTodos(): Promise<TodoItem[]>;
  getScheduleForDay(isoDate: string): Promise<ScheduleEntry[]>;
}
