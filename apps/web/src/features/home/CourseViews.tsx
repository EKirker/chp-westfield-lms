import type { CourseSection } from '@lms/shared';
import { Link } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import { meetingSummary } from '@/shared/lib/format';
import { coursePath } from '@/shared/navigation/pages';
import { Chip, Tag } from '@/shared/ui/Chip';
import { Skeleton } from '@/shared/ui/Skeleton';
import { CourseThumb } from './CourseThumb';
import s from './CourseViews.module.css';

const profName = (c: CourseSection) =>
  c.instructors.find((i) => i.isPrimary)?.name ?? c.instructors[0]?.name ?? 'Staff';

const METHOD_LABEL: Record<CourseSection['instructionalMethod'], string | null> = {
  in_person: null,
  hybrid: 'Hybrid',
  online_sync: 'Online · live',
  online_async: 'Online',
};

function CourseInfo({ c }: { c: CourseSection }) {
  const method = METHOD_LABEL[c.instructionalMethod];
  return (
    <div className={s.info}>
      <h2 className={s.title}>
        <span className={s.code}>
          {c.subjectCode} {c.courseNumber}
        </span>
        {c.title}
      </h2>
      <p className={s.prof}>{profName(c)}</p>
      <p className={s.time}>
        {meetingSummary(c.meetings)}
        {method && <Tag>{method}</Tag>}
      </p>
    </div>
  );
}

/** List view: thumbnail · class/prof/time · Announcements/Assignments/Grades (sketch 1). */
export function CourseRow({ c }: { c: CourseSection }) {
  const base = coursePath(c.crn);
  return (
    <article className={s.row}>
      <Link to={base} className={s.rowThumb} tabIndex={-1} aria-hidden="true">
        <CourseThumb subjectCode={c.subjectCode} courseNumber={c.courseNumber} />
      </Link>
      <Link to={base} className={s.rowInfo}>
        <CourseInfo c={c} />
      </Link>
      <ul className={s.links}>
        <li>
          <Link to={coursePath(c.crn, 'announcements')}>
            Announcements
            {c.unreadAnnouncements > 0 && (
              <Chip tone="accent" className={s.linkChip}>
                {c.unreadAnnouncements} new
              </Chip>
            )}
          </Link>
        </li>
        <li>
          <Link to={coursePath(c.crn, 'assignments')}>
            Assignments
            {c.assignmentsDueSoon > 0 && (
              <Chip tone="warn" className={s.linkChip}>
                {c.assignmentsDueSoon} due soon
              </Chip>
            )}
          </Link>
        </li>
        <li>
          <Link to={coursePath(c.crn, 'grades')}>
            Grades
            {c.currentGrade && (
              <Chip className={s.linkChip}>
                {c.currentGrade.percent.toFixed(1)}% · {c.currentGrade.letter}
              </Chip>
            )}
          </Link>
        </li>
      </ul>
    </article>
  );
}

/** Grid view: compact card with thumbnail + class/prof/time (sketch 2). */
export function CourseCard({ c }: { c: CourseSection }) {
  return (
    <Link to={coursePath(c.crn)} className={s.card}>
      <CourseThumb subjectCode={c.subjectCode} courseNumber={c.courseNumber} />
      <CourseInfo c={c} />
    </Link>
  );
}

export function CourseSkeleton({ view }: { view: 'list' | 'grid' }) {
  return (
    <div className={view === 'list' ? cx(s.row, s.skeletonRow) : s.card} aria-hidden="true">
      <Skeleton className={s.skeletonThumb} />
      <div className={s.info}>
        <Skeleton variant="line" width="70%" />
        <Skeleton variant="line" width="45%" />
        <Skeleton variant="line" width="55%" />
      </div>
    </div>
  );
}
