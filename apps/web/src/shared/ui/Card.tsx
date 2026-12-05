import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import s from './Card.module.css';

/** Use on elements that can't be a <Card> (e.g. a router <Link> styled as a card). */
export const cardClass = (className?: string) => cx(s.card, className);

export function Card({
  as: Tag = 'div',
  className,
  ...props
}: HTMLAttributes<HTMLElement> & { as?: 'div' | 'section' }) {
  return <Tag {...props} className={cardClass(className)} />;
}

export function CardTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={s.title}>
      {children}
    </h2>
  );
}
