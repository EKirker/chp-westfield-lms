import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '@/shared/lib/cx';
import s from './IconButton.module.css';

interface Look {
  size?: 'md' | 'sm';
  variant?: 'outline' | 'ghost';
  danger?: boolean;
}

const iconButtonClass = ({ size = 'md', variant = 'outline', danger }: Look, className?: string) =>
  cx(s.iconButton, size === 'sm' && s.sm, variant === 'ghost' && s.ghost, danger && s.danger, className);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & Look & { 'aria-label': string };

/** Icon-only button. An aria-label is required because there is no visible text. */
export function IconButton({ size, variant, danger, className, type = 'button', ...props }: Props) {
  return <button type={type} {...props} className={iconButtonClass({ size, variant, danger }, className)} />;
}

export function IconLink({ size, variant, className, ...props }: LinkProps & Look & { 'aria-label': string }) {
  return <Link {...props} className={iconButtonClass({ size, variant }, className)} />;
}
