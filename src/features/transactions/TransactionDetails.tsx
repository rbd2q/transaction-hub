import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Transaction } from '@/domain/transaction';
import { formatDateTime } from '@/lib/formatDate';
import { SignedAmount } from './SignedAmount';
import { StatusBadge } from './StatusBadge';
import { useTransaction } from './api';
import { TYPE_LABELS } from './labels';
import styles from './TransactionDetails.module.scss';

interface TransactionDetailsProps {
  transactionId: string;
  accountId: string;
  onClose: () => void;
}

export function TransactionDetails({ transactionId, accountId, onClose }: TransactionDetailsProps) {
  const { data: transaction, isError, refetch } = useTransaction(transactionId);

  return (
    <Dialog title="Transaction details" layout="drawer" onClose={onClose}>
      {transaction ? (
        <Details transaction={transaction} accountId={accountId} />
      ) : isError ? (
        <Alert
          tone="error"
          action={
            <Button variant="secondary" onClick={() => void refetch()}>
              Try again
            </Button>
          }
        >
          This transaction could not be loaded.
        </Alert>
      ) : (
        <div role="status" aria-label="Loading transaction" className={styles.loading}>
          <Skeleton className={styles.amountPlaceholder} />
          <Skeleton className={styles.rowPlaceholder} />
          <Skeleton className={styles.rowPlaceholder} />
          <Skeleton className={styles.rowPlaceholder} />
        </div>
      )}
    </Dialog>
  );
}

function Details({ transaction, accountId }: { transaction: Transaction; accountId: string }) {
  return (
    <div className={styles.details}>
      <div>
        <p className={styles.amount}>
          <SignedAmount transaction={transaction} accountId={accountId} />
        </p>
        <p className={styles.counterparty}>{transaction.counterparty}</p>
      </div>
      {transaction.failureReason && <Alert tone="info">{transaction.failureReason}</Alert>}
      <dl className={styles.list}>
        <Row label="Status">
          <StatusBadge status={transaction.status} />
        </Row>
        <Row label="Type">{TYPE_LABELS[transaction.type]}</Row>
        <Row label="Reference">{transaction.reference}</Row>
        <Row label="Description">{transaction.description}</Row>
        <Row label="Created">{formatDateTime(transaction.createdAt)}</Row>
        <Row label="Last updated">{formatDateTime(transaction.updatedAt)}</Row>
      </dl>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
    </div>
  );
}
