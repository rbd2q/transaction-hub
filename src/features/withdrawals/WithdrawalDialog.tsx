import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import type { Account } from '@/domain/account';
import { useCreateWithdrawal } from './api';
import { readPendingWithdrawal } from './pendingWithdrawal';
import { WithdrawalReceipt } from './WithdrawalReceipt';
import { useWithdrawalForm } from './useWithdrawalForm';
import { WithdrawalReview } from './WithdrawalReview';
import { WithdrawalForm } from './WithdrawalForm';

interface WithdrawalDialogProps {
  accounts: Account[];
  defaultSourceId: string;
  onClose: () => void;
}

export function WithdrawalDialog({ accounts, defaultSourceId, onClose }: WithdrawalDialogProps) {
  const form = useWithdrawalForm(accounts, defaultSourceId);
  const { review, isRestored, back, recover } = form;
  const [uncertain, setUncertain] = useState(isRestored);
  const { mutate, data: withdrawal, isPending, error, reset } = useCreateWithdrawal();

  function editWithdrawal() {
    reset();
    back();
  }

  function confirmWithdrawal() {
    if (!review || isPending || !navigator.onLine) return;

    // After a lost response the server may already have processed this exact request.
    if (!uncertain && Date.parse(review.quote.expiresAt) <= Date.now()) {
      recover('QUOTE_EXPIRED');
      editWithdrawal();
      return;
    }

    mutate(review, {
      onError: (failure) => {
        setUncertain(!!readPendingWithdrawal());
        if (recover(failure)) editWithdrawal();
      },
    });
  }

  if (withdrawal) {
    return (
      <Dialog title="Withdrawal requested" onClose={onClose}>
        <WithdrawalReceipt withdrawal={withdrawal} onDone={onClose} />
      </Dialog>
    );
  }

  return (
    <Dialog
      title={review ? 'Review withdrawal' : 'Withdraw money'}
      locked={isPending}
      onClose={onClose}
    >
      {review ? (
        <WithdrawalReview
          account={review.account}
          method={review.method}
          quote={review.quote}
          isPending={isPending}
          uncertain={uncertain}
          error={error}
          onBack={editWithdrawal}
          onConfirm={confirmWithdrawal}
        />
      ) : (
        <WithdrawalForm accounts={accounts} form={form} />
      )}
    </Dialog>
  );
}
