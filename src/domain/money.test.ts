import { describe, expect, it } from 'vitest';
import { formatMoney, parseAmount } from './money';

describe('formatMoney', () => {
  it('formats minor units using the decimals of the currency', () => {
    expect(formatMoney({ amountMinor: 123_456, currency: 'USD' })).toBe('$1,234.56');
    expect(formatMoney({ amountMinor: 123_456, currency: 'JPY' })).toBe('¥123,456');
  });
});

describe('parseAmount', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['1,250.50', 125_050],
    [' 0.07 ', 7],
    ['1.15', 115],
  ])('reads %j as %i cents', (input, expected) => {
    expect(parseAmount(input, 'USD')).toBe(expected);
  });

  it.each([
    '',
    'abc',
    '2,50',
    '1,2500',
    ',100',
    '-5',
    '1.234',
    '1.',
    '.5',
    '1e3',
    '99999999999999999999',
  ])('rejects %j', (input) => {
    expect(parseAmount(input, 'USD')).toBeNull();
  });

  it('JPY has no decimals', () => {
    expect(parseAmount('500', 'JPY')).toBe(500);
    expect(parseAmount('500.5', 'JPY')).toBeNull();
  });
});
