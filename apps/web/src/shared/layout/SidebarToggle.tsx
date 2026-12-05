import { IconButton } from '@/shared/ui/IconButton';
import { PanelIcon } from '@/shared/ui/icons';
import { useShell } from './ShellContext';
import s from './SidebarToggle.module.css';

export function SidebarToggle() {
  const { collapsed, toggleSidebar } = useShell();
  const label = collapsed ? 'Expand navigation' : 'Collapse navigation';
  return (
    <IconButton
      onClick={toggleSidebar}
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
      className={s.toggle}
    >
      <PanelIcon />
    </IconButton>
  );
}
