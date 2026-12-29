import { z } from 'zod';
import type { Account } from '@/domain/account';
import { CURRENCY_FRACTION_DIGITS, formatMoney, parseAmount } from '@/domain/money';
import type { WithdrawalMethod } from '@/domain/withdrawal';

export function createWithdrawalSchema(account: Account, methods: WithdrawalMethod[]) {
  const { currency, availableBalance } = account;
  const digits = CURRENCY_FRACTION_DIGITS[currency];

  return z
    .object({
      methodId: z.string(),
      amount: z.string(),
    })
    .transform(({ methodId, amount }, context) => {
      const amountMinor = parseAmount(amount, currency);
      const method = methods.find(({ id }) => id === methodId);

      if (!method?.isAvailable) {
        context.addIssue({
          code: 'custom',
          path: ['methodId'],
          message: 'Choose a payment method.',
        });
      }

      if (!amountMinor) {
        const message =
          digits > 0
            ? `Enter an amount above zero with up to ${digits} decimals.`
            : 'Enter a whole amount above zero.';
        context.addIssue({ code: 'custom', path: ['amount'], message });
        return z.NEVER;
      }

      if (
        method &&
        (amountMinor < method.minimum.amountMinor || amountMinor > method.maximum.amountMinor)
      ) {
        context.addIssue({
          code: 'custom',
          path: ['amount'],
          message: `Enter an amount between ${formatMoney(method.minimum)} and ${formatMoney(method.maximum)}.`,
        });
      } else if (amountMinor > availableBalance.amountMinor) {
        context.addIssue({
          code: 'custom',
          path: ['amount'],
          message: `You only have ${formatMoney(availableBalance)} available.`,
        });
      }

      return { accountId: account.id, methodId, amountMinor };
    });
}
