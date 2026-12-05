import { type ReactNode, useId } from 'react';
import s from './ToggleRow.module.css';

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
    <div className={s.row}>
      <div className={s.text}>
        <span id={`${id}-label`} className={s.title}>
          {title}
        </span>
        {description && (
          <span id={`${id}-desc`} className={s.desc}>
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        className={s.switch}
        onClick={() => onChange(!checked)}
      >
        <span className={s.knob} />
      </button>
    </div>
  );
}
