import { useQuery } from '@tanstack/react-query';
import type { Account, AccountBalance } from '@/domain/account';
import { apiClient } from '@/lib/apiClient';

export const accountKeys = {
  list: () => ['accounts'] as const,
};

export const balanceKeys = {
  detail: (accountId: string) => ['balances', accountId] as const,
};

export function useAccounts() {
  return useQuery({
    queryKey: accountKeys.list(),
    queryFn: ({ signal }) => apiClient.get<Account[]>('/api/accounts', { signal }),
  });
}

export function useAccountBalance(accountId: string) {
  return useQuery({
    queryKey: balanceKeys.detail(accountId),
    queryFn: ({ signal }) =>
      apiClient.get<AccountBalance>(`/api/accounts/${accountId}/balance`, { signal }),
  });
}
