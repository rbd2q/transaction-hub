import { QueryClient } from '@tanstack/react-query';
import { NetworkError } from './apiClient';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => error instanceof NetworkError && failureCount < 1,
        retryDelay: 400,
      },
    },
  });
}
