import { Button } from '@/components/ui/Button';
import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import type { WithdrawalMethod, WithdrawalQuote } from '@/domain/withdrawal';
import { WithdrawalSummary } from './WithdrawalSummary';
import styles from './WithdrawalReview.module.scss';

interface WithdrawalReviewProps {
  account: Account;
  method: WithdrawalMethod;
  quote: WithdrawalQuote;
  onBack: () => void;
}

export function WithdrawalReview({ account, method, quote, onBack }: WithdrawalReviewProps) {
  const details = [
    { label: 'From', value: `${account.name} ${account.maskedNumber}` },
    { label: 'To', value: method.name },
    { label: 'Arrives', value: method.estimatedArrival },
    { label: 'Amount', value: formatMoney(quote.amount) },
  ];

  return (
    <>
      <WithdrawalSummary quote={quote} details={details} />
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button aria-disabled="true">Confirm withdrawal</Button>
      </div>
    </>
  );
}
