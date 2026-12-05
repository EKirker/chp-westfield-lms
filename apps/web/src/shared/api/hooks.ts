import { useQuery } from '@tanstack/react-query';
import { api } from './client';

/** Every cache key in one place, so invalidating after a change can't miss one. */
export const queryKeys = {
  me: ['me'] as const,
  profile: ['profile'] as const,
  terms: ['terms'] as const,
  sections: (termId: number | null) => ['sections', termId] as const,
  todos: ['todos'] as const,
  schedule: (isoDate: string) => ['schedule', isoDate] as const,
};

export const useCurrentUser = () => useQuery({ queryKey: queryKeys.me, queryFn: () => api.getCurrentUser() });
export const useProfile = () => useQuery({ queryKey: queryKeys.profile, queryFn: () => api.getProfile() });
export const useTerms = () => useQuery({ queryKey: queryKeys.terms, queryFn: () => api.getTerms() });
export const useSections = (termId: number | null) =>
  useQuery({
    queryKey: queryKeys.sections(termId),
    queryFn: () => api.getEnrolledSections(termId as number),
    enabled: termId !== null,
  });
export const useTodos = () => useQuery({ queryKey: queryKeys.todos, queryFn: () => api.getTodos() });
export const useSchedule = (isoDate: string) =>
  useQuery({ queryKey: queryKeys.schedule(isoDate), queryFn: () => api.getScheduleForDay(isoDate) });
