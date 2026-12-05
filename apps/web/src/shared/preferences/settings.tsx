import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readStorage, removeStorage, writeStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/lib/storageKeys';
import { HIDEABLE_PAGES } from '@/shared/navigation/pages';

// ---------------------------------------------------------------------------
// User preferences. Saved in this browser (localStorage) for now; once the API exists they
// belong on the user's account (a `user_settings` table) so they follow the user between devices.
//
// Theme has two layers:
//   baseTheme - the saved preference (Light / Dark / Match system) every visit starts with
//   session   - the sidebar sun/moon button; overrides the base for this visit only
//               (sessionStorage), so the next visit starts from the base theme again
// ---------------------------------------------------------------------------

export type BaseTheme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type HomePanelKey = 'todo' | 'schedule';

/** Bump when the stored shape changes, and teach `sanitize` to read the old version. */
export const SETTINGS_VERSION = 1;

export interface Settings {
  version: typeof SETTINGS_VERSION;
  strongHover: boolean;
  baseTheme: BaseTheme;
  /** Sidebar visibility, keyed by page id (see shared/navigation/pages.ts). true = shown. */
  nav: Record<string, boolean>;
  /** Home page right-hand panels. true = shown. */
  homePanels: Record<HomePanelKey, boolean>;
}

export const HOME_PANELS: ReadonlyArray<{ key: HomePanelKey; label: string }> = [
  { key: 'todo', label: 'To Do' },
  { key: 'schedule', label: 'Schedule' },
];

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  strongHover: false,
  baseTheme: 'system',
  nav: Object.fromEntries(HIDEABLE_PAGES.map((p) => [p.id, true])),
  homePanels: { todo: true, schedule: true },
};

/**
 * Turn whatever is in storage (old versions, hand-edited, corrupted) into valid Settings.
 * Unknown keys are dropped; missing or wrongly typed values fall back to the defaults.
 * Version 0 (no `version` field) has the same shape as version 1, so no migration is needed yet.
 */
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const group = <K extends string>(v: unknown, d: Record<K, boolean>): Record<K, boolean> => {
    const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(d).map(([k, dv]) => [k, bool(o[k], dv as boolean)])) as Record<K, boolean>;
  };
  return {
    version: SETTINGS_VERSION,
    strongHover: bool(r.strongHover, DEFAULT_SETTINGS.strongHover),
    baseTheme:
      r.baseTheme === 'light' || r.baseTheme === 'dark' || r.baseTheme === 'system'
        ? r.baseTheme
        : DEFAULT_SETTINGS.baseTheme,
    nav: group(r.nav, DEFAULT_SETTINGS.nav),
    homePanels: group(r.homePanels, DEFAULT_SETTINGS.homePanels),
  };
}

interface SettingsApi {
  settings: Settings;
  update: (change: (s: Settings) => Settings) => void;
  reset: () => void;
  theme: ResolvedTheme;
  /** True when the sidebar button has overridden the base theme for this visit. */
  themeOverridden: boolean;
  toggleTheme: () => void;
  setBaseTheme: (t: BaseTheme) => void;
  clearThemeOverride: () => void;
}

const SettingsContext = createContext<SettingsApi | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    removeStorage(STORAGE_KEYS.legacyTheme);
    return sanitize(readStorage<unknown>(STORAGE_KEYS.settings, null));
  });
  const [sessionTheme, setSessionTheme] = useState<ResolvedTheme | null>(() => {
    const v = readStorage<unknown>(STORAGE_KEYS.themeSession, null, 'session');
    return v === 'light' || v === 'dark' ? v : null;
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => writeStorage(STORAGE_KEYS.settings, settings), [settings]);

  const baseResolved: ResolvedTheme =
    settings.baseTheme === 'system' ? (systemDark ? 'dark' : 'light') : settings.baseTheme;
  const theme = sessionTheme ?? baseResolved;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.hover = settings.strongHover ? 'strong' : 'normal';
  }, [settings.strongHover]);

  const update = useCallback((change: (s: Settings) => Settings) => setSettings((s) => sanitize(change(s))), []);

  const clearThemeOverride = useCallback(() => {
    setSessionTheme(null);
    removeStorage(STORAGE_KEYS.themeSession, 'session');
  }, []);

  const reset = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    clearThemeOverride();
  }, [clearThemeOverride]);

  const toggleTheme = useCallback(() => {
    const next: ResolvedTheme = theme === 'dark' ? 'light' : 'dark';
    if (next === baseResolved) {
      clearThemeOverride(); // back to the base theme: no override needed
    } else {
      setSessionTheme(next);
      writeStorage(STORAGE_KEYS.themeSession, next, 'session');
    }
  }, [theme, baseResolved, clearThemeOverride]);

  const setBaseTheme = useCallback(
    (t: BaseTheme) => {
      update((s) => ({ ...s, baseTheme: t }));
      clearThemeOverride(); // choosing a base theme applies it right away
    },
    [update, clearThemeOverride],
  );

  const value = useMemo<SettingsApi>(
    () => ({
      settings,
      update,
      reset,
      theme,
      themeOverridden: sessionTheme !== null,
      toggleTheme,
      setBaseTheme,
      clearThemeOverride,
    }),
    [settings, update, reset, theme, sessionTheme, toggleTheme, setBaseTheme, clearThemeOverride],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsApi {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
