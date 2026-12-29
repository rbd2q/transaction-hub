import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type {
  CreateWithdrawalInput,
  Withdrawal,
  WithdrawalMethod,
  WithdrawalQuote,
  WithdrawalQuoteParams,
} from '@/domain/withdrawal';
import { accountKeys, balanceKeys } from '@/features/accounts/api';
import { transactionKeys } from '@/features/transactions/api';
import { ApiError, NetworkError, apiClient } from '@/lib/apiClient';
import {
  clearPendingWithdrawal,
  readPendingWithdrawal,
  savePendingWithdrawal,
  type WithdrawalReviewData,
} from './pendingWithdrawal';
import type { WithdrawalRecovery } from './withdrawalError';

export const withdrawalKeys = {
  allMethods: ['withdrawals', 'methods'] as const,
  allQuotes: ['withdrawals', 'quote'] as const,
  quotes: (accountId: string) => ['withdrawals', 'quote', { accountId }] as const,
  quote: (params: WithdrawalQuoteParams | null) => ['withdrawals', 'quote', params] as const,
  methods: (accountId: string) => ['withdrawals', 'methods', accountId] as const,
};

export function useWithdrawalMethods(accountId: string) {
  return useQuery({
    queryKey: withdrawalKeys.methods(accountId),
    refetchOnMount: 'always',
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

async function createWithdrawal(review: WithdrawalReviewData) {
  if (!navigator.onLine) throw new NetworkError();

  const input: CreateWithdrawalInput = { quoteToken: review.quote.token };
  const retrying = readPendingWithdrawal()?.idempotencyKey === review.idempotencyKey;
  savePendingWithdrawal(review);

  try {
    return await apiClient.post<Withdrawal>('/api/withdrawals', input, {
      idempotencyKey: review.idempotencyKey,
    });
  } catch (error) {
    // A 503 rules out processing this attempt, but says nothing about an earlier one.
    if (
      error instanceof ApiError &&
      (error.status < 500 || (!retrying && error.code === 'SERVICE_UNAVAILABLE'))
    ) {
      clearPendingWithdrawal();
    }

    throw error;
  }
}

function refreshAccount(queryClient: QueryClient, accountId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: accountKeys.list() }),
    queryClient.invalidateQueries({ queryKey: balanceKeys.detail(accountId) }),
    queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  ]);
}

export function refreshWithdrawalData(
  queryClient: QueryClient,
  accountId: string,
  refresh: WithdrawalRecovery['refresh'],
) {
  const allMethods = refresh === 'allMethods';

  return Promise.all([
    // Mark previous calculations stale without retrying a rejected quote in a loop.
    queryClient.invalidateQueries({
      queryKey: allMethods ? withdrawalKeys.allQuotes : withdrawalKeys.quotes(accountId),
      refetchType: 'none',
    }),
    refresh === 'balance'
      ? refreshAccount(queryClient, accountId)
      : queryClient.invalidateQueries({
          queryKey: allMethods ? withdrawalKeys.allMethods : withdrawalKeys.methods(accountId),
        }),
  ]);
}

export function useCreateWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWithdrawal,
    networkMode: 'always',
    retry: (failureCount, error) =>
      navigator.onLine && error instanceof NetworkError && failureCount < MAX_NETWORK_RETRIES,
    retryDelay: (attempt) => 400 * 2 ** attempt,
    onSuccess: async ({ transaction }) => {
      clearPendingWithdrawal();
      await refreshAccount(queryClient, transaction.accountId);
    },
  });
}
