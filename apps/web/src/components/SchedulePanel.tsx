import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useSchedule } from '../api/hooks';
import { addDays, fmtRange, hhmmToMinutes, hueFor, toISODate } from '../lib/format';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

const START_HOUR = 8; // matches the sketch: 8 … 4
const END_HOUR = 17;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? 'PM' : 'AM'}`;

function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Fractional hours from the top of the grid, clamped to the visible window. */
const offsetHours = (minutes: number) =>
  Math.min(Math.max(minutes / 60 - START_HOUR, 0), END_HOUR - START_HOUR);

export function SchedulePanel() {
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const day = addDays(now, offset);
  const iso = toISODate(day);
  const query = useSchedule(iso);

  const dayLabel = day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNow = offset === 0 && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const entries = query.data ?? [];
  const outside = entries.filter(
    (e) => hhmmToMinutes(e.end) <= START_HOUR * 60 || hhmmToMinutes(e.start) >= END_HOUR * 60,
  );

  return (
    <section className="panel panel--schedule" aria-labelledby="schedule-title">
      <div className="panel__head">
        <h2 id="schedule-title" className="panel__title">Schedule</h2>
        <div className="day-nav">
          <button type="button" className="icon-btn icon-btn--sm" onClick={() => setOffset((o) => o - 1)} aria-label="Previous day">
            <ChevronLeftIcon width={16} height={16} />
          </button>
          {offset !== 0 && (
            <button type="button" className="link-btn" onClick={() => setOffset(0)}>Today</button>
          )}
          <button type="button" className="icon-btn icon-btn--sm" onClick={() => setOffset((o) => o + 1)} aria-label="Next day">
            <ChevronRightIcon width={16} height={16} />
          </button>
        </div>
      </div>
      <p className="day-label" aria-live="polite">
        {offset === 0 ? 'Today · ' : ''}{dayLabel}
      </p>

      <div className="sched" style={{ '--rows': HOURS.length } as CSSProperties}>
        <div className="sched__hours" aria-hidden="true">
          {HOURS.map((h) => (
            <div key={h} className="sched__hour"><span>{hourLabel(h)}</span></div>
          ))}
        </div>

        <ol className="sched__events" aria-label={`Classes on ${dayLabel}`}>
          {entries.map((e) => {
            const top = offsetHours(hhmmToMinutes(e.start));
            const height = offsetHours(hhmmToMinutes(e.end)) - top;
            if (height <= 0) return null;
            return (
              <li key={`${e.crn}-${e.start}`} className="sched__event"
                style={{ '--top': top, '--len': height, '--h': hueFor(e.subjectCode) } as CSSProperties}>
                <Link to={`/courses/${e.crn}`}>
                  <span className="sched__event-title">{e.subjectCode} {e.courseNumber} · {e.title}</span>
                  <span className="sched__event-meta">{fmtRange(e.start, e.end)}{e.room ? ` · ${e.room}` : ''}</span>
                </Link>
              </li>
            );
          })}
        </ol>

        {showNow && (
          <div className="sched__now" style={{ '--top': offsetHours(nowMinutes) } as CSSProperties} aria-hidden="true" />
        )}

        {!query.isPending && entries.length === 0 && (
          <p className="sched__empty">No classes</p>
        )}
      </div>

      {outside.length > 0 && (
        <p className="empty-note">
          Also: {outside.map((e) => `${e.subjectCode} ${e.courseNumber} ${fmtRange(e.start, e.end)}`).join(', ')}
        </p>
      )}
    </section>
  );
}
