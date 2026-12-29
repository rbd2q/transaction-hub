import { Dialog } from '@/components/ui/Dialog';
import type { Account } from '@/domain/account';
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
  const { review, back } = form;

  return (
    <Dialog title={review ? 'Review withdrawal' : 'Withdraw money'} onClose={onClose}>
      {review ? (
        <WithdrawalReview {...review} onBack={back} />
      ) : (
        <WithdrawalForm accounts={accounts} form={form} />
      )}
    </Dialog>
  );
}
