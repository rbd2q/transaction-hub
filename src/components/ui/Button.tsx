import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { Spinner } from './Spinner';
import styles from './Button.module.scss';

interface ButtonProps extends ComponentProps<'button'> {
  /** `accent` and `inverse` are for dark backgrounds. */
  variant?: 'primary' | 'secondary' | 'danger' | 'accent' | 'inverse';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  loading = false,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      className={clsx(styles.button, styles[variant], className)}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
