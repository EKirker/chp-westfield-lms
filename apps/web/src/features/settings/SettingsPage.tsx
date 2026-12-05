import { Link } from 'react-router-dom';
import { useCurrentUser } from '@/shared/api/hooks';
import { PageBody, PageHeader } from '@/shared/layout/PageLayout';
import { HIDEABLE_PAGES, pathTo } from '@/shared/navigation/pages';
import { type BaseTheme, HOME_PANELS, useSettings } from '@/shared/preferences/settings';
import { Avatar } from '@/shared/ui/Avatar';
import { Button, TextButton } from '@/shared/ui/Button';
import { Card, cardClass } from '@/shared/ui/Card';
import { ChevronRightIcon } from '@/shared/ui/icons';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { ToggleRow } from '@/shared/ui/ToggleRow';
import s from './SettingsPage.module.css';

const THEMES: ReadonlyArray<{ value: BaseTheme; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
];

export function SettingsPage() {
  const { settings, update, reset, theme, themeOverridden, setBaseTheme, clearThemeOverride } = useSettings();
  const me = useCurrentUser();

  return (
    <div>
      <PageHeader title="Settings" />

      <PageBody narrow>
        <p className={`muted ${s.intro}`}>Changes save automatically on this device.</p>

        <section className={s.section} aria-labelledby="set-profile">
          <h2 id="set-profile" className={s.sectionTitle}>
            Profile
          </h2>
          <Link to={pathTo('profile')} className={cardClass(s.profileLink)}>
            <Avatar name={me.data?.fullName} size="lg" />
            <div className={s.profileText}>
              <span className={s.profileName}>{me.data?.fullName ?? 'Loading…'}</span>
              <span className={s.profileSub}>
                {me.data ? `ID ${me.data.universityId} · View your profile and student status` : ''}
              </span>
            </div>
            <ChevronRightIcon className={s.chevron} />
          </Link>
        </section>

        <section className={s.section} aria-labelledby="set-a11y">
          <h2 id="set-a11y" className={s.sectionTitle}>
            Accessibility
          </h2>
          <Card className={s.card}>
            <ToggleRow
              title="Highlight contrast"
              description="Makes the highlight that appears when your mouse hovers over links, cards and buttons more distinct."
              checked={settings.strongHover}
              onChange={(v) => update((x) => ({ ...x, strongHover: v }))}
            />
          </Card>
        </section>

        <section className={s.section} aria-labelledby="set-theme">
          <h2 id="set-theme" className={s.sectionTitle}>
            Theme
          </h2>
          <Card className={s.card}>
            <fieldset className={s.fieldset} aria-describedby="base-theme-desc">
              <legend className={s.legend}>Base theme</legend>
              <p className={s.fieldDesc} id="base-theme-desc">
                The theme the site starts with each time you visit. The sun/moon button in the sidebar still switches
                themes, but only for the current visit.
              </p>
              <SegmentedControl name="base-theme" options={THEMES} value={settings.baseTheme} onChange={setBaseTheme} />
              {themeOverridden && (
                <p className={s.note} role="status">
                  You’re using the {theme} theme for this visit (switched with the sidebar button).{' '}
                  <TextButton inline onClick={clearThemeOverride}>
                    Go back to your base theme
                  </TextButton>
                </p>
              )}
            </fieldset>
          </Card>
        </section>

        <section className={s.section} aria-labelledby="set-design">
          <h2 id="set-design" className={s.sectionTitle}>
            Design
          </h2>

          <Card as="section" className={s.card} aria-labelledby="set-nav">
            <h3 id="set-nav" className={s.cardTitle}>
              Navigation
            </h3>
            <p className={s.cardDesc}>Choose which pages appear in the sidebar. Home is always shown.</p>
            {HIDEABLE_PAGES.map((page) => {
              const label = page.nav?.hideable?.label ?? page.title;
              return (
                <ToggleRow
                  key={page.id}
                  title={label}
                  description={`Show ${label} in the navigation bar`}
                  checked={settings.nav[page.id] !== false}
                  onChange={(v) => update((x) => ({ ...x, nav: { ...x.nav, [page.id]: v } }))}
                />
              );
            })}
          </Card>

          <Card as="section" className={s.card} aria-labelledby="set-home">
            <h3 id="set-home" className={s.cardTitle}>
              Home page
            </h3>
            <p className={s.cardDesc}>Choose which panels appear on the right side of Home.</p>
            {HOME_PANELS.map(({ key, label }) => (
              <ToggleRow
                key={key}
                title={label}
                description={`Show the ${label} panel on the Home page`}
                checked={settings.homePanels[key]}
                onChange={(v) => update((x) => ({ ...x, homePanels: { ...x.homePanels, [key]: v } }))}
              />
            ))}
          </Card>
        </section>

        <div className={s.footer}>
          <Button variant="quiet" onClick={reset}>
            Reset all settings
          </Button>
        </div>
      </PageBody>
    </div>
  );
}
