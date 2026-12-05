import { NavLink } from 'react-router-dom';
import type { ComponentType, SVGProps } from 'react';
import { useCurrentUser } from '../api/hooks';
import { initials } from '../lib/format';
import { useSettings, type NavKey } from '../lib/settings';
import { useShell } from './ShellContext';
import {
  BellIcon, BuildingIcon, CalendarIcon, DegreeIcon, GradesIcon, HomeIcon,
  LogOutIcon, MoonIcon, SettingsIcon, SunIcon, TodoIcon,
} from './Icons';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  end?: boolean;
  key?: NavKey; // items with a key can be hidden in Settings > Design
}

const NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/schedule', label: 'Schedule', icon: CalendarIcon, key: 'schedule' },
  { to: '/todo', label: 'To do', icon: TodoIcon, key: 'todo' },
  { to: '/grades', label: 'Grades', icon: GradesIcon, key: 'grades' },
  { to: '/my-westfield', label: 'My Westfield', icon: BuildingIcon, key: 'myWestfield' },
  { to: '/degree-evaluation', label: 'Degree Evaluation', icon: DegreeIcon, key: 'degreeEvaluation' },
];

export function Sidebar() {
  const { collapsed, notify } = useShell();
  const { settings, theme, toggleTheme } = useSettings();
  const me = useCurrentUser();
  const items = NAV.filter((n) => !n.key || settings.nav[n.key]);

  return (
    <aside className="sidebar" aria-label="Primary">
      <nav>
        <ul className="nav">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className="nav__link" title={collapsed ? label : undefined}>
                <Icon />
                <span className="nav__label">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar__footer">
        {/* Photo, name and ID all open the Profile page */}
        <NavLink to="/profile" className="profile" title="View your profile"
          aria-label={me.data ? `Your profile: ${me.data.fullName}, ID ${me.data.universityId}` : 'Your profile'}>
          <div className="avatar" aria-hidden="true">{me.data ? initials(me.data.fullName) : ''}</div>
          {me.data && (
            <div className="profile__text" aria-hidden="true">
              <span className="profile__name">{me.data.fullName}</span>
              <span className="profile__id">ID {me.data.universityId}</span>
            </div>
          )}
        </NavLink>
        <div className="sidebar__actions">
          <button type="button" className="side-btn" onClick={() => notify('Notifications aren’t part of this demo yet')}
            aria-label="Notifications" title="Notifications"><BellIcon /></button>
          <NavLink to="/settings" className="side-btn" aria-label="Settings" title="Settings"><SettingsIcon /></NavLink>
          <button type="button" className="side-btn" onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme for this visit' : 'Switch to dark theme for this visit'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button type="button" className="side-btn" onClick={() => notify('Sign-in isn’t wired up in this demo')}
            aria-label="Sign out" title="Sign out"><LogOutIcon /></button>
        </div>
      </div>
    </aside>
  );
}
