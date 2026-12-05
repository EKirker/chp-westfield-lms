import type { CSSProperties } from 'react';
import { cx } from '@/shared/lib/cx';
import s from './Skeleton.module.css';

/** Grey shimmering placeholder shown while data loads. Always hidden from screen readers. */
export function Skeleton({
  as: Tag = 'div',
  variant = 'block',
  width,
  height,
  className,
}: {
  as?: 'div' | 'li' | 'span';
  variant?: 'block' | 'line';
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  className?: string;
}) {
  return (
    <Tag
      aria-hidden="true"
      className={cx(s.skeleton, variant === 'line' && s.line, className)}
      style={{ width, height }}
    />
  );
}
