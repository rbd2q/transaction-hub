import clsx from 'clsx';
import { formatMoney } from '@/domain/money';
import { isIncoming, type Transaction } from '@/domain/transaction';
import styles from './SignedAmount.module.scss';

interface SignedAmountProps {
  transaction: Transaction;
  accountId: string;
}

export function SignedAmount({ transaction, accountId }: SignedAmountProps) {
  const incoming = isIncoming(transaction, accountId);
  const isVoid = transaction.status === 'failed' || transaction.status === 'cancelled';
  const tone = isVoid ? styles.void : incoming ? styles.incoming : styles.outgoing;

  return (
    <span className={clsx(styles.amount, tone)}>
      {incoming ? '+' : '−'}
      {formatMoney(transaction.amount)}
    </span>
  );
}
