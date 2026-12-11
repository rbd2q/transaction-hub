import type { CurrencyCode, Money } from '@/domain/money';
import type { Transaction } from '@/domain/transaction';
import type {
  Withdrawal,
  WithdrawalMethod,
  WithdrawalQuote,
  WithdrawalQuoteParams,
} from '@/domain/withdrawal';
import { ApiFailure, findAccount, getBalance, recordTransaction } from './service';
import type { MockDatabase } from './store';
import { WITHDRAWAL_METHODS } from './withdrawalMethods';

/** How long a quote can be used. */
export const QUOTE_LIFETIME_MS = 2 * 60_000;

/** What the current scenario changes about withdrawals. */
export interface WithdrawalTerms {
  maximumFactor: number;
  additionalFeeBasisPoints: number;
  /** Quotes made under another edition of the terms are treated as expired. */
  edition: number;
}

export const STANDARD_TERMS: WithdrawalTerms = {
  maximumFactor: 1,
  additionalFeeBasisPoints: 0,
  edition: 1,
};

interface TokenContent extends WithdrawalQuoteParams {
  feeMinor: number;
  currency: CurrencyCode;
  expiresAt: string;
  edition: number;
}

const encodeToken = (content: TokenContent) => btoa(JSON.stringify(content));

function decodeToken(token: unknown): TokenContent {
  try {
    return JSON.parse(atob(String(token))) as TokenContent;
  } catch {
    throw new ApiFailure(422, 'INVALID_QUOTE', 'This quote does not exist.');
  }
}

/** Half a minor unit is rounded up. Integer arithmetic keeps this exact. */
export function calculateFeeMinor(amountMinor: number, feeBasisPoints: number): number {
  return Math.floor((amountMinor * feeBasisPoints + 5_000) / 10_000);
}

export function listWithdrawalMethods(
  database: MockDatabase,
  accountId: string,
  terms = STANDARD_TERMS,
): WithdrawalMethod[] {
  findAccount(database, accountId);
  return (WITHDRAWAL_METHODS[accountId] ?? []).map((method) => ({
    ...method,
    feeBasisPoints: method.feeBasisPoints + terms.additionalFeeBasisPoints,
    maximum: {
      ...method.maximum,
      amountMinor: Math.floor(method.maximum.amountMinor * terms.maximumFactor),
    },
    isAvailable: method.isAvailable && !database.unavailableMethodIds.includes(method.id),
  }));
}

/** Checks everything that must hold for a quote, and again when the withdrawal is created. */
function checkWithdrawal(
  database: MockDatabase,
  { accountId, methodId, amountMinor }: WithdrawalQuoteParams,
  terms: WithdrawalTerms,
): WithdrawalMethod {
  const methods = listWithdrawalMethods(database, accountId, terms);
  const method = methods.find(({ id }) => id === methodId);
  if (!method) {
    throw new ApiFailure(
      404,
      'METHOD_NOT_FOUND',
      'This payment method does not exist for this account.',
    );
  }
  if (!method.isAvailable) {
    throw new ApiFailure(
      409,
      'METHOD_UNAVAILABLE',
      'This payment method is not available right now.',
      { methodId },
    );
  }
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new ApiFailure(422, 'INVALID_AMOUNT', 'The amount must be greater than zero.');
  }

  const { currency } = method.minimum;
  if (amountMinor < method.minimum.amountMinor || amountMinor > method.maximum.amountMinor) {
    throw new ApiFailure(
      422,
      'AMOUNT_OUT_OF_RANGE',
      'This amount is outside the limits of the payment method.',
      {
        minimumMinor: method.minimum.amountMinor,
        maximumMinor: method.maximum.amountMinor,
        currency,
      },
    );
  }

  const availableMinor = getBalance(database, accountId).available.amountMinor;
  if (amountMinor > availableMinor) {
    throw new ApiFailure(
      422,
      'INSUFFICIENT_FUNDS',
      'The account does not have enough available funds.',
      { availableMinor, currency },
    );
  }
  return method;
}

export function quoteWithdrawal(
  database: MockDatabase,
  params: WithdrawalQuoteParams,
  terms = STANDARD_TERMS,
  now = Date.now(),
): WithdrawalQuote {
  const { feeBasisPoints, minimum } = checkWithdrawal(database, params, terms);
  const feeMinor = calculateFeeMinor(params.amountMinor, feeBasisPoints);
  const { currency } = minimum;
  const money = (amountMinor: number): Money => ({ amountMinor, currency });
  const expiresAt = new Date(now + QUOTE_LIFETIME_MS).toISOString();

  return {
    token: encodeToken({ ...params, feeMinor, currency, expiresAt, edition: terms.edition }),
    amount: money(params.amountMinor),
    fee: money(feeMinor),
    netAmount: money(params.amountMinor - feeMinor),
    expiresAt,
  };
}

export function createWithdrawal(
  database: MockDatabase,
  quoteToken: string,
  terms = STANDARD_TERMS,
  now = Date.now(),
): Withdrawal {
  const quote = decodeToken(quoteToken);
  if (quote.edition !== terms.edition || Date.parse(quote.expiresAt) <= now) {
    throw new ApiFailure(409, 'QUOTE_EXPIRED', 'This quote has expired. Request a new one.');
  }
  const method = checkWithdrawal(database, quote, terms);
  const { accountId, amountMinor, feeMinor, currency } = quote;

  const transaction = recordTransaction(database, {
    type: 'withdrawal',
    status: 'pending',
    accountId,
    destinationAccountId: null,
    counterparty: method.name,
    description: 'Withdrawal',
    amount: { amountMinor, currency },
  });
  return {
    transaction,
    fee: { amountMinor: feeMinor, currency },
    netAmount: { amountMinor: amountMinor - feeMinor, currency },
    estimatedArrival: method.estimatedArrival,
  };
}

/** Another payment leaves the account, so that only half of the quoted amount is still available. */
export function spendQuotedFunds(database: MockDatabase, quoteToken: string): Transaction {
  const { accountId, amountMinor, currency } = decodeToken(quoteToken);
  const available = getBalance(database, accountId).available.amountMinor;
  return recordTransaction(database, {
    type: 'withdrawal',
    status: 'processing',
    accountId,
    destinationAccountId: null,
    counterparty: 'Patel Stationery',
    description: 'Scheduled payment',
    amount: { amountMinor: available - Math.floor(amountMinor / 2), currency },
  });
}

export function disableQuotedMethod(database: MockDatabase, quoteToken: string): string[] {
  database.unavailableMethodIds.push(decodeToken(quoteToken).methodId);
  return database.unavailableMethodIds;
}
