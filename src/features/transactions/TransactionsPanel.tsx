import clsx from 'clsx';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { Pagination } from './Pagination';
import { TransactionDetails } from './TransactionDetails';
import { TransactionFilters, type TransactionFilterValues } from './TransactionFilters';
import { TransactionTable } from './TransactionTable';
import { useTransactionList } from './api';
import styles from './TransactionsPanel.module.scss';

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 250;
const NO_FILTERS: TransactionFilterValues = { type: null, status: null, search: '' };

export function TransactionsPanel({ accountId }: { accountId: string }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [pageNumber, setPageNumber] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const search = useDebouncedValue(filters.search, SEARCH_DELAY_MS);

  const { page, isFetching, isError, refetch } = useTransactionList({
    ...filters,
    search: search.trim(),
    accountId,
    page: pageNumber,
    pageSize: PAGE_SIZE,
  });

  function changeFilters(changes: Partial<TransactionFilterValues>) {
    setFilters((current) => ({ ...current, ...changes }));
    setPageNumber(1);
  }

  function renderContent() {
    if (isError) {
      return (
        <div className={styles.error}>
          <Alert
            tone="error"
            action={
              <Button variant="secondary" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          >
            Transactions could not be loaded.
          </Alert>
        </div>
      );
    }
    if (!page || (isFetching && page.items.length === 0)) return <LoadingRows />;
    if (page.items.length === 0) {
      return (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No transactions found</p>
          <p className={styles.emptyHint}>Try a different search or remove a filter.</p>
          <Button variant="secondary" onClick={() => changeFilters(NO_FILTERS)}>
            Clear filters
          </Button>
        </div>
      );
    }
    return (
      <>
        <TransactionTable
          transactions={page.items}
          accountId={accountId}
          isUpdating={isFetching}
          onSelect={setSelectedId}
        />
        <Pagination page={page} onPageChange={setPageNumber} />
      </>
    );
  }

  return (
    <section aria-labelledby="transactions-heading" className={styles.panel}>
      <div className={styles.header}>
        <h2 id="transactions-heading" className={styles.title}>
          Transactions
        </h2>
        <TransactionFilters values={filters} onChange={changeFilters} />
      </div>
      {renderContent()}
      {selectedId && (
        <TransactionDetails
          transactionId={selectedId}
          accountId={accountId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </section>
  );
}

function LoadingRows() {
  return (
    <div role="status" aria-label="Loading transactions" className={styles.loading}>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className={styles.loadingRow}>
          <Skeleton className={styles.placeholder} />
          <Skeleton className={clsx(styles.placeholder, styles.typePlaceholder)} />
          <Skeleton className={styles.placeholder} />
        </div>
      ))}
    </div>
  );
}
