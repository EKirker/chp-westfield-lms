import { NavLink } from 'react-router-dom';
import { useCurrentUser } from '@/shared/api/hooks';
import { useShell } from '@/shared/layout/ShellContext';
import { navPagesFor, pathTo } from '@/shared/navigation/pages';
import { useSettings } from '@/shared/preferences/settings';
import { Avatar } from '@/shared/ui/Avatar';
import { BellIcon, LogOutIcon, MoonIcon, SettingsIcon, SunIcon } from '@/shared/ui/icons';
import s from './Sidebar.module.css';

export function Sidebar() {
  const { collapsed, notify } = useShell();
  const { settings, theme, toggleTheme } = useSettings();
  const me = useCurrentUser();
  const pages = navPagesFor(me.data?.role).filter((p) => !p.nav?.hideable || settings.nav[p.id] !== false);

  return (
    <aside className={s.sidebar} data-collapsed={collapsed} aria-label="Primary">
      <nav>
        <ul className={s.nav}>
          {pages.map(({ id, path, nav }) => {
            if (!nav) return null;
            const Icon = nav.icon;
            return (
              <li key={id}>
                <NavLink to={path} end={nav.end} className={s.navLink} title={collapsed ? nav.label : undefined}>
                  <Icon />
                  <span className={s.navLabel}>{nav.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={s.footer}>
        {/* Photo, name and ID all open the Profile page */}
        <NavLink
          to={pathTo('profile')}
          className={s.profile}
          title="View your profile"
          aria-label={me.data ? `Your profile: ${me.data.fullName}, ID ${me.data.universityId}` : 'Your profile'}
        >
          <Avatar name={me.data?.fullName} className={s.avatar} />
          {me.data && (
            <div className={s.profileText} aria-hidden="true">
              <span className={s.profileName}>{me.data.fullName}</span>
              <span className={s.profileId}>ID {me.data.universityId}</span>
            </div>
          )}
        </NavLink>
        <div className={s.actions}>
          <button
            type="button"
            className={s.sideBtn}
            onClick={() => notify('Notifications aren’t part of this demo yet')}
            aria-label="Notifications"
            title="Notifications"
          >
            <BellIcon />
          </button>
          <NavLink to={pathTo('settings')} className={s.sideBtn} aria-label="Settings" title="Settings">
            <SettingsIcon />
          </NavLink>
          <button
            type="button"
            className={s.sideBtn}
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme for this visit' : 'Switch to dark theme for this visit'
            }
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            type="button"
            className={s.sideBtn}
            onClick={() => notify('Sign-in isn’t wired up in this demo')}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOutIcon />
          </button>
        </div>
      </div>
    </aside>
  );
}
