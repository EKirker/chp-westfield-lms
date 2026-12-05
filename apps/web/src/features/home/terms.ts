import type { Term } from '@lms/shared';
import { toISODate } from '@/shared/lib/format';

/** The term containing today, else the most recent one that has started, else the first. */
export function pickDefaultTerm(terms: Term[], today: Date = new Date()): number | null {
  const iso = toISODate(today);
  const current = terms.find((t) => iso >= t.startDate && iso <= t.endDate);
  if (current) return current.termId;
  const started = terms.filter((t) => t.startDate <= iso).sort((a, b) => b.startDate.localeCompare(a.startDate));
  return started[0]?.termId ?? terms[0]?.termId ?? null;
}
