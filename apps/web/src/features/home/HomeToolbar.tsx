import type { Term } from '@lms/shared';
import { SidebarToggle } from '@/shared/layout/SidebarToggle';
import { GridIcon, ListIcon, SearchIcon } from '@/shared/ui/icons';
import s from './HomeToolbar.module.css';

export type ViewMode = 'list' | 'grid';

interface Props {
  terms: Term[];
  termId: number | null;
  onTermChange: (termId: string) => void;
  query: string;
  onQueryChange: (q: string) => void;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
}

/** Semester picker, name filter and list/grid toggle across the top of Home. */
export function HomeToolbar({ terms, termId, onTermChange, query, onQueryChange, view, onViewChange }: Props) {
  return (
    <header className={s.header}>
      <h1 className="sr-only">Home: my courses</h1>
      <SidebarToggle />

      <label className={s.selectPill}>
        <span className={s.selectLabel}>Semester</span>
        <select
          className={s.select}
          value={termId ?? ''}
          onChange={(e) => onTermChange(e.target.value)}
          disabled={terms.length === 0}
        >
          {terms.map((t) => (
            <option key={t.termId} value={t.termId}>
              {t.name}
            </option>
          ))}
        </select>
      </label>

      <div className={s.search}>
        <SearchIcon width={18} height={18} />
        <label htmlFor="course-search" className="sr-only">
          Filter courses by class or professor name
        </label>
        <input
          id="course-search"
          className={s.searchInput}
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Name"
          autoComplete="off"
        />
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: an ARIA group of toggle buttons, not a form fieldset */}
      <div className={s.viewToggle} role="group" aria-label="Course layout">
        <button type="button" aria-pressed={view === 'list'} onClick={() => onViewChange('list')} title="List view">
          <ListIcon />
          <span className="sr-only">List view</span>
        </button>
        <button type="button" aria-pressed={view === 'grid'} onClick={() => onViewChange('grid')} title="Grid view">
          <GridIcon />
          <span className="sr-only">Grid view</span>
        </button>
      </div>
    </header>
  );
}
