import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSections, useTerms } from '@/shared/api/hooks';
import { cx } from '@/shared/lib/cx';
import { readStorage, writeStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/lib/storageKeys';
import { useSettings } from '@/shared/preferences/settings';
import { Button } from '@/shared/ui/Button';
import { StateBox } from '@/shared/ui/StateBox';
import { CourseCard, CourseRow, CourseSkeleton } from './CourseViews';
import s from './HomePage.module.css';
import { HomeToolbar, type ViewMode } from './HomeToolbar';
import { SchedulePanel } from './SchedulePanel';
import { pickDefaultTerm } from './terms';
import { TodoPanel } from './TodoPanel';

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const { settings } = useSettings();
  const { todo: showTodo, schedule: showSchedule } = settings.homePanels;
  const terms = useTerms();
  const termList = terms.data ?? [];

  // Semester, filter and view live in the URL so a view can be bookmarked or shared.
  const termParam = Number(params.get('term'));
  const termId = termList.some((t) => t.termId === termParam) ? termParam : pickDefaultTerm(termList);
  const term = termList.find((t) => t.termId === termId);

  const q = params.get('q') ?? '';
  const [storedView] = useState<ViewMode>(() => readStorage<ViewMode>(STORAGE_KEYS.homeView, 'list'));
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
    writeStorage(STORAGE_KEYS.homeView, v);
    setParam('view', v);
  };

  const sections = useSections(termId);
  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = sections.data ?? [];
    if (words.length === 0) return all;
    return all.filter((c) => {
      const hay = `${c.subjectCode} ${c.courseNumber} ${c.subjectCode}${c.courseNumber} ${c.title} ${c.instructors
        .map((i) => i.name)
        .join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [sections.data, q]);

  const credits = filtered.reduce((sum, c) => sum + c.creditHours, 0);
  const loading = terms.isPending || sections.isPending;
  const error = terms.error ?? sections.error;
  const listClass = cx(s.courses, view === 'list' ? s.list : s.grid);

  return (
    <div className={s.home} data-rail={showTodo || showSchedule ? 'shown' : 'none'}>
      <div className={s.center}>
        <HomeToolbar
          terms={termList}
          termId={termId}
          onTermChange={(id) => setParam('term', id)}
          query={q}
          onQueryChange={(value) => setParam('q', value)}
          view={view}
          onViewChange={setView}
        />

        <p className={s.summary} aria-live="polite">
          {!loading && term && (
            <>
              {filtered.length} {filtered.length === 1 ? 'course' : 'courses'} · {term.name}
              {credits > 0 && ` · ${credits} credit hours`}
              {q && ` · matching “${q}”`}
            </>
          )}
        </p>

        {error ? (
          <StateBox role="alert" className={s.stateBox}>
            <p>Couldn’t load your courses.</p>
            <Button
              onClick={() => {
                void terms.refetch();
                void sections.refetch();
              }}
            >
              Try again
            </Button>
          </StateBox>
        ) : loading ? (
          <ul className={listClass} aria-busy="true" aria-label="Loading courses">
            {Array.from({ length: view === 'list' ? 5 : 6 }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
              <li key={i}>
                <CourseSkeleton view={view} />
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <StateBox className={s.stateBox}>
            {q ? (
              <>
                <p>No courses match “{q}”.</p>
                <Button onClick={() => setParam('q', null)}>Clear filter</Button>
              </>
            ) : (
              <p>You aren’t enrolled in any courses for {term?.name ?? 'this semester'}.</p>
            )}
          </StateBox>
        ) : (
          <ul className={listClass}>
            {filtered.map((c) => (
              <li key={c.crn}>{view === 'list' ? <CourseRow c={c} /> : <CourseCard c={c} />}</li>
            ))}
          </ul>
        )}
      </div>

      {(showTodo || showSchedule) && (
        <aside
          className={s.rail}
          aria-label={showTodo && showSchedule ? 'To-do and schedule' : showTodo ? 'To-do' : 'Schedule'}
        >
          {showTodo && <TodoPanel />}
          {showSchedule && <SchedulePanel />}
        </aside>
      )}
    </div>
  );
}
