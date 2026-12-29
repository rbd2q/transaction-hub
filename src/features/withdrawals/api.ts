import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateWithdrawalInput,
  Withdrawal,
  WithdrawalMethod,
  WithdrawalQuote,
  WithdrawalQuoteParams,
} from '@/domain/withdrawal';
import { accountKeys, balanceKeys } from '@/features/accounts/api';
import { transactionKeys } from '@/features/transactions/api';
import { NetworkError, apiClient } from '@/lib/apiClient';

export const withdrawalKeys = {
  quote: (params: WithdrawalQuoteParams | null) => ['withdrawals', 'quote', params] as const,
  methods: (accountId: string) => ['withdrawals', 'methods', accountId] as const,
};

export function useWithdrawalMethods(accountId: string) {
  return useQuery({
    queryKey: withdrawalKeys.methods(accountId),
    queryFn: ({ signal }) =>
      apiClient.get<WithdrawalMethod[]>(`/api/accounts/${accountId}/withdrawal-methods`, {
        signal,
      }),
  });
}

function getWithdrawalQuote(
  { accountId, methodId, amountMinor }: WithdrawalQuoteParams,
  signal: AbortSignal,
) {
  const query = new URLSearchParams({ methodId, amountMinor: String(amountMinor) });
  return apiClient.get<WithdrawalQuote>(`/api/accounts/${accountId}/withdrawal-quote?${query}`, {
    signal,
  });
}

export function useWithdrawalQuote(params: WithdrawalQuoteParams | null, amountSettled: boolean) {
  return useQuery<WithdrawalQuote>({
    queryKey: withdrawalKeys.quote(params),
    enabled: ({ state }) => !!params && (amountSettled || !!state.data),
    refetchOnWindowFocus: true,
    queryFn: params ? ({ signal }) => getWithdrawalQuote(params, signal) : skipToken,
    staleTime: ({ state }) => {
      if (!state.data) return 0;

      return Math.max(0, Date.parse(state.data.expiresAt) - state.dataUpdatedAt);
    },
    refetchInterval: ({ state }) => {
      if (!state.data || state.status === 'error') return false;
      const remaining = Date.parse(state.data.expiresAt) - Date.now();
      return remaining > 0 ? remaining : false;
    },
  });
}

const MAX_NETWORK_RETRIES = 2;

interface WithdrawalRequest extends CreateWithdrawalInput {
  idempotencyKey: string;
}

function createWithdrawal({ quoteToken, idempotencyKey }: WithdrawalRequest) {
  return apiClient.post<Withdrawal>('/api/withdrawals', { quoteToken }, { idempotencyKey });
}

export function useCreateWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWithdrawal,
    retry: (failureCount, error) =>
      error instanceof NetworkError && failureCount < MAX_NETWORK_RETRIES,
    retryDelay: (attempt) => 400 * 2 ** attempt,
    onSuccess: async ({ transaction }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accountKeys.list() }),
        queryClient.invalidateQueries({ queryKey: balanceKeys.detail(transaction.accountId) }),
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      ]);
    },
  });
}
