import { describe, expect, it } from 'vitest';
import { getBalance } from './service';
import { readDatabase } from './store';
import {
  QUOTE_LIFETIME_MS,
  calculateFeeMinor,
  createWithdrawal,
  listWithdrawalMethods,
  quoteWithdrawal,
} from './withdrawals';

const CARD = { accountId: 'acc_operating', methodId: 'card' };

describe('withdrawal methods', () => {
  it('depend on the account', () => {
    const idsFor = (accountId: string) =>
      listWithdrawalMethods(readDatabase(), accountId).map(({ id }) => id);

    expect(idsFor('acc_operating')).toEqual(['bank_transfer', 'card', 'wallet', 'paper_check']);
    expect(idsFor('acc_reserve')).toEqual(['bank_transfer', 'wallet']);
    expect(idsFor('acc_payroll')).toEqual([]);
  });
});

describe('withdrawal quotes', () => {
  it.each([
    [1_000, 150, 15],
    [1_100, 150, 17],
    [1_233, 150, 18],
    [12_500, 150, 188],
    [1_001, 30, 3],
  ])('rounds the fee for %i at %i basis points to %i', (amountMinor, rate, fee) => {
    expect(calculateFeeMinor(amountMinor, rate)).toBe(fee);
  });

  it('takes the fee from the amount', () => {
    const quote = quoteWithdrawal(readDatabase(), { ...CARD, amountMinor: 10_000 });
    expect(quote).toMatchObject({
      amount: { amountMinor: 10_000, currency: 'USD' },
      fee: { amountMinor: 150 },
      netAmount: { amountMinor: 9_850 },
    });
  });

  it('accepts both limits and nothing outside them', () => {
    const quote = (amountMinor: number) => () =>
      quoteWithdrawal(readDatabase(), { ...CARD, amountMinor });

    expect(quote(1_000)).not.toThrow();
    expect(quote(500_000)).not.toThrow();
    for (const amount of [999, 500_001]) {
      expect(quote(amount)).toThrow(
        expect.objectContaining({
          code: 'AMOUNT_OUT_OF_RANGE',
          details: { minimumMinor: 1_000, maximumMinor: 500_000, currency: 'USD' },
        }),
      );
    }
  });

  it('rejects methods that are missing or not available', () => {
    const quote = (methodId: string) => () =>
      quoteWithdrawal(readDatabase(), { ...CARD, methodId, amountMinor: 20_000 });

    expect(quote('paper_check')).toThrow(expect.objectContaining({ code: 'METHOD_UNAVAILABLE' }));
    expect(quote('domestic_transfer')).toThrow(
      expect.objectContaining({ code: 'METHOD_NOT_FOUND' }),
    );
  });
});

describe('creating a withdrawal', () => {
  it('creates a pending transaction and holds the whole amount', () => {
    const database = readDatabase();
    const before = getBalance(database, 'acc_operating');
    const { token } = quoteWithdrawal(database, { ...CARD, amountMinor: 10_000 });

    const { transaction } = createWithdrawal(database, token);

    const after = getBalance(database, 'acc_operating');
    expect(transaction).toMatchObject({ type: 'withdrawal', status: 'pending' });
    expect(after.available.amountMinor).toBe(before.available.amountMinor - 10_000);
    expect(after.pendingWithdrawals.amountMinor).toBe(
      before.pendingWithdrawals.amountMinor + 10_000,
    );
  });

  it('rejects a quote after two minutes', () => {
    const database = readDatabase();
    const now = Date.now();
    const params = { ...CARD, amountMinor: 10_000 };
    const { token } = quoteWithdrawal(database, params, undefined, now);

    expect(() =>
      createWithdrawal(database, token, undefined, now + QUOTE_LIFETIME_MS - 1),
    ).not.toThrow();
    expect(() => createWithdrawal(database, token, undefined, now + QUOTE_LIFETIME_MS)).toThrow(
      expect.objectContaining({ code: 'QUOTE_EXPIRED' }),
    );
  });

  it('checks the balance again', () => {
    const database = readDatabase();
    const quote = { accountId: 'acc_reserve', methodId: 'bank_transfer', amountMinor: 5_000_000 };
    const { token } = quoteWithdrawal(database, quote);
    createWithdrawal(database, token);

    expect(() => createWithdrawal(database, token)).toThrow(
      expect.objectContaining({ code: 'INSUFFICIENT_FUNDS' }),
    );
  });
});
