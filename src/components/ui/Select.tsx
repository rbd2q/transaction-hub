import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Select.module.scss';

/** Shows the error state when `aria-invalid` is set. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={clsx(styles.select, className)} {...props} />;
}
