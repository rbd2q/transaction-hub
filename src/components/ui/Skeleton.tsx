import clsx from 'clsx';
import styles from './Skeleton.module.scss';

/** Size it with `className`. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={clsx(styles.skeleton, className)} />;
}
