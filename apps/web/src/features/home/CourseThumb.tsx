import type { CSSProperties } from 'react';
import { hueFor } from '@/shared/lib/format';
import s from './CourseThumb.module.css';

/** Colored tile with the course code. Size comes from the --thumb-w variable set by the parent. */
export function CourseThumb({ subjectCode, courseNumber }: { subjectCode: string; courseNumber: string }) {
  return (
    <div className={s.thumb} style={{ '--h': hueFor(subjectCode) } as CSSProperties} aria-hidden="true">
      <span className={s.subject}>{subjectCode}</span>
      <span className={s.number}>{courseNumber}</span>
    </div>
  );
}
