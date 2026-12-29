import { Skeleton } from '@/components/ui/Skeleton';
import { formatMoney } from '@/domain/money';
import type { WithdrawalQuote } from '@/domain/withdrawal';
import styles from './WithdrawalSummary.module.scss';

interface WithdrawalSummaryProps {
  quote?: WithdrawalQuote;
  loading?: boolean;
  details?: { label: string; value: string }[];
}

export function WithdrawalSummary({ quote, loading, details = [] }: WithdrawalSummaryProps) {
  const rows = [
    ...details,
    { label: 'Fee', value: quote ? formatMoney(quote.fee) : '—' },
    { label: 'You receive', value: quote ? formatMoney(quote.netAmount) : '—' },
  ];

  return (
    <dl className={styles.summary} aria-busy={loading}>
      {rows.map(({ label, value }) => (
        <div key={label} className={styles.row}>
          <dt>{label}</dt>
          <dd>{loading ? <Skeleton className={styles.placeholder} /> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
