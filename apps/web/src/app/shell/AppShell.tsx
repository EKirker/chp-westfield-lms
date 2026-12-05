import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { type ShellApi, ShellContext } from '@/shared/layout/ShellContext';
import { readStorage, writeStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/lib/storageKeys';
import { ErrorBoundary } from '../ErrorBoundary';
import s from './AppShell.module.css';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => readStorage(STORAGE_KEYS.sidebarCollapsed, false));
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const { pathname } = useLocation();

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      writeStorage(STORAGE_KEYS.sidebarCollapsed, !c);
      return !c;
    });
  }, []);

  const notify = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setToast(message);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const api = useMemo<ShellApi>(() => ({ collapsed, toggleSidebar, notify }), [collapsed, toggleSidebar, notify]);

  return (
    <ShellContext.Provider value={api}>
      <a href="#main" className={s.skipLink}>
        Skip to main content
      </a>
      <div className={s.shell} data-collapsed={collapsed}>
        <Sidebar />
        <main id="main" className={s.main} tabIndex={-1}>
          <ErrorBoundary key={pathname}>
            <Suspense
              fallback={
                <p className="sr-only" role="status">
                  Loading…
                </p>
              }
            >
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <div className={s.toastRegion} role="status" aria-live="polite">
        {toast && <div className={s.toast}>{toast}</div>}
      </div>
    </ShellContext.Provider>
  );
}
