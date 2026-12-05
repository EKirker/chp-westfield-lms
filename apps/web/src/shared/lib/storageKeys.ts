/**
 * Every key this app stores in the browser, in one place, so keys never collide and it is
 * easy to see (and clear) everything the app remembers. index.html reads `settings` and
 * `themeSession` before React starts; keep it in sync if these change.
 */
export const STORAGE_KEYS = {
  /** localStorage: preferences from the Settings page (see shared/preferences/settings.tsx). */
  settings: 'lms.settings',
  /** sessionStorage: theme chosen with the sidebar button, for this visit only. */
  themeSession: 'lms.themeSession',
  /** localStorage: whether the sidebar is collapsed. */
  sidebarCollapsed: 'lms.sidebarCollapsed',
  /** localStorage: Home page list/grid view. */
  homeView: 'lms.homeView',
  /** localStorage: To-Do panel items (demo only; the real app will store these on the server). */
  todos: 'lms.todos',
  /** Old key from the first theme toggle. Removed on load. */
  legacyTheme: 'lms.theme',
} as const;
