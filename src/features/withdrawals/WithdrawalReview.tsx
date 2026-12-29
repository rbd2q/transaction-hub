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
  error: Error | null;
  onBack: () => void;
  onConfirm: () => void;
}

export function WithdrawalReview({
  account,
  method,
  quote,
  isPending,
  error,
  onBack,
  onConfirm,
}: WithdrawalReviewProps) {
  const details = [
    { label: 'From', value: `${account.name} ${account.maskedNumber}` },
    { label: 'To', value: method.name },
    { label: 'Arrives', value: method.estimatedArrival },
    { label: 'Amount', value: formatMoney(quote.amount) },
  ];

  return (
    <div className={styles.review}>
      <WithdrawalSummary quote={quote} details={details} />
      {error && (
        <Alert tone="error">
          {error instanceof ApiError
            ? error.message
            : 'We could not confirm the withdrawal. Try again to check the same request.'}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button variant="secondary" disabled={isPending} onClick={onBack}>
          Back
        </Button>
        <Button loading={isPending} disabled={isPending} onClick={onConfirm}>
          {error ? 'Try again' : 'Confirm withdrawal'}
        </Button>
      </div>
    </div>
  );
}
