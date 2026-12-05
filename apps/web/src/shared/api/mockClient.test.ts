import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockClient } from './mockClient';

describe('mock API', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('computes GPA and credits from completed terms', async () => {
    const p = await mockClient.getProfile();
    expect(p.cumulativeGpa).toBe(3.74);
    expect(p.creditsEarned).toBe(14);
    expect(p.currentTerm).toMatchObject({ name: 'Fall 2026', courseCount: 5, creditHours: 17 });
  });

  it("returns Friday's classes in time order", async () => {
    const day = await mockClient.getScheduleForDay('2026-12-04');
    expect(day.map((e) => `${e.subjectCode} ${e.start}`)).toEqual(['CSCI 09:00', 'ENGL 11:00', 'BIOL 13:00']);
  });

  it('returns copies, so callers cannot change the mock data', async () => {
    const first = await mockClient.getTerms();
    first[0]!.name = 'changed';
    expect((await mockClient.getTerms())[0]!.name).not.toBe('changed');
  });
});
