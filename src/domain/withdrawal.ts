import type { Money } from './money';
import type { Transaction } from './transaction';

/** A way to pay money out of an account. */
export interface WithdrawalMethod {
  id: string;
  name: string;
  /** The fee rate in hundredths of a percent: 150 is 1.5%. The exact fee comes from a quote. */
  feeBasisPoints: number;
  minimum: Money;
  maximum: Money;
  /** Plain English, for example "1 to 2 business days". */
  estimatedArrival: string;
  isAvailable: boolean;
}

/** The terms of one withdrawal, calculated by the server. */
export interface WithdrawalQuote {
  token: string;
  /** What leaves the account. The fee is part of it. */
  amount: Money;
  fee: Money;
  /** What the customer receives. */
  netAmount: Money;
  expiresAt: string;
}

export interface WithdrawalQuoteParams {
  accountId: string;
  methodId: string;
  amountMinor: number;
}

export interface CreateWithdrawalInput {
  quoteToken: string;
}

export interface Withdrawal {
  transaction: Transaction;
  fee: Money;
  netAmount: Money;
  estimatedArrival: string;
}
