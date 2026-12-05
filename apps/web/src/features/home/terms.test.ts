import type { Term } from '@lms/shared';
import { describe, expect, it } from 'vitest';
import { pickDefaultTerm } from './terms';

const terms: Term[] = [
  { termId: 3, name: 'Spring 2027', startDate: '2027-01-25', endDate: '2027-05-14' },
  { termId: 2, name: 'Fall 2026', startDate: '2026-08-31', endDate: '2026-12-18' },
  { termId: 1, name: 'Spring 2026', startDate: '2026-01-26', endDate: '2026-05-15' },
];

describe('pickDefaultTerm', () => {
  it('picks the term in progress', () => {
    expect(pickDefaultTerm(terms, new Date(2026, 11, 4))).toBe(2);
  });
  it('picks the most recent term during a break', () => {
    expect(pickDefaultTerm(terms, new Date(2026, 11, 28))).toBe(2);
    expect(pickDefaultTerm(terms, new Date(2026, 5, 15))).toBe(1);
  });
  it('picks the first term before any has started, and null with no terms', () => {
    expect(pickDefaultTerm(terms, new Date(2025, 0, 1))).toBe(3);
    expect(pickDefaultTerm([], new Date())).toBeNull();
  });
});
