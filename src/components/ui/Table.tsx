import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Table.module.scss';

interface CellOptions {
  align?: 'start' | 'end';
  nowrap?: boolean;
}

/** Scrolls sideways when there is not enough space. `aria-busy` dims the rows. */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className={styles.scroller}>
      <table className={clsx(styles.table, className)} {...props} />
    </div>
  );
}

interface TableRowProps extends ComponentProps<'tr'> {
  /** Highlights the row under the pointer. The row still needs a button or link inside. */
  interactive?: boolean;
}

export function TableRow({ interactive = false, className, ...props }: TableRowProps) {
  return (
    <tr className={clsx(styles.row, interactive && styles.interactive, className)} {...props} />
  );
}

export function TableHeaderCell({
  align = 'start',
  nowrap = false,
  className,
  ...props
}: Omit<ComponentProps<'th'>, 'align'> & CellOptions) {
  return (
    <th
      scope="col"
      className={clsx(styles.headerCell, styles[align], nowrap && styles.nowrap, className)}
      {...props}
    />
  );
}

export function TableCell({
  align = 'start',
  nowrap = false,
  className,
  ...props
}: Omit<ComponentProps<'td'>, 'align'> & CellOptions) {
  return (
    <td
      className={clsx(styles.cell, styles[align], nowrap && styles.nowrap, className)}
      {...props}
    />
  );
}
