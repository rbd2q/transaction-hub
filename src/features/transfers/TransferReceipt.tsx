import { Button } from '@/components/ui/Button';
import { formatMoney } from '@/domain/money';
import type { Transaction } from '@/domain/transaction';
import styles from './TransferReceipt.module.scss';

interface TransferReceiptProps {
  transfer: Transaction;
  destinationName: string;
  onDone: () => void;
}

export function TransferReceipt({ transfer, destinationName, onDone }: TransferReceiptProps) {
  return (
    <div className={styles.receipt}>
      <p aria-hidden="true" className={styles.icon}>
        ✓
      </p>
      <p role="status" className={styles.message}>
        {formatMoney(transfer.amount)} sent to {destinationName}
      </p>
      <p className={styles.reference}>Reference {transfer.reference}</p>
      <Button onClick={onDone}>Done</Button>
    </div>
  );
}
