import type { Account, AccountBalance } from '@/domain/account';
import type { Money } from '@/domain/money';
import type {
  CreateTransferInput,
  Transaction,
  TransactionListParams,
  TransactionPage,
} from '@/domain/transaction';
import type { AccountRecord } from './seed';
import type { MockDatabase } from './store';

export class ApiFailure extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Per-transfer cap, in minor units. */
export const TRANSFER_LIMIT_MINOR = { USD: 5_000_000, JPY: 5_000_000 } as const;

const MAX_PAGE_SIZE = 50;
const MAX_MEMO_LENGTH = 140;

export function findAccount(database: MockDatabase, accountId: string): AccountRecord {
  const account = database.accounts.find(({ id }) => id === accountId);
  if (!account) throw new ApiFailure(404, 'ACCOUNT_NOT_FOUND', 'This account does not exist.');
  return account;
}

function findTransaction(database: MockDatabase, transactionId: string): Transaction {
  const transaction = database.transactions.find(({ id }) => id === transactionId);
  if (!transaction) {
    throw new ApiFailure(404, 'TRANSACTION_NOT_FOUND', 'This transaction does not exist.');
  }
  return transaction;
}

export function getBalance(database: MockDatabase, accountId: string): AccountBalance {
  const { currency, openingBalanceMinor } = findAccount(database, accountId);

  let available = openingBalanceMinor;
  let pendingWithdrawals = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;

  for (const transaction of database.transactions) {
    const { type, status, amount } = transaction;

    if (type === 'internal_transfer') {
      if (status !== 'completed') continue;
      if (transaction.accountId === accountId) available -= amount.amountMinor;
      if (transaction.destinationAccountId === accountId) available += amount.amountMinor;
      continue;
    }

    if (transaction.accountId !== accountId) continue;

    if (type === 'deposit' && status === 'completed') {
      available += amount.amountMinor;
      totalDeposits += amount.amountMinor;
    }
    if (type === 'withdrawal') {
      const isHeld = status === 'pending' || status === 'processing';
      if (isHeld) pendingWithdrawals += amount.amountMinor;
      if (status === 'completed') totalWithdrawals += amount.amountMinor;
      if (isHeld || status === 'completed') available -= amount.amountMinor;
    }
  }

  const money = (amountMinor: number): Money => ({ amountMinor, currency });
  return {
    accountId,
    available: money(available),
    pendingWithdrawals: money(pendingWithdrawals),
    totalDeposits: money(totalDeposits),
    totalWithdrawals: money(totalWithdrawals),
  };
}

export function listAccounts(database: MockDatabase): Account[] {
  return database.accounts.map(({ id, name, maskedNumber, currency }) => ({
    id,
    name,
    maskedNumber,
    currency,
    availableBalance: getBalance(database, id).available,
  }));
}

export function listTransactions(
  database: MockDatabase,
  params: TransactionListParams,
): TransactionPage {
  findAccount(database, params.accountId);
  const search = params.search.trim().toLowerCase();

  const matches = database.transactions
    .filter(
      (transaction) =>
        (transaction.accountId === params.accountId ||
          transaction.destinationAccountId === params.accountId) &&
        (!params.type || transaction.type === params.type) &&
        (!params.status || transaction.status === params.status) &&
        (!search ||
          [transaction.reference, transaction.counterparty, transaction.description].some((text) =>
            text.toLowerCase().includes(search),
          )),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pageSize = Math.min(Math.max(1, params.pageSize), MAX_PAGE_SIZE);
  const page = Math.max(1, params.page);
  const start = (page - 1) * pageSize;

  return {
    items: matches.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems: matches.length,
    totalPages: Math.ceil(matches.length / pageSize),
  };
}

export function getTransaction(database: MockDatabase, transactionId: string): Transaction {
  return findTransaction(database, transactionId);
}

/**
 * Runs a financial mutation at most once per idempotency key.
 * Only successful results are stored, so a rejected request can be corrected and sent again.
 */
export function runIdempotent<T>(
  database: MockDatabase,
  idempotencyKey: string | null,
  fingerprint: string,
  execute: () => T,
): T {
  if (!idempotencyKey) {
    throw new ApiFailure(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Send an Idempotency-Key header with this request.',
    );
  }

  const existing = database.idempotencyRecords[idempotencyKey];
  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      throw new ApiFailure(
        409,
        'IDEMPOTENCY_KEY_REUSED',
        'This idempotency key was already used for a different request.',
      );
    }
    return existing.response as T;
  }

  const response = execute();
  database.idempotencyRecords[idempotencyKey] = {
    fingerprint,
    response: structuredClone(response),
  };
  return response;
}

export function createTransfer(database: MockDatabase, input: CreateTransferInput): Transaction {
  const source = findAccount(database, input.sourceAccountId);
  const destination = findAccount(database, input.destinationAccountId);
  const { amountMinor, currency } = input.amount;

  if (source.id === destination.id) {
    throw new ApiFailure(422, 'SAME_ACCOUNT', 'Choose two different accounts.');
  }
  if (source.currency !== destination.currency || currency !== source.currency) {
    throw new ApiFailure(
      422,
      'CURRENCY_MISMATCH',
      'Both accounts must use the currency of the transfer.',
    );
  }
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new ApiFailure(422, 'INVALID_AMOUNT', 'The amount must be greater than zero.');
  }
  if (input.memo.length > MAX_MEMO_LENGTH) {
    throw new ApiFailure(
      422,
      'MEMO_TOO_LONG',
      `The memo can have up to ${MAX_MEMO_LENGTH} characters.`,
    );
  }
  if (amountMinor > TRANSFER_LIMIT_MINOR[currency]) {
    throw new ApiFailure(
      422,
      'TRANSFER_LIMIT_EXCEEDED',
      'This amount is above the limit for a single transfer.',
      { limitMinor: TRANSFER_LIMIT_MINOR[currency], currency },
    );
  }

  const available = getBalance(database, source.id).available.amountMinor;
  if (amountMinor > available) {
    throw new ApiFailure(
      422,
      'INSUFFICIENT_FUNDS',
      'The source account does not have enough available funds.',
      { availableMinor: available, currency },
    );
  }

  return recordTransaction(database, {
    type: 'internal_transfer',
    status: 'completed',
    accountId: source.id,
    destinationAccountId: destination.id,
    counterparty: `${source.name} → ${destination.name}`,
    description: input.memo || 'Internal transfer',
    amount: { amountMinor, currency },
  });
}

type NewTransaction = Omit<
  Transaction,
  'id' | 'reference' | 'createdAt' | 'updatedAt' | 'failureReason'
>;

export function recordTransaction(database: MockDatabase, values: NewTransaction): Transaction {
  const sequence = database.transactions.length + 1;
  const timestamp = new Date().toISOString();
  const transaction: Transaction = {
    ...values,
    id: `txn_${1000 + sequence}`,
    reference: `TX-${10_000 + sequence}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    failureReason: null,
  };
  database.transactions.push(transaction);
  return transaction;
}

export function cancelTransaction(database: MockDatabase, transactionId: string): Transaction {
  const transaction = findTransaction(database, transactionId);

  if (transaction.type !== 'withdrawal') {
    throw new ApiFailure(422, 'TRANSACTION_NOT_CANCELLABLE', 'Only withdrawals can be cancelled.');
  }
  if (transaction.status !== 'pending') {
    throw new ApiFailure(
      409,
      'TRANSACTION_STATUS_CONFLICT',
      'This withdrawal is no longer pending.',
      { currentStatus: transaction.status },
    );
  }

  return updateStatus(transaction, 'cancelled');
}

/** What the settlement job does when it picks up a pending withdrawal. */
export function startProcessing(database: MockDatabase, transactionId: string): Transaction {
  const transaction = findTransaction(database, transactionId);
  const isPendingWithdrawal = transaction.type === 'withdrawal' && transaction.status === 'pending';
  return isPendingWithdrawal ? updateStatus(transaction, 'processing') : transaction;
}

function updateStatus(transaction: Transaction, status: Transaction['status']): Transaction {
  transaction.status = status;
  transaction.updatedAt = new Date().toISOString();
  return transaction;
}
