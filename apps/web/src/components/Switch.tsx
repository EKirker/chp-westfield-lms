import { useId, type ReactNode } from 'react';

interface ToggleRowProps {
  title: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
}

/** A labelled on/off setting. The switch is a real button with role="switch". */
export function ToggleRow({ title, description, checked, onChange }: ToggleRowProps) {
  const id = useId();
  return (
    <div className="setting-row">
      <div className="setting-row__text">
        <span id={`${id}-label`} className="setting-row__title">{title}</span>
        {description && <span id={`${id}-desc`} className="setting-row__desc">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        className="switch"
        onClick={() => onChange(!checked)}
      >
        <span className="switch__knob" />
        <span className="switch__state" aria-hidden="true">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}
