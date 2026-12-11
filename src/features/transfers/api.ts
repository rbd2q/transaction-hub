import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateTransferInput, Transaction } from '@/domain/transaction';
import { balanceKeys } from '@/features/accounts/api';
import { transactionKeys } from '@/features/transactions/api';
import { NetworkError, apiClient } from '@/lib/apiClient';

const MAX_NETWORK_RETRIES = 2;

function createTransfer(input: CreateTransferInput) {
  return apiClient.post<Transaction>('/api/transfers', input, {
    idempotencyKey: crypto.randomUUID(),
  });
}

export function useCreateTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTransfer,
    retry: (failureCount, error) =>
      error instanceof NetworkError && failureCount < MAX_NETWORK_RETRIES,
    retryDelay: (attempt) => 400 * 2 ** attempt,
    onSuccess: async (_transaction, { sourceAccountId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: balanceKeys.detail(sourceAccountId) }),
      ]);
    },
  });
}
