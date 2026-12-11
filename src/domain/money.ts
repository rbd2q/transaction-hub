/** Minor unit digits per currency (ISO 4217). */
export const CURRENCY_FRACTION_DIGITS = { USD: 2, JPY: 0 } as const;

export type CurrencyCode = keyof typeof CURRENCY_FRACTION_DIGITS;

/** Amounts are always integers in the currency's minor unit: $12.34 is 1234, ¥500 is 500. */
export interface Money {
  amountMinor: number;
  currency: CurrencyCode;
}

export function formatMoney({ amountMinor, currency }: Money): string {
  const digits = CURRENCY_FRACTION_DIGITS[currency];
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amountMinor / 10 ** digits);
}

/**
 * Parses user input such as "1,250.50" into minor units.
 * Returns null when the input is not a plain positive decimal, or is more precise than the currency.
 */
export function parseAmount(input: string, currency: CurrencyCode): number | null {
  // Commas are accepted as thousands separators only, so "2,50" is not read as 250.
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(input.trim());
  if (!match) return null;

  const digits = CURRENCY_FRACTION_DIGITS[currency];
  const whole = (match[1] ?? '').replaceAll(',', '');
  const fraction = match[2] ?? '';
  if (fraction.length > digits) return null;

  const amountMinor = Number(whole + fraction.padEnd(digits, '0'));
  return Number.isSafeInteger(amountMinor) ? amountMinor : null;
}
