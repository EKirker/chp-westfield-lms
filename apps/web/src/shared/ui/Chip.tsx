import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import s from './Chip.module.css';

/** Small rounded label for counts and statuses ("2 new", "92.4% · A-"). */
export function Chip({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: 'neutral' | 'accent' | 'warn';
  className?: string;
  children: ReactNode;
}) {
  return <span className={cx(s.chip, tone !== 'neutral' && s[tone], className)}>{children}</span>;
}

/** Inline square label next to text ("Hybrid", "Online · live"). */
export function Tag({ children }: { children: ReactNode }) {
  return <span className={s.tag}>{children}</span>;
}
