import { z } from 'zod';
import type { Account } from '@/domain/account';
import { CURRENCY_FRACTION_DIGITS, parseAmount } from '@/domain/money';
import type { CreateTransferInput } from '@/domain/transaction';

/** Parses the string form values into the body for POST /api/transfers. */
export function createTransferSchema(accounts: Account[]) {
  const currencyOf = (accountId: string) =>
    accounts.find(({ id }) => id === accountId)?.currency ?? 'USD';

  return z
    .object({
      sourceAccountId: z.string().min(1, 'Choose an account.'),
      destinationAccountId: z.string().min(1, 'Choose an account.'),
      amount: z.string(),
      memo: z.string().trim().max(140, 'Use up to 140 characters.'),
    })
    .superRefine(({ sourceAccountId, amount }, context) => {
      const currency = currencyOf(sourceAccountId);
      if (parseAmount(amount, currency)) return;

      const digits = CURRENCY_FRACTION_DIGITS[currency];
      context.addIssue({
        code: 'custom',
        path: ['amount'],
        message:
          digits > 0
            ? `Enter an amount above zero with up to ${digits} decimals.`
            : 'Enter a whole amount above zero.',
      });
    })
    .transform(({ amount, ...values }): CreateTransferInput => {
      const currency = currencyOf(values.sourceAccountId);
      return { ...values, amount: { amountMinor: parseAmount(amount, currency) ?? 0, currency } };
    });
}

export type TransferFormValues = z.input<ReturnType<typeof createTransferSchema>>;
