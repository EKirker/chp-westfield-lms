import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { readStorage, writeStorage } from '../lib/storage';
import { ShellContext, type ShellApi } from './ShellContext';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => readStorage('lms.sidebarCollapsed', false));
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      writeStorage('lms.sidebarCollapsed', !c);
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
      <a href="#main" className="skip-link">Skip to main content</a>
      <div className="shell" data-collapsed={collapsed}>
        <Sidebar />
        <main id="main" className="shell__main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </ShellContext.Provider>
  );
}
