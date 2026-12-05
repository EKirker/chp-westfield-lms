import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { ComingSoon, CoursePlaceholder } from './pages/ComingSoon';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="schedule" element={<ComingSoon title="Schedule" backedBy="section_meeting, enrollment" />} />
        <Route path="todo" element={<ComingSoon title="To do" backedBy="assignment, submission" />} />
        <Route path="grades" element={<ComingSoon title="Grades" backedBy="grade, enrollment.final_grade" />} />
        <Route path="my-westfield" element={<ComingSoon title="My Westfield" />} />
        <Route path="degree-evaluation" element={<ComingSoon title="Degree Evaluation" backedBy="program, program_course, student_program, enrollment" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="courses/:crn" element={<CoursePlaceholder />} />
        <Route path="courses/:crn/:tab" element={<CoursePlaceholder />} />
        <Route path="*" element={<ComingSoon title="Page not found" />} />
      </Route>
    </Routes>
  );
}
