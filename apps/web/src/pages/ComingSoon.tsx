import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';

interface Props {
  title: string;
  backedBy?: string;
}

export function ComingSoon({ title, backedBy }: Props) {
  return (
    <div className="page">
      <PageHeader title={title} />
      <div className="state-box state-box--left">
        <p>This screen isn’t built yet.</p>
        {backedBy && <p className="muted">Data will come from: <code>{backedBy}</code></p>}
        <Link to="/" className="btn">Back to Home</Link>
      </div>
    </div>
  );
}

const TAB_INFO: Record<string, { title: string; backedBy: string }> = {
  announcements: { title: 'Announcements', backedBy: 'announcement' },
  assignments: { title: 'Assignments', backedBy: 'assignment, submission, submission_attachment' },
  grades: { title: 'Grades', backedBy: 'grade (released_to_student = TRUE)' },
};

export function CoursePlaceholder() {
  const { crn = '', tab } = useParams();
  const info = tab ? TAB_INFO[tab] : undefined;
  return (
    <ComingSoon
      title={info ? `${info.title} · CRN ${crn}` : `Course · CRN ${crn}`}
      backedBy={info?.backedBy ?? 'section, course, section_meeting, section_instructor'}
    />
  );
}
