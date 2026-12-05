import type { User } from '@lms/shared';
import type { ComponentType, SVGProps } from 'react';
import { BuildingIcon, CalendarIcon, DegreeIcon, GradesIcon, HomeIcon, TodoIcon } from '@/shared/ui/icons';

export type Role = User['role'];
type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export interface PageDef {
  /** Stable id. Also the key used to remember "hidden in sidebar" settings, so don't rename. */
  id: string;
  path: string;
  title: string;
  /** Who sees it in the sidebar. The server must still check access on every request. */
  roles: readonly Role[];
  nav?: {
    label: string;
    icon: Icon;
    /** Match the path exactly (only Home needs this). */
    end?: boolean;
    /** Present = the user can hide it in Settings > Design > Navigation. */
    hideable?: { label: string; order: number };
  };
}

const EVERYONE = ['student', 'professor', 'admin'] as const;
const STUDENTS = ['student'] as const;

/**
 * THE list of pages. The router, the sidebar and the Settings page are all built from it,
 * so adding a page is: add an entry here, then add its component in app/routes.tsx
 * (the compiler reports a missing one).
 */
export const PAGES = [
  { id: 'home', path: '/', title: 'Home', roles: EVERYONE, nav: { label: 'Home', icon: HomeIcon, end: true } },
  {
    id: 'schedule',
    path: '/schedule',
    title: 'Schedule',
    roles: STUDENTS,
    nav: { label: 'Schedule', icon: CalendarIcon, hideable: { label: 'Schedule', order: 1 } },
  },
  {
    id: 'todo',
    path: '/todo',
    title: 'To do',
    roles: STUDENTS,
    nav: { label: 'To do', icon: TodoIcon, hideable: { label: 'To Do', order: 3 } },
  },
  {
    id: 'grades',
    path: '/grades',
    title: 'Grades',
    roles: STUDENTS,
    nav: { label: 'Grades', icon: GradesIcon, hideable: { label: 'Grades', order: 2 } },
  },
  {
    id: 'myWestfield',
    path: '/my-westfield',
    title: 'My Westfield',
    roles: EVERYONE,
    nav: { label: 'My Westfield', icon: BuildingIcon, hideable: { label: 'My Westfield', order: 4 } },
  },
  {
    id: 'degreeEvaluation',
    path: '/degree-evaluation',
    title: 'Degree Evaluation',
    roles: STUDENTS,
    nav: { label: 'Degree Evaluation', icon: DegreeIcon, hideable: { label: 'Degree Evaluation', order: 5 } },
  },
  { id: 'profile', path: '/profile', title: 'Profile', roles: EVERYONE },
  { id: 'settings', path: '/settings', title: 'Settings', roles: EVERYONE },
  { id: 'course', path: '/courses/:crn', title: 'Course', roles: EVERYONE },
  { id: 'courseTab', path: '/courses/:crn/:tab', title: 'Course', roles: EVERYONE },
  { id: 'notFound', path: '*', title: 'Page not found', roles: EVERYONE },
] as const satisfies readonly PageDef[];

export type PageId = (typeof PAGES)[number]['id'];

const ALL: readonly PageDef[] = PAGES;

/** Pages shown in the sidebar, in order, for a given role. */
export const navPagesFor = (role: Role | undefined) => ALL.filter((p) => p.nav && (!role || p.roles.includes(role)));

/** Pages the user may hide, in the order the Settings page lists them. */
export const HIDEABLE_PAGES = ALL.filter((p) => p.nav?.hideable).sort(
  (a, b) => (a.nav?.hideable?.order ?? 0) - (b.nav?.hideable?.order ?? 0),
);

/** Links: use these instead of typing paths, so a renamed path can't leave broken links. */
type StaticPageId = Exclude<PageId, 'course' | 'courseTab' | 'notFound'>;
export const pathTo = (id: StaticPageId): string => ALL.find((p) => p.id === id)!.path;
export const coursePath = (crn: string, tab?: 'announcements' | 'assignments' | 'grades') =>
  `/courses/${encodeURIComponent(crn)}${tab ? `/${tab}` : ''}`;
