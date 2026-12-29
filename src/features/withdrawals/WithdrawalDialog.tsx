import { Dialog } from '@/components/ui/Dialog';
import type { Account } from '@/domain/account';
import { WithdrawalForm } from './WithdrawalForm';

interface WithdrawalDialogProps {
  accounts: Account[];
  defaultSourceId: string;
  onClose: () => void;
}

export function WithdrawalDialog({ accounts, defaultSourceId, onClose }: WithdrawalDialogProps) {
  return (
    <Dialog title="Withdraw money" onClose={onClose}>
      <WithdrawalForm accounts={accounts} defaultSourceId={defaultSourceId} />
    </Dialog>
  );
}
