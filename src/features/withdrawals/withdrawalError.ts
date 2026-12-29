import { ApiError, NetworkError } from '@/lib/apiClient';
import { reportError } from '@/lib/reportError';

export interface WithdrawalRecovery {
  message: string;
  refresh: 'methods' | 'allMethods' | 'balance';
  type: 'quote' | 'method' | 'amount';
}

export function withdrawalRecovery(error: Error | 'QUOTE_EXPIRED'): WithdrawalRecovery | null {
  if (error instanceof Error && !(error instanceof ApiError)) {
    if (!(error instanceof NetworkError)) reportError(error);
    return null;
  }

  const code = error instanceof ApiError ? error.code : error;

  switch (code) {
    case 'QUOTE_EXPIRED':
    case 'INVALID_QUOTE':
      return {
        message: 'The fee calculation expired. Review the updated fee before confirming again.',
        type: 'quote',
        refresh: 'methods',
      };
    case 'METHOD_UNAVAILABLE':
    case 'METHOD_NOT_FOUND':
      return {
        message: 'This payment method is no longer available. Choose another one.',
        refresh: code === 'METHOD_UNAVAILABLE' ? 'allMethods' : 'methods',
        type: 'method',
      };
    case 'AMOUNT_OUT_OF_RANGE':
      return {
        message: 'Withdrawal limits changed. Enter an amount within the updated limits.',
        refresh: 'methods',
        type: 'amount',
      };
    case 'INSUFFICIENT_FUNDS':
      return {
        message: 'Your available balance changed. Enter a smaller amount.',
        refresh: 'balance',
        type: 'amount',
      };
    default:
      return null;
  }
}
