import { Button } from '@/components/ui/Button';
import { formatMoney } from '@/domain/money';
import type { Withdrawal } from '@/domain/withdrawal';
import { WithdrawalSummary } from './WithdrawalSummary';
import styles from './WithdrawalReceipt.module.scss';

interface WithdrawalReceiptProps {
  withdrawal: Withdrawal;
  onDone: () => void;
}

export function WithdrawalReceipt({ withdrawal, onDone }: WithdrawalReceiptProps) {
  const { transaction, estimatedArrival, netAmount } = withdrawal;
  const details = [
    { label: 'To', value: transaction.counterparty },
    { label: 'Arrives', value: estimatedArrival },
    { label: 'Amount', value: formatMoney(transaction.amount) },
  ];

  return (
    <div className={styles.receipt}>
      <p aria-hidden="true" className={styles.icon}>
        ✓
      </p>
      <p role="status" className={styles.message}>
        {formatMoney(netAmount)} is on its way
      </p>
      <p className={styles.reference}>Reference {transaction.reference}</p>
      <WithdrawalSummary details={details} quote={withdrawal} showNetAmount={false} />
      <Button className={styles.done} onClick={onDone}>
        Done
      </Button>
    </div>
  );
}
