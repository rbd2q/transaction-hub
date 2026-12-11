import { QueryClientProvider } from '@tanstack/react-query';
import clsx from 'clsx';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AccountSwitcher } from '@/features/accounts/AccountSwitcher';
import { BalanceSummary } from '@/features/accounts/BalanceSummary';
import { useAccounts } from '@/features/accounts/api';
import { TransactionsPanel } from '@/features/transactions/TransactionsPanel';
import { TransferDialog } from '@/features/transfers/TransferDialog';
import { createQueryClient } from '@/lib/queryClient';
import styles from './App.module.scss';

export function App() {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <Workspace />
    </QueryClientProvider>
  );
}

function Workspace() {
  const { data: accounts, isError, refetch } = useAccounts();
  const [chosenAccountId, setChosenAccountId] = useState<string | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const accountId = chosenAccountId ?? accounts?.[0]?.id;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.toolbar}>
            <h1 className={styles.brand}>
              <img src="/favicon.svg" alt="" className={styles.logo} />
              Transaction Hub
            </h1>
            <Button variant="accent" disabled={!accounts} onClick={() => setIsTransferOpen(true)}>
              New transfer
            </Button>
          </div>
          {accounts && accountId ? (
            <AccountSwitcher
              accounts={accounts}
              selectedId={accountId}
              onSelect={setChosenAccountId}
            />
          ) : (
            !isError && <Skeleton className={styles.accountsPlaceholder} />
          )}
        </div>
      </header>

      <main className={clsx(styles.container, styles.main)}>
        {accountId ? (
          <>
            <BalanceSummary accountId={accountId} />
            <TransactionsPanel key={accountId} accountId={accountId} />
          </>
        ) : (
          isError && (
            <Alert
              tone="error"
              action={
                <Button variant="secondary" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            >
              Your accounts could not be loaded.
            </Alert>
          )
        )}
      </main>

      {isTransferOpen && accounts && accountId && (
        <TransferDialog
          accounts={accounts}
          defaultSourceId={accountId}
          onClose={() => setIsTransferOpen(false)}
        />
      )}
    </div>
  );
}
