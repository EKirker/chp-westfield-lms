import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import s from './Button.module.css';

type Variant = 'primary' | 'quiet';

export const buttonClass = (variant: Variant = 'primary', className?: string) => cx(s.button, s[variant], className);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} {...props} className={buttonClass(variant, className)} />;
}

/** A link that looks like a button (navigation, not an action). */
export function ButtonLink({ variant = 'primary', className, ...props }: LinkProps & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant, className)} />;
}

/** A button that looks like a link. `inline` makes it sit inside running text. */
export function TextButton({
  inline,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { inline?: boolean }) {
  return <button type={type} {...props} className={cx(s.text, inline && s.textInline, className)} />;
}
