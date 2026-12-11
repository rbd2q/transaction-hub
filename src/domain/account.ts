import type { CurrencyCode, Money } from './money';

export interface Account {
  id: string;
  name: string;
  /** Last four digits only. Full numbers never reach the client. */
  maskedNumber: string;
  currency: CurrencyCode;
  availableBalance: Money;
}

export interface AccountBalance {
  accountId: string;
  available: Money;
  pendingWithdrawals: Money;
  totalDeposits: Money;
  totalWithdrawals: Money;
}
