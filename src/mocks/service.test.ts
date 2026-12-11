import { beforeEach, describe, expect, it } from 'vitest';
import type { CreateTransferInput } from '@/domain/transaction';
import {
  cancelTransaction,
  createTransfer,
  getBalance,
  listTransactions,
  runIdempotent,
} from './service';
import { readDatabase, resetDatabase, type MockDatabase } from './store';

const TRANSFER: CreateTransferInput = {
  sourceAccountId: 'acc_operating',
  destinationAccountId: 'acc_reserve',
  amount: { amountMinor: 10_000, currency: 'USD' },
  memo: '',
};

const LIST = {
  accountId: 'acc_operating',
  type: null,
  status: null,
  search: '',
  page: 1,
  pageSize: 10,
};

let database: MockDatabase;

beforeEach(() => {
  database = resetDatabase();
});

const available = (accountId: string) => getBalance(database, accountId).available.amountMinor;

describe('transfers', () => {
  it('moves money between accounts', () => {
    const source = available('acc_operating');
    const destination = available('acc_reserve');

    createTransfer(database, TRANSFER);

    expect(available('acc_operating')).toBe(source - 10_000);
    expect(available('acc_reserve')).toBe(destination + 10_000);
  });

  it.each([
    ['SAME_ACCOUNT', { destinationAccountId: 'acc_operating' }],
    ['CURRENCY_MISMATCH', { destinationAccountId: 'acc_tokyo' }],
    ['INVALID_AMOUNT', { amount: { amountMinor: 0, currency: 'USD' } }],
    ['INVALID_AMOUNT', { amount: { amountMinor: 10.5, currency: 'USD' } }],
    ['TRANSFER_LIMIT_EXCEEDED', { amount: { amountMinor: 5_000_001, currency: 'USD' } }],
    ['ACCOUNT_NOT_FOUND', { destinationAccountId: 'acc_unknown' }],
  ] satisfies [string, Partial<CreateTransferInput>][])('rejects with %s', (code, changes) => {
    expect(() => createTransfer(database, { ...TRANSFER, ...changes })).toThrow(
      expect.objectContaining({ code }),
    );
  });

  it('fails with INSUFFICIENT_FUNDS above the available balance', () => {
    const amount = { amountMinor: available('acc_payroll') + 1, currency: 'USD' } as const;
    expect(() =>
      createTransfer(database, { ...TRANSFER, sourceAccountId: 'acc_payroll', amount }),
    ).toThrow(expect.objectContaining({ code: 'INSUFFICIENT_FUNDS' }));
  });
});

describe('cancellation', () => {
  const find = (status: string, type = 'withdrawal') => {
    const match = database.transactions.findLast(
      (item) => item.status === status && item.type === type,
    );
    if (!match) throw new Error(`The seed has no ${status} ${type}.`);
    return match;
  };

  it('releases the held funds of a pending withdrawal', () => {
    const withdrawal = find('pending');
    const before = getBalance(database, withdrawal.accountId);

    cancelTransaction(database, withdrawal.id);

    const after = getBalance(database, withdrawal.accountId);
    const { amountMinor } = withdrawal.amount;
    expect(withdrawal.status).toBe('cancelled');
    expect(after.available.amountMinor).toBe(before.available.amountMinor + amountMinor);
    expect(after.pendingWithdrawals.amountMinor).toBe(
      before.pendingWithdrawals.amountMinor - amountMinor,
    );
  });

  it('409 with currentStatus once the withdrawal is no longer pending', () => {
    expect(() => cancelTransaction(database, find('processing').id)).toThrow(
      expect.objectContaining({
        status: 409,
        code: 'TRANSACTION_STATUS_CONFLICT',
        details: { currentStatus: 'processing' },
      }),
    );
  });

  it('rejects transactions that are not withdrawals', () => {
    expect(() => cancelTransaction(database, find('pending', 'deposit').id)).toThrow(
      expect.objectContaining({ status: 422, code: 'TRANSACTION_NOT_CANCELLABLE' }),
    );
  });
});

describe('idempotency', () => {
  const transfer = (key: string | null, fingerprint = 'transfer') =>
    runIdempotent(database, key, fingerprint, () => createTransfer(database, TRANSFER));

  it('replays the first result for the same key', () => {
    const before = available('acc_operating');

    expect(transfer('key-1')).toEqual(transfer('key-1'));
    expect(available('acc_operating')).toBe(before - 10_000);
  });

  it('rejects a missing key and a key used for another request', () => {
    transfer('key-1');

    expect(() => transfer(null)).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => transfer('key-1', 'other')).toThrow(
      expect.objectContaining({ status: 409, code: 'IDEMPOTENCY_KEY_REUSED' }),
    );
  });

  it('lets a rejected request be sent again with the same key', () => {
    const reject = () =>
      runIdempotent(database, 'key-1', 'transfer', () => {
        throw new Error('Rejected.');
      });

    expect(reject).toThrow('Rejected.');
    expect(transfer('key-1').status).toBe('completed');
  });
});

describe('transaction list', () => {
  it('combines filters and search', () => {
    const { items } = listTransactions(database, {
      ...LIST,
      type: 'withdrawal',
      status: 'completed',
      search: 'office rent',
    });

    expect(items).toHaveLength(2);
    expect(items.every(({ description }) => description === 'Office rent')).toBe(true);
  });

  it('splits results into pages, newest first', () => {
    const first = listTransactions(database, LIST);
    const second = listTransactions(database, { ...LIST, page: 2 });

    expect(first.items).toHaveLength(10);
    expect(first.totalPages).toBe(Math.ceil(first.totalItems / 10));
    expect((first.items.at(-1)?.createdAt ?? '') > (second.items[0]?.createdAt ?? '')).toBe(true);
  });

  it('empty page past the end', () => {
    expect(listTransactions(database, { ...LIST, page: 99 }).items).toEqual([]);
  });

  it('shows incoming transfers to the receiving account', () => {
    const { items } = listTransactions(database, {
      ...LIST,
      accountId: 'acc_reserve',
      type: 'internal_transfer',
    });

    expect(items.some(({ destinationAccountId }) => destinationAccountId === 'acc_reserve')).toBe(
      true,
    );
  });
});

describe('storage', () => {
  it('reseeds when localStorage is corrupt', () => {
    localStorage.setItem('transaction-hub:mock-db', '{ not json');

    expect(readDatabase().transactions).toHaveLength(database.transactions.length);
  });
});
