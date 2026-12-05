import { Link } from 'react-router-dom';
import type { CourseSection } from '../api/types';
import { meetingSummary } from '../lib/format';
import { CourseThumb } from './CourseThumb';

const profName = (s: CourseSection) =>
  s.instructors.find((i) => i.isPrimary)?.name ?? s.instructors[0]?.name ?? 'Staff';

const METHOD_LABEL: Record<CourseSection['instructionalMethod'], string | null> = {
  in_person: null,
  hybrid: 'Hybrid',
  online_sync: 'Online · live',
  online_async: 'Online',
};

function CourseInfo({ s, headingTag: H }: { s: CourseSection; headingTag: 'h2' | 'h3' }) {
  const method = METHOD_LABEL[s.instructionalMethod];
  return (
    <div className="course-info">
      <H className="course-info__title">
        <span className="course-info__code">{s.subjectCode} {s.courseNumber}</span>
        {s.title}
      </H>
      <p className="course-info__prof">{profName(s)}</p>
      <p className="course-info__time">
        {meetingSummary(s.meetings)}
        {method && <span className="tag">{method}</span>}
      </p>
    </div>
  );
}

/** List view: thumbnail · class/prof/time · Announcements/Assignments/Grades (sketch 1). */
export function CourseRow({ s }: { s: CourseSection }) {
  const base = `/courses/${s.crn}`;
  return (
    <article className="course-row">
      <Link to={base} className="course-row__thumb" tabIndex={-1} aria-hidden="true">
        <CourseThumb subjectCode={s.subjectCode} courseNumber={s.courseNumber} />
      </Link>
      <Link to={base} className="course-row__info">
        <CourseInfo s={s} headingTag="h2" />
      </Link>
      <ul className="course-links">
        <li>
          <Link to={`${base}/announcements`}>
            Announcements
            {s.unreadAnnouncements > 0 && <span className="chip chip--accent">{s.unreadAnnouncements} new</span>}
          </Link>
        </li>
        <li>
          <Link to={`${base}/assignments`}>
            Assignments
            {s.assignmentsDueSoon > 0 && <span className="chip chip--warn">{s.assignmentsDueSoon} due soon</span>}
          </Link>
        </li>
        <li>
          <Link to={`${base}/grades`}>
            Grades
            {s.currentGrade && (
              <span className="chip">{s.currentGrade.percent.toFixed(1)}% · {s.currentGrade.letter}</span>
            )}
          </Link>
        </li>
      </ul>
    </article>
  );
}

/** Grid view: compact card with thumbnail + class/prof/time (sketch 2). */
export function CourseCard({ s }: { s: CourseSection }) {
  return (
    <Link to={`/courses/${s.crn}`} className="course-card">
      <CourseThumb subjectCode={s.subjectCode} courseNumber={s.courseNumber} />
      <CourseInfo s={s} headingTag="h2" />
    </Link>
  );
}

export function CourseSkeleton({ view }: { view: 'list' | 'grid' }) {
  return (
    <div className={view === 'list' ? 'course-row skeleton-card' : 'course-card skeleton-card'} aria-hidden="true">
      <div className="thumb skeleton" />
      <div className="course-info">
        <div className="skeleton skeleton--line" style={{ width: '70%' }} />
        <div className="skeleton skeleton--line" style={{ width: '45%' }} />
        <div className="skeleton skeleton--line" style={{ width: '55%' }} />
      </div>
    </div>
  );
}
