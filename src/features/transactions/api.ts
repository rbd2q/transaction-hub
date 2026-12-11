import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Transaction, TransactionListParams, TransactionPage } from '@/domain/transaction';
import { apiClient } from '@/lib/apiClient';

export const transactionKeys = {
  all: ['transactions'] as const,
  list: (params: TransactionListParams) => ['transactions', 'list', params] as const,
  view: (accountId: string) => ['transactions', 'view', accountId] as const,
  detail: (transactionId: string) => ['transactions', 'detail', transactionId] as const,
};

function getTransactions(params: TransactionListParams) {
  const query = new URLSearchParams({
    accountId: params.accountId,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.type) query.set('type', params.type);
  if (params.status) query.set('status', params.status);
  if (params.search) query.set('search', params.search);

  return apiClient.get<TransactionPage>(`/api/transactions?${query}`);
}

/** Keeps the last loaded page on screen while the next one is being fetched. */
export function useTransactionList(params: TransactionListParams) {
  const queryClient = useQueryClient();
  const viewKey = transactionKeys.view(params.accountId);

  const { isFetching, isError, refetch } = useQuery({
    queryKey: transactionKeys.list(params),
    queryFn: async () => {
      const page = await getTransactions(params);
      queryClient.setQueryData(viewKey, page);
      return page;
    },
    staleTime: 0,
  });

  const { data: page } = useQuery<TransactionPage>({ queryKey: viewKey, queryFn: skipToken });

  return { page, isFetching, isError, refetch };
}

export function useTransaction(transactionId: string) {
  return useQuery({
    queryKey: transactionKeys.detail(transactionId),
    queryFn: ({ signal }) =>
      apiClient.get<Transaction>(`/api/transactions/${transactionId}`, { signal }),
  });
}
