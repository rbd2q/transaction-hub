import { formatMoney, type CurrencyCode } from '@/domain/money';
import type { ApiError } from '@/lib/apiClient';

export function transferErrorMessage({ code, details, message }: ApiError): string {
  const currency = details.currency as CurrencyCode;
  switch (code) {
    case 'INSUFFICIENT_FUNDS': {
      const available = formatMoney({ amountMinor: details.availableMinor as number, currency });
      return `Not enough funds. ${available} is available in this account.`;
    }
    case 'TRANSFER_LIMIT_EXCEEDED': {
      const limit = formatMoney({ amountMinor: details.limitMinor as number, currency });
      return `A single transfer can be up to ${limit}.`;
    }
    default:
      return message;
  }
}
