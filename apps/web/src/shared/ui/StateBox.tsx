import type { HTMLAttributes } from 'react';
import { cx } from '@/shared/lib/cx';
import s from './StateBox.module.css';

/** Dashed box for empty, error and "not built yet" states. Callers set the margin. */
export function StateBox({
  align = 'center',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { align?: 'center' | 'left' }) {
  return <div {...props} className={cx(s.box, align === 'left' && s.left, className)} />;
}
