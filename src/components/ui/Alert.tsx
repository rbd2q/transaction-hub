import clsx from 'clsx';
import type { ReactNode } from 'react';
import styles from './Alert.module.scss';

interface AlertProps {
  tone: 'error' | 'info' | 'success';
  children: ReactNode;
  action?: ReactNode;
}

export function Alert({ tone, children, action }: AlertProps) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={clsx(styles.alert, styles[tone])}>
      <p>{children}</p>
      {action}
    </div>
  );
}
