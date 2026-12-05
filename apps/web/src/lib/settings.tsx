import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readStorage, removeStorage, writeStorage } from './storage';

// ---------------------------------------------------------------------------
// User preferences. Saved in this browser (localStorage) for the demo; in the real app
// they'd be saved to the user's account so they follow them between devices.
//
// Theme has two layers:
//   baseTheme   - the saved preference (Light / Dark / Match system) the app starts with
//   session     - the sidebar sun/moon button; overrides the base for this visit only
//                 (sessionStorage), so the next visit starts from the base theme again
// ---------------------------------------------------------------------------

export type BaseTheme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type NavKey = 'schedule' | 'grades' | 'todo' | 'myWestfield' | 'degreeEvaluation';
export type HomePanelKey = 'todo' | 'schedule';

export interface Settings {
  strongHover: boolean;
  baseTheme: BaseTheme;
  nav: Record<NavKey, boolean>; // true = shown
  homePanels: Record<HomePanelKey, boolean>; // true = shown
}

export const DEFAULT_SETTINGS: Settings = {
  strongHover: false,
  baseTheme: 'system',
  nav: { schedule: true, grades: true, todo: true, myWestfield: true, degreeEvaluation: true },
  homePanels: { todo: true, schedule: true },
};

const SETTINGS_KEY = 'lms.settings';
const SESSION_THEME_KEY = 'lms.themeSession';

/** Merge whatever is stored with the defaults, keeping only well-typed values. */
function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const group = <K extends string>(v: unknown, d: Record<K, boolean>): Record<K, boolean> => {
    const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(d).map(([k, dv]) => [k, bool(o[k], dv as boolean)])) as Record<K, boolean>;
  };
  return {
    strongHover: bool(r.strongHover, DEFAULT_SETTINGS.strongHover),
    baseTheme: r.baseTheme === 'light' || r.baseTheme === 'dark' || r.baseTheme === 'system'
      ? r.baseTheme : DEFAULT_SETTINGS.baseTheme,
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
    removeStorage('lms.theme'); // key used by the first version of the theme toggle
    return sanitize(readStorage<unknown>(SETTINGS_KEY, null));
  });
  const [sessionTheme, setSessionTheme] = useState<ResolvedTheme | null>(() => {
    const v = readStorage<unknown>(SESSION_THEME_KEY, null, 'session');
    return v === 'light' || v === 'dark' ? v : null;
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => writeStorage(SETTINGS_KEY, settings), [settings]);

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
    removeStorage(SESSION_THEME_KEY, 'session');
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
      writeStorage(SESSION_THEME_KEY, next, 'session');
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
      settings, update, reset, theme, themeOverridden: sessionTheme !== null,
      toggleTheme, setBaseTheme, clearThemeOverride,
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
