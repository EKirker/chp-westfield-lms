import type { DayCode, Meeting } from '@lms/shared';

const DAY_ORDER: DayCode[] = ['M', 'T', 'W', 'R', 'F', 'S', 'U'];

export function fmtTime(hhmm: string, withMeridiem = true): string {
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const base = `${h12}:${String(m).padStart(2, '0')}`;
  return withMeridiem ? `${base} ${h >= 12 ? 'PM' : 'AM'}` : base;
}

/** "9:00–9:50 AM", or "11:30 AM–12:45 PM" when the meridiem changes. */
export function fmtRange(start: string, end: string): string {
  const sameMeridiem = Number(start.split(':')[0]) >= 12 === Number(end.split(':')[0]) >= 12;
  return sameMeridiem ? `${fmtTime(start, false)}–${fmtTime(end)}` : `${fmtTime(start)}–${fmtTime(end)}`;
}

/** "MWF 9:00–9:50 AM · F 1:00–3:50 PM" */
export function meetingSummary(meetings: Meeting[]): string {
  if (meetings.length === 0) return 'Online / no scheduled meetings';
  const groups = new Map<string, DayCode[]>();
  for (const m of meetings) {
    const key = `${m.start}|${m.end}`;
    groups.set(key, [...(groups.get(key) ?? []), m.day]);
  }
  const firstDay = (days: DayCode[]) => Math.min(...days.map((d) => DAY_ORDER.indexOf(d)));
  return [...groups.entries()]
    .sort(([ka, da], [kb, db]) => firstDay(da) - firstDay(db) || ka.localeCompare(kb))
    .map(([key, days]) => {
      const [start, end] = key.split('|');
      const dayStr = [...days].sort((x, y) => DAY_ORDER.indexOf(x) - DAY_ORDER.indexOf(y)).join('');
      return `${dayStr} ${fmtRange(start, end)}`;
    })
    .join(' · ');
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

const JS_DAY_TO_CODE: DayCode[] = ['U', 'M', 'T', 'W', 'R', 'F', 'S'];
export const dayCodeFor = (d: Date): DayCode => JS_DAY_TO_CODE[d.getDay()];

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Friendly due-date text in the viewer's local time zone. */
export function formatDue(iso: string | null, now = new Date()): { text: string; overdue: boolean } | null {
  if (!iso) return null;
  const due = new Date(iso);
  const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((dayStart(due) - dayStart(now)) / 86_400_000);
  const time = due.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (due.getTime() < now.getTime()) return { text: 'Overdue', overdue: true };
  if (days === 0) return { text: `Today, ${time}`, overdue: false };
  if (days === 1) return { text: `Tomorrow, ${time}`, overdue: false };
  if (days < 7) {
    return { text: `${due.toLocaleDateString([], { weekday: 'short' })}, ${time}`, overdue: false };
  }
  return { text: due.toLocaleDateString([], { month: 'short', day: 'numeric' }), overdue: false };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Stable hue (0-359) per subject code so a course keeps its color everywhere. */
const SUBJECT_HUES: Record<string, number> = {
  CSCI: 22,
  MATH: 345,
  ENGL: 228,
  PSYC: 178,
  BIOL: 105,
  HIST: 40,
  COMM: 290,
  PHIL: 200,
};

export function hueFor(subjectCode: string): number {
  if (subjectCode in SUBJECT_HUES) return SUBJECT_HUES[subjectCode]!;
  const palette = [215, 165, 20, 285, 340, 45, 105, 255];
  let h = 0;
  for (const ch of subjectCode) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length]!;
}
