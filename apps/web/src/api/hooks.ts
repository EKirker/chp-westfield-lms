import { useQuery } from '@tanstack/react-query';
import { api } from './index';

export const useCurrentUser = () => useQuery({ queryKey: ['me'], queryFn: () => api.getCurrentUser() });
export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api.getProfile() });
export const useTerms = () => useQuery({ queryKey: ['terms'], queryFn: () => api.getTerms() });
export const useSections = (termId: number | null) =>
  useQuery({
    queryKey: ['sections', termId],
    queryFn: () => api.getEnrolledSections(termId as number),
    enabled: termId !== null,
  });
export const useTodos = () => useQuery({ queryKey: ['todos'], queryFn: () => api.getTodos() });
export const useSchedule = (isoDate: string) =>
  useQuery({ queryKey: ['schedule', isoDate], queryFn: () => api.getScheduleForDay(isoDate) });
