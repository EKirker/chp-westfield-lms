import { useParams } from 'react-router-dom';
import { ComingSoonPage } from '@/shared/layout/PageLayout';

const TAB_INFO: Record<string, { title: string; backedBy: string }> = {
  announcements: { title: 'Announcements', backedBy: 'announcement' },
  assignments: { title: 'Assignments', backedBy: 'assignment, submission, submission_attachment' },
  grades: { title: 'Grades', backedBy: 'grade (released_to_student = TRUE)' },
};

/** Stand-in for the course pages (next feature to build). */
export function CoursePlaceholderPage() {
  const { crn = '', tab } = useParams();
  const info = tab ? TAB_INFO[tab] : undefined;
  return (
    <ComingSoonPage
      title={info ? `${info.title} · CRN ${crn}` : `Course · CRN ${crn}`}
      backedBy={info?.backedBy ?? 'section, course, section_meeting, section_instructor'}
    />
  );
}
