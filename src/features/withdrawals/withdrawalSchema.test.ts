import { describe, expect, it } from 'vitest';
import { listAccounts } from '@/mocks/service';
import { readDatabase } from '@/mocks/store';
import { listWithdrawalMethods } from '@/mocks/withdrawals';
import { createWithdrawalSchema } from './withdrawalSchema';

function schemaFor(accountId: string, balanceMinor?: number) {
  const database = readDatabase();
  const account = listAccounts(database).find(({ id }) => id === accountId);

  if (!account) throw new Error('Unknown test account.');
  if (balanceMinor !== undefined) account.availableBalance.amountMinor = balanceMinor;

  return createWithdrawalSchema(account, listWithdrawalMethods(database, accountId));
}

describe('createWithdrawalSchema', () => {
  it.each([
    ['10', 1_000],
    ['1,250.50', 125_050],
    ['5,000.00', 500_000],
  ])('converts %s to a card quote request including both limits', (amount, amountMinor) => {
    const schema = schemaFor('acc_operating');

    expect(schema.parse({ methodId: 'card', amount })).toEqual({
      accountId: 'acc_operating',
      methodId: 'card',
      amountMinor,
    });
  });

  it.each(['9.99', '5000.01'])('rejects %s outside the card limits', (amount) => {
    const schema = schemaFor('acc_operating');

    expect(schema.safeParse({ methodId: 'card', amount }).success).toBe(false);
  });

  it('allows the full available balance and rejects one cent more', () => {
    const schema = schemaFor('acc_operating', 10_000);

    expect(schema.safeParse({ methodId: 'card', amount: '100' }).success).toBe(true);
    expect(schema.safeParse({ methodId: 'card', amount: '100.01' }).success).toBe(false);
  });

  it('accepts only whole yen and keeps the amount in yen', () => {
    const schema = schemaFor('acc_tokyo');
    const methodId = 'domestic_transfer';

    expect(schema.parse({ methodId, amount: '1,000' }).amountMinor).toBe(1_000);
    expect(schema.safeParse({ methodId, amount: '1000.5' }).success).toBe(false);
  });

  it('rejects an unavailable method even when the amount is within its limits', () => {
    const schema = schemaFor('acc_operating');

    expect(schema.safeParse({ methodId: 'paper_check', amount: '150' }).success).toBe(false);
  });
});
