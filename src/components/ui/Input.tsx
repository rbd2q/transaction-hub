import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Input.module.scss';

/** Shows the error state when `aria-invalid` is set. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={clsx(styles.input, className)} {...props} />;
}
