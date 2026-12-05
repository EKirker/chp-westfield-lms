import { describe, expect, it } from 'vitest';
import { fmtRange, formatDue, hueFor, initials, meetingSummary } from './format';

describe('fmtRange', () => {
  it('writes the meridiem once when both times share it', () => {
    expect(fmtRange('09:00', '09:50')).toBe('9:00–9:50 AM');
  });
  it('writes both meridiems when the range crosses noon', () => {
    expect(fmtRange('11:30', '12:45')).toBe('11:30 AM–12:45 PM');
  });
});

describe('meetingSummary', () => {
  it('groups days that share a time, in weekday order', () => {
    const days = ['F', 'M', 'W'] as const;
    expect(meetingSummary(days.map((day) => ({ day, start: '09:00', end: '09:50', room: null })))).toBe(
      'MWF 9:00–9:50 AM',
    );
  });
  it('orders groups by their first day, not by time', () => {
    expect(
      meetingSummary([
        { day: 'F', start: '13:00', end: '15:50', room: null },
        { day: 'M', start: '14:00', end: '14:50', room: null },
        { day: 'W', start: '14:00', end: '14:50', room: null },
      ]),
    ).toBe('MW 2:00–2:50 PM · F 1:00–3:50 PM');
  });
  it('explains sections with no meetings', () => {
    expect(meetingSummary([])).toBe('Online / no scheduled meetings');
  });
});

describe('formatDue', () => {
  const now = new Date(2026, 11, 4, 10, 0); // Fri Dec 4 2026, 10:00 local
  it('is null without a date', () => {
    expect(formatDue(null, now)).toBeNull();
  });
  it('flags past dates as overdue', () => {
    expect(formatDue(new Date(2026, 11, 4, 9, 0).toISOString(), now)).toEqual({ text: 'Overdue', overdue: true });
  });
  it('says Today and Tomorrow', () => {
    expect(formatDue(new Date(2026, 11, 4, 23, 59).toISOString(), now)?.text).toMatch(/^Today, /);
    expect(formatDue(new Date(2026, 11, 5, 23, 59).toISOString(), now)?.text).toMatch(/^Tomorrow, /);
  });
});

describe('hueFor', () => {
  it('gives every current subject its own color', () => {
    const hues = ['CSCI', 'MATH', 'ENGL', 'PSYC', 'BIOL', 'HIST', 'COMM', 'PHIL'].map(hueFor);
    expect(new Set(hues).size).toBe(hues.length);
  });
  it('is stable for unknown subjects', () => {
    expect(hueFor('ARTS')).toBe(hueFor('ARTS'));
  });
});

it('initials uses the first two words', () => {
  expect(initials('Jordan Ellis')).toBe('JE');
  expect(initials('  ada  lovelace byron ')).toBe('AL');
});
