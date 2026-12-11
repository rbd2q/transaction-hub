import clsx from 'clsx';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatMoney, type Money } from '@/domain/money';
import { useAccountBalance } from './api';
import styles from './BalanceSummary.module.scss';

export function BalanceSummary({ accountId }: { accountId: string }) {
  const { data: balance, isError, refetch } = useAccountBalance(accountId);

  if (isError && !balance) {
    return (
      <Alert
        tone="error"
        action={
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        }
      >
        The balance could not be loaded.
      </Alert>
    );
  }

  return (
    <section aria-label="Balance summary" className={styles.summary}>
      <dl className={styles.figures}>
        <Figure label="Available balance" value={balance?.available} prominent />
        <Figure label="Pending withdrawals" value={balance?.pendingWithdrawals} />
        <Figure label="Total deposits" value={balance?.totalDeposits} />
        <Figure label="Total withdrawals" value={balance?.totalWithdrawals} />
      </dl>
    </section>
  );
}

interface FigureProps {
  label: string;
  value: Money | undefined;
  prominent?: boolean;
}

function Figure({ label, value, prominent = false }: FigureProps) {
  return (
    <div className={styles.figure}>
      <dt className={styles.label}>{label}</dt>
      <dd className={clsx(styles.value, prominent && styles.prominent)}>
        {value ? formatMoney(value) : <Skeleton className={styles.placeholder} />}
      </dd>
    </div>
  );
}
