import type { CourseSection, LmsApi, ScheduleEntry, StudentProfile, Term, TodoItem, User } from '@lms/shared';

/** Base URL of the API. In development Vite proxies /api to the API server (vite.config.ts). */
const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path, { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!res.ok) {
    // The API sends { code, message } for errors (toHttpError in apps/api).
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    throw new ApiError(res.status, body?.code ?? 'HTTP_ERROR', body?.message ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

/**
 * Real API client. Response bodies are trusted to match @lms/shared types for now; the next
 * step is validating them at this boundary (e.g. with zod schemas in packages/shared).
 */
export const httpClient: LmsApi = {
  getCurrentUser: () => get<User>('/me'),
  getProfile: () => get<StudentProfile>('/me/profile'),
  getTerms: () => get<Term[]>('/terms'),
  getEnrolledSections: (termId) => get<CourseSection[]>(`/me/sections?term=${encodeURIComponent(termId)}`),
  getTodos: () => get<TodoItem[]>('/me/todos'),
  getScheduleForDay: (isoDate) => get<ScheduleEntry[]>(`/me/schedule?date=${encodeURIComponent(isoDate)}`),
};
