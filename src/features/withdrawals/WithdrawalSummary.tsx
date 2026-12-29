import clsx from 'clsx';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatMoney } from '@/domain/money';
import type { WithdrawalQuote } from '@/domain/withdrawal';
import styles from './WithdrawalSummary.module.scss';

interface WithdrawalSummaryProps {
  quote?: Pick<WithdrawalQuote, 'fee' | 'netAmount'>;
  showNetAmount?: boolean;
  loading?: boolean;
  details?: { label: string; value: string }[];
}

export function WithdrawalSummary({
  quote,
  loading,
  details = [],
  showNetAmount = true,
}: WithdrawalSummaryProps) {
  const rows = [...details, { label: 'Fee', value: quote ? formatMoney(quote.fee) : '—' }];
  if (showNetAmount) {
    rows.push({ label: 'You receive', value: quote ? formatMoney(quote.netAmount) : '—' });
  }

  return (
    <dl className={clsx(styles.summary, showNetAmount && styles.withTotal)} aria-busy={loading}>
      {rows.map(({ label, value }) => (
        <div key={label} className={styles.row}>
          <dt>{label}</dt>
          <dd>{loading ? <Skeleton className={styles.placeholder} /> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
