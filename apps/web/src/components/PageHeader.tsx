import type { ReactNode } from 'react';
import { SidebarToggle } from './SidebarToggle';

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <SidebarToggle />
      <h1>{title}</h1>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
