import { Table, TableCell, TableHeaderCell, TableRow } from '@/components/ui/Table';
import type { Transaction } from '@/domain/transaction';
import { formatDateTime } from '@/lib/formatDate';
import { SignedAmount } from './SignedAmount';
import { StatusBadge } from './StatusBadge';
import { TYPE_LABELS } from './labels';
import styles from './TransactionTable.module.scss';

interface TransactionTableProps {
  transactions: Transaction[];
  accountId: string;
  isUpdating: boolean;
  onSelect: (transactionId: string) => void;
}

export function TransactionTable({
  transactions,
  accountId,
  isUpdating,
  onSelect,
}: TransactionTableProps) {
  return (
    <Table aria-label="Transactions" aria-busy={isUpdating}>
      <thead>
        <tr>
          <TableHeaderCell>Transaction</TableHeaderCell>
          <TableHeaderCell>Type</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Created</TableHeaderCell>
          <TableHeaderCell align="end">Amount</TableHeaderCell>
        </tr>
      </thead>
      <tbody>
        {transactions.map((transaction) => (
          <TableRow key={transaction.id} interactive className={styles.row}>
            <TableCell>
              <button
                type="button"
                onClick={() => onSelect(transaction.id)}
                className={styles.counterparty}
              >
                {transaction.counterparty}
              </button>
              <p className={styles.reference}>
                {transaction.reference} · {transaction.description}
              </p>
            </TableCell>
            <TableCell nowrap>{TYPE_LABELS[transaction.type]}</TableCell>
            <TableCell>
              <StatusBadge status={transaction.status} />
            </TableCell>
            <TableCell nowrap className={styles.date}>
              {formatDateTime(transaction.createdAt)}
            </TableCell>
            <TableCell align="end" className={styles.amount}>
              <SignedAmount transaction={transaction} accountId={accountId} />
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}
