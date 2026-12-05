import { lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PAGES, type PageId } from '@/shared/navigation/pages';
import { ComingSoonPage } from '@/shared/layout/PageLayout';
import { AppShell } from './shell/AppShell';

// Each feature is loaded only when its page is first opened, so the initial download stays
// small as the app grows.
const HomePage = lazy(() => import('@/features/home/HomePage').then((m) => ({ default: m.HomePage })));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const CoursePlaceholderPage = lazy(() =>
  import('@/features/courses/CoursePlaceholderPage').then((m) => ({ default: m.CoursePlaceholderPage })),
);

/** What each page in shared/navigation/pages.ts renders. Missing an id is a compile error. */
const ELEMENTS: Record<PageId, ReactNode> = {
  home: <HomePage />,
  schedule: <ComingSoonPage title="Schedule" backedBy="section_meeting, enrollment" />,
  todo: <ComingSoonPage title="To do" backedBy="assignment, submission" />,
  grades: <ComingSoonPage title="Grades" backedBy="grade, enrollment.final_grade" />,
  myWestfield: <ComingSoonPage title="My Westfield" />,
  degreeEvaluation: (
    <ComingSoonPage title="Degree Evaluation" backedBy="program, program_course, student_program, enrollment" />
  ),
  profile: <ProfilePage />,
  settings: <SettingsPage />,
  course: <CoursePlaceholderPage />,
  courseTab: <CoursePlaceholderPage />,
  notFound: <ComingSoonPage title="Page not found" />,
};

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {PAGES.map((p) => (
          <Route key={p.id} path={p.path} element={ELEMENTS[p.id]} />
        ))}
      </Route>
    </Routes>
  );
}
