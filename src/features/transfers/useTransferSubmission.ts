import { useState } from 'react';
import type { CreateTransferInput, Transaction } from '@/domain/transaction';
import { ApiError } from '@/lib/apiClient';
import { reportError } from '@/lib/reportError';
import { useCreateTransfer } from './api';
import { transferErrorMessage } from './transferErrorMessage';

type SubmissionState =
  | { phase: 'editing'; errorMessage: string | null }
  | { phase: 'processing' }
  | { phase: 'completed'; transfer: Transaction };

export function useTransferSubmission() {
  const [state, setState] = useState<SubmissionState>({ phase: 'editing', errorMessage: null });
  const { mutateAsync: createTransfer } = useCreateTransfer();

  async function submit(input: CreateTransferInput) {
    setState({ phase: 'processing' });
    try {
      const transfer = await createTransfer(input);
      setState({ phase: 'completed', transfer });
    } catch (error) {
      if (error instanceof ApiError) {
        setState({ phase: 'editing', errorMessage: transferErrorMessage(error) });
        return;
      }
      reportError(error);
    }
  }

  return { state, submit };
}
