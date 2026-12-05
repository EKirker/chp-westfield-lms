import { Link } from 'react-router-dom';
import { useCurrentUser } from '../api/hooks';
import { initials } from '../lib/format';
import { useSettings, type BaseTheme, type HomePanelKey, type NavKey } from '../lib/settings';
import { ChevronRightIcon } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { ToggleRow } from '../components/Switch';

const NAV_TOGGLES: { key: NavKey; label: string }[] = [
  { key: 'schedule', label: 'Schedule' },
  { key: 'grades', label: 'Grades' },
  { key: 'todo', label: 'To Do' },
  { key: 'myWestfield', label: 'My Westfield' },
  { key: 'degreeEvaluation', label: 'Degree Evaluation' },
];

const HOME_TOGGLES: { key: HomePanelKey; label: string }[] = [
  { key: 'todo', label: 'To Do' },
  { key: 'schedule', label: 'Schedule' },
];

const THEMES: { value: BaseTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
];

export function SettingsPage() {
  const { settings, update, reset, theme, themeOverridden, setBaseTheme, clearThemeOverride } = useSettings();
  const me = useCurrentUser();

  return (
    <div className="page">
      <PageHeader title="Settings" />

      <div className="page-body page-body--narrow">
        <p className="muted settings-intro">Changes save automatically on this device.</p>

        {/* ---- Profile ---- */}
        <section className="settings-section" aria-labelledby="set-profile">
          <h2 id="set-profile" className="settings-section__title">Profile</h2>
          <Link to="/profile" className="card settings-profile">
            <div className="avatar avatar--lg" aria-hidden="true">{me.data ? initials(me.data.fullName) : ''}</div>
            <div className="settings-profile__text">
              <span className="settings-profile__name">{me.data?.fullName ?? 'Loading…'}</span>
              <span className="muted">{me.data ? `ID ${me.data.universityId} · View your profile and student status` : ''}</span>
            </div>
            <ChevronRightIcon className="settings-profile__chev" />
          </Link>
        </section>

        {/* ---- Accessibility ---- */}
        <section className="settings-section" aria-labelledby="set-a11y">
          <h2 id="set-a11y" className="settings-section__title">Accessibility</h2>
          <div className="card settings-card">
            <ToggleRow
              title="Highlight contrast"
              description="Makes the highlight that appears when your mouse hovers over links, cards and buttons more distinct."
              checked={settings.strongHover}
              onChange={(v) => update((s) => ({ ...s, strongHover: v }))}
            />
          </div>
        </section>

        {/* ---- Theme ---- */}
        <section className="settings-section" aria-labelledby="set-theme">
          <h2 id="set-theme" className="settings-section__title">Theme</h2>
          <div className="card settings-card">
            <fieldset className="setting-row setting-row--stack" aria-describedby="base-theme-desc">
              <legend className="setting-row__title">Base theme</legend>
              <p className="setting-row__desc" id="base-theme-desc">
                The theme the site starts with each time you visit. The sun/moon button in the sidebar still
                switches themes, but only for the current visit.
              </p>
              <div className="segmented">
                {THEMES.map((t) => (
                  <label key={t.value} className="segmented__option">
                    <input
                      type="radio"
                      name="base-theme"
                      value={t.value}
                      checked={settings.baseTheme === t.value}
                      onChange={() => setBaseTheme(t.value)}
                    />
                    <span>{t.label}</span>
                  </label>
                ))}
              </div>
              {themeOverridden && (
                <p className="setting-row__note" role="status">
                  You’re using the {theme} theme for this visit (switched with the sidebar button).{' '}
                  <button type="button" className="link-btn link-btn--inline" onClick={clearThemeOverride}>
                    Go back to your base theme
                  </button>
                </p>
              )}
            </fieldset>
          </div>
        </section>

        {/* ---- Design ---- */}
        <section className="settings-section" aria-labelledby="set-design">
          <h2 id="set-design" className="settings-section__title">Design</h2>

          <div className="card settings-card">
            <h3 className="settings-card__title">Navigation</h3>
            <p className="settings-card__desc">Choose which pages appear in the sidebar. Home is always shown.</p>
            {NAV_TOGGLES.map(({ key, label }) => (
              <ToggleRow
                key={key}
                title={label}
                description={`Show ${label} in the navigation bar`}
                checked={settings.nav[key]}
                onChange={(v) => update((s) => ({ ...s, nav: { ...s.nav, [key]: v } }))}
              />
            ))}
          </div>

          <div className="card settings-card">
            <h3 className="settings-card__title">Home page</h3>
            <p className="settings-card__desc">Choose which panels appear on the right side of Home.</p>
            {HOME_TOGGLES.map(({ key, label }) => (
              <ToggleRow
                key={key}
                title={label}
                description={`Show the ${label} panel on the Home page`}
                checked={settings.homePanels[key]}
                onChange={(v) => update((s) => ({ ...s, homePanels: { ...s.homePanels, [key]: v } }))}
              />
            ))}
          </div>
        </section>

        <div className="settings-footer">
          <button type="button" className="btn btn--quiet" onClick={reset}>Reset all settings</button>
        </div>
      </div>
    </div>
  );
}
