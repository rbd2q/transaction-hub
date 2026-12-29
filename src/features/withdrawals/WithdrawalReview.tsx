import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import type { WithdrawalMethod, WithdrawalQuote } from '@/domain/withdrawal';
import { ApiError } from '@/lib/apiClient';
import { WithdrawalSummary } from './WithdrawalSummary';
import styles from './WithdrawalReview.module.scss';

interface WithdrawalReviewProps {
  account: Account;
  method: WithdrawalMethod;
  quote: WithdrawalQuote;
  isPending: boolean;
  uncertain: boolean;
  error: Error | null;
  onBack: () => void;
  onConfirm: () => void;
}

function subscribeToConnection(onChange: () => void) {
  return onlineManager.subscribe(onChange);
}

export function WithdrawalReview({
  account,
  method,
  quote,
  isPending,
  uncertain,
  error,
  onBack,
  onConfirm,
}: WithdrawalReviewProps) {
  const online = useSyncExternalStore(subscribeToConnection, () => navigator.onLine);
  const details = [
    { label: 'From', value: `${account.name} ${account.maskedNumber}` },
    { label: 'To', value: method.name },
    { label: 'Arrives', value: method.estimatedArrival },
    { label: 'Amount', value: formatMoney(quote.amount) },
  ];

  return (
    <div className={styles.review}>
      <WithdrawalSummary quote={quote} details={details} />
      {!online && <Alert tone="error">You are offline. Reconnect to confirm the withdrawal.</Alert>}
      {online && (error || uncertain) && !isPending && (
        <Alert tone="error">
          {error instanceof ApiError
            ? error.message
            : 'We could not confirm the withdrawal. Try again to submit the same request safely.'}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button variant="secondary" disabled={isPending || uncertain} onClick={onBack}>
          Back
        </Button>
        <Button loading={isPending} aria-disabled={isPending || !online} onClick={onConfirm}>
          {error || uncertain ? 'Try again' : 'Confirm withdrawal'}
        </Button>
      </div>
    </div>
  );
}
