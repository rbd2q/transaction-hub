import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import type { Account } from '@/domain/account';
import { TransferForm } from './TransferForm';
import { TransferReceipt } from './TransferReceipt';
import { useTransferSubmission } from './useTransferSubmission';

interface TransferDialogProps {
  accounts: Account[];
  defaultSourceId: string;
  onClose: () => void;
}

export function TransferDialog({ accounts, defaultSourceId, onClose }: TransferDialogProps) {
  const { state, submit } = useTransferSubmission();
  const [isDirty, setIsDirty] = useState(false);
  const [isConfirmingClose, setIsConfirmingClose] = useState(false);

  if (state.phase === 'completed') {
    const { transfer } = state;
    const destination = accounts.find(({ id }) => id === transfer.destinationAccountId);
    return (
      <Dialog key="receipt" title="Transfer sent" onClose={onClose}>
        <TransferReceipt
          transfer={transfer}
          destinationName={destination?.name ?? 'the selected account'}
          onDone={onClose}
        />
      </Dialog>
    );
  }

  return (
    <Dialog
      title="New internal transfer"
      locked={state.phase === 'processing'}
      onClose={() => (isDirty ? setIsConfirmingClose(true) : onClose())}
    >
      <TransferForm
        accounts={accounts}
        defaultSourceId={defaultSourceId}
        isProcessing={state.phase === 'processing'}
        errorMessage={state.phase === 'editing' ? state.errorMessage : null}
        onDirtyChange={setIsDirty}
        onSubmit={submit}
      />
      {isConfirmingClose && (
        <ConfirmDialog
          title="Discard this transfer?"
          confirmLabel="Discard"
          dismissLabel="Keep editing"
          onConfirm={onClose}
          onDismiss={() => setIsConfirmingClose(false)}
        >
          The details you entered will be lost.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
