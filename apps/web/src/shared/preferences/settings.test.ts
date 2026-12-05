import { describe, expect, it } from 'vitest';
import { HIDEABLE_PAGES } from '@/shared/navigation/pages';
import { DEFAULT_SETTINGS, SETTINGS_VERSION, sanitize } from './settings';

describe('sanitize (reading saved settings)', () => {
  it('falls back to defaults for missing or corrupted data', () => {
    for (const raw of [null, undefined, 'oops', 42, [], {}]) expect(sanitize(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid values', () => {
    const s = sanitize({ strongHover: true, baseTheme: 'dark', nav: { grades: false }, homePanels: { todo: false } });
    expect(s.strongHover).toBe(true);
    expect(s.baseTheme).toBe('dark');
    expect(s.nav.grades).toBe(false);
    expect(s.nav.schedule).toBe(true);
    expect(s.homePanels).toEqual({ todo: false, schedule: true });
  });

  it('drops wrongly typed values and unknown keys', () => {
    const s = sanitize({ strongHover: 'yes', baseTheme: 'purple', nav: { grades: 0, hacker: false }, extra: 1 });
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect('hacker' in s.nav).toBe(false);
  });

  it('reads settings saved before versioning (version 0)', () => {
    const old = { strongHover: true, baseTheme: 'light', nav: { schedule: false }, homePanels: { schedule: false } };
    expect(sanitize(old)).toMatchObject({ version: SETTINGS_VERSION, strongHover: true, baseTheme: 'light' });
  });

  it('has a sidebar toggle for every hideable page', () => {
    expect(Object.keys(DEFAULT_SETTINGS.nav).sort()).toEqual(HIDEABLE_PAGES.map((p) => p.id).sort());
  });
});
