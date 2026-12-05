import { type CSSProperties, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSchedule } from '@/shared/api/hooks';
import { addDays, fmtRange, hhmmToMinutes, hueFor, toISODate } from '@/shared/lib/format';
import { coursePath } from '@/shared/navigation/pages';
import { TextButton } from '@/shared/ui/Button';
import { IconButton } from '@/shared/ui/IconButton';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/ui/icons';
import p from './Panel.module.css';
import s from './SchedulePanel.module.css';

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
const offsetHours = (minutes: number) => Math.min(Math.max(minutes / 60 - START_HOUR, 0), END_HOUR - START_HOUR);

export function SchedulePanel() {
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const day = addDays(now, offset);
  const query = useSchedule(toISODate(day));

  const dayLabel = day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNow = offset === 0 && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const entries = query.data ?? [];
  const outside = entries.filter(
    (e) => hhmmToMinutes(e.end) <= START_HOUR * 60 || hhmmToMinutes(e.start) >= END_HOUR * 60,
  );

  return (
    <section className={p.panel} aria-labelledby="schedule-title">
      <div className={p.head}>
        <h2 id="schedule-title" className={p.title}>
          Schedule
        </h2>
        <div className={s.dayNav}>
          <IconButton size="sm" onClick={() => setOffset((o) => o - 1)} aria-label="Previous day">
            <ChevronLeftIcon width={16} height={16} />
          </IconButton>
          {offset !== 0 && <TextButton onClick={() => setOffset(0)}>Today</TextButton>}
          <IconButton size="sm" onClick={() => setOffset((o) => o + 1)} aria-label="Next day">
            <ChevronRightIcon width={16} height={16} />
          </IconButton>
        </div>
      </div>
      <p className={s.dayLabel} aria-live="polite">
        {offset === 0 ? 'Today · ' : ''}
        {dayLabel}
      </p>

      <div className={s.sched} style={{ '--rows': HOURS.length } as CSSProperties}>
        <div className={s.hours} aria-hidden="true">
          {HOURS.map((h) => (
            <div key={h} className={s.hour}>
              <span>{hourLabel(h)}</span>
            </div>
          ))}
        </div>

        <ol className={s.events} aria-label={`Classes on ${dayLabel}`}>
          {entries.map((e) => {
            const top = offsetHours(hhmmToMinutes(e.start));
            const height = offsetHours(hhmmToMinutes(e.end)) - top;
            if (height <= 0) return null;
            return (
              <li
                key={`${e.crn}-${e.start}`}
                className={s.event}
                style={{ '--top': top, '--len': height, '--h': hueFor(e.subjectCode) } as CSSProperties}
              >
                <Link to={coursePath(e.crn)}>
                  <span className={s.eventTitle}>
                    {e.subjectCode} {e.courseNumber} · {e.title}
                  </span>
                  <span className={s.eventMeta}>
                    {fmtRange(e.start, e.end)}
                    {e.room ? ` · ${e.room}` : ''}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        {showNow && (
          <div className={s.now} style={{ '--top': offsetHours(nowMinutes) } as CSSProperties} aria-hidden="true" />
        )}

        {!query.isPending && entries.length === 0 && <p className={s.empty}>No classes</p>}
      </div>

      {outside.length > 0 && (
        <p className={p.note}>
          Also: {outside.map((e) => `${e.subjectCode} ${e.courseNumber} ${fmtRange(e.start, e.end)}`).join(', ')}
        </p>
      )}
    </section>
  );
}
