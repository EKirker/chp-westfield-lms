import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { ButtonLink } from '@/shared/ui/Button';
import { StateBox } from '@/shared/ui/StateBox';
import { pathTo } from '@/shared/navigation/pages';
import { SidebarToggle } from './SidebarToggle';
import s from './PageLayout.module.css';

/** Standard page title row: sidebar toggle, <h1>, optional actions on the right. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className={s.header}>
      <SidebarToggle />
      <h1 className={s.title}>{title}</h1>
      {actions && <div className={s.actions}>{actions}</div>}
    </header>
  );
}

/** Page content column. `narrow` for single-column forms such as Settings. */
export function PageBody({ narrow, children }: { narrow?: boolean; children: ReactNode }) {
  return <div className={cx(s.body, narrow && s.narrow)}>{children}</div>;
}

/** Placeholder for pages that aren't built yet; names the tables that will feed them. */
export function ComingSoonPage({ title, backedBy }: { title: string; backedBy?: string }) {
  return (
    <div>
      <PageHeader title={title} />
      <StateBox align="left" className={s.comingSoon}>
        <p>This screen isn’t built yet.</p>
        {backedBy && (
          <p className="muted">
            Data will come from: <code>{backedBy}</code>
          </p>
        )}
        <ButtonLink to={pathTo('home')}>Back to Home</ButtonLink>
      </StateBox>
    </div>
  );
}
