import { cx } from '@/shared/lib/cx';
import { initials } from '@/shared/lib/format';
import s from './Avatar.module.css';

/** The user's picture. Shows initials until the schema has a photo column. Decorative. */
export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string | undefined;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cx(s.avatar, size !== 'md' && s[size], !name && s.loading, className)}>
      {name ? initials(name) : ''}
    </div>
  );
}
