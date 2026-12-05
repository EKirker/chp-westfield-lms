import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSections, useTerms } from '../api/hooks';
import type { Term } from '../api/types';
import { toISODate } from '../lib/format';
import { readStorage, writeStorage } from '../lib/storage';
import { useSettings } from '../lib/settings';
import { CourseCard, CourseRow, CourseSkeleton } from '../components/CourseViews';
import { GridIcon, ListIcon, SearchIcon } from '../components/Icons';
import { SchedulePanel } from '../components/SchedulePanel';
import { SidebarToggle } from '../components/SidebarToggle';
import { TodoPanel } from '../components/TodoPanel';

type ViewMode = 'list' | 'grid';

/** The term containing today, else the most recent one that has started, else the first. */
function pickDefaultTerm(terms: Term[]): number | null {
  const today = toISODate(new Date());
  const current = terms.find((t) => today >= t.startDate && today <= t.endDate);
  if (current) return current.termId;
  const started = terms.filter((t) => t.startDate <= today).sort((a, b) => b.startDate.localeCompare(a.startDate));
  return started[0]?.termId ?? terms[0]?.termId ?? null;
}

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const { todo: showTodo, schedule: showSchedule } = settings.homePanels;
  const terms = useTerms();
  const termList = terms.data ?? [];

  const termParam = Number(params.get('term'));
  const termId = termList.some((t) => t.termId === termParam) ? termParam : pickDefaultTerm(termList);
  const term = termList.find((t) => t.termId === termId);

  const q = params.get('q') ?? '';
  const [storedView] = useState<ViewMode>(() => readStorage<ViewMode>('lms.homeView', 'list'));
  const viewParam = params.get('view');
  const view: ViewMode = viewParam === 'grid' || viewParam === 'list' ? viewParam : storedView;

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const setView = (v: ViewMode) => {
    writeStorage('lms.homeView', v);
    setParam('view', v);
  };

  const sections = useSections(termId);
  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = sections.data ?? [];
    if (words.length === 0) return all;
    return all.filter((s) => {
      const hay = `${s.subjectCode} ${s.courseNumber} ${s.subjectCode}${s.courseNumber} ${s.title} ${s.instructors
        .map((i) => i.name)
        .join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [sections.data, q]);

  const credits = filtered.reduce((sum, s) => sum + s.creditHours, 0);
  const loading = terms.isPending || sections.isPending;
  const error = terms.error ?? sections.error;

  return (
    <div className="home" data-rail={showTodo || showSchedule ? 'shown' : 'none'}>
      <div className="home__center">
        <header className="home__header">
          <h1 className="sr-only">Home: my courses</h1>
          <SidebarToggle />

          <label className="select-pill">
            <span className="select-pill__label">Semester</span>
            <select
              value={termId ?? ''}
              onChange={(e) => setParam('term', e.target.value)}
              disabled={termList.length === 0}
            >
              {termList.map((t) => <option key={t.termId} value={t.termId}>{t.name}</option>)}
            </select>
          </label>

          <div className="search">
            <SearchIcon width={18} height={18} />
            <label htmlFor="course-search" className="sr-only">Filter courses by class or professor name</label>
            <input
              id="course-search"
              type="search"
              value={q}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder="Name"
              autoComplete="off"
            />
          </div>

          <div className="view-toggle" role="group" aria-label="Course layout">
            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} title="List view">
              <ListIcon /><span className="sr-only">List view</span>
            </button>
            <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')} title="Grid view">
              <GridIcon /><span className="sr-only">Grid view</span>
            </button>
          </div>
        </header>

        <p className="home__summary" aria-live="polite">
          {!loading && term && (
            <>
              {filtered.length} {filtered.length === 1 ? 'course' : 'courses'} · {term.name}
              {credits > 0 && ` · ${credits} credit hours`}
              {q && ` · matching “${q}”`}
            </>
          )}
        </p>

        {error ? (
          <div className="state-box" role="alert">
            <p>Couldn’t load your courses.</p>
            <button type="button" className="btn" onClick={() => { void terms.refetch(); void sections.refetch(); }}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <ul className={`courses courses--${view}`} aria-busy="true" aria-label="Loading courses">
            {Array.from({ length: view === 'list' ? 5 : 6 }, (_, i) => <li key={i}><CourseSkeleton view={view} /></li>)}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            {q ? (
              <>
                <p>No courses match “{q}”.</p>
                <button type="button" className="btn" onClick={() => setParam('q', null)}>Clear filter</button>
              </>
            ) : (
              <p>You aren’t enrolled in any courses for {term?.name ?? 'this semester'}.</p>
            )}
          </div>
        ) : (
          <ul className={`courses courses--${view}`}>
            {filtered.map((s) => (
              <li key={s.crn}>{view === 'list' ? <CourseRow s={s} /> : <CourseCard s={s} />}</li>
            ))}
          </ul>
        )}
      </div>

      {(showTodo || showSchedule) && (
        <aside className="home__rail" aria-label={showTodo && showSchedule ? 'To-do and schedule' : showTodo ? 'To-do' : 'Schedule'}>
          {showTodo && <TodoPanel />}
          {showSchedule && <SchedulePanel />}
        </aside>
      )}
    </div>
  );
}
