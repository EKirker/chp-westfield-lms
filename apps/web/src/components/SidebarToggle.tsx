import { useShell } from './ShellContext';
import { PanelIcon } from './Icons';

export function SidebarToggle() {
  const { collapsed, toggleSidebar } = useShell();
  return (
    <button
      type="button"
      className="icon-btn sidebar-toggle"
      onClick={toggleSidebar}
      aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
      aria-expanded={!collapsed}
      title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
    >
      <PanelIcon />
    </button>
  );
}
