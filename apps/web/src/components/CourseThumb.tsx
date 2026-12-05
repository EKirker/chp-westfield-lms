import type { CSSProperties } from 'react';
import { hueFor } from '../lib/format';

export function CourseThumb({ subjectCode, courseNumber }: { subjectCode: string; courseNumber: string }) {
  return (
    <div className="thumb" style={{ '--h': hueFor(subjectCode) } as CSSProperties} aria-hidden="true">
      <span className="thumb__subject">{subjectCode}</span>
      <span className="thumb__number">{courseNumber}</span>
    </div>
  );
}
