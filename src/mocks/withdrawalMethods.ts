import type { WithdrawalMethod } from '@/domain/withdrawal';

const usd = (amountMinor: number) => ({ amountMinor, currency: 'USD' }) as const;
const jpy = (amountMinor: number) => ({ amountMinor, currency: 'JPY' }) as const;

const BANK_TRANSFER: WithdrawalMethod = {
  id: 'bank_transfer',
  name: 'Bank transfer',
  feeBasisPoints: 50,
  minimum: usd(5_000),
  maximum: usd(25_000_000),
  estimatedArrival: '1 to 2 business days',
  isAvailable: true,
};

const CARD: WithdrawalMethod = {
  id: 'card',
  name: 'Debit card •••• 3308',
  feeBasisPoints: 150,
  minimum: usd(1_000),
  maximum: usd(500_000),
  estimatedArrival: 'Within 30 minutes',
  isAvailable: true,
};

const WALLET: WithdrawalMethod = {
  id: 'wallet',
  name: 'Business e-wallet for treasury and international supplier payments (USD and EUR)',
  feeBasisPoints: 225,
  minimum: usd(2_000),
  maximum: usd(1_000_000),
  estimatedArrival: 'Same day',
  isAvailable: true,
};

const PAPER_CHECK: WithdrawalMethod = {
  id: 'paper_check',
  name: 'Paper check',
  feeBasisPoints: 25,
  minimum: usd(10_000),
  maximum: usd(1_000_000),
  estimatedArrival: '5 to 7 business days',
  isAvailable: false,
};

const DOMESTIC_TRANSFER: WithdrawalMethod = {
  id: 'domestic_transfer',
  name: 'Domestic bank transfer',
  feeBasisPoints: 30,
  minimum: jpy(1_000),
  maximum: jpy(3_000_000),
  estimatedArrival: 'Next business day',
  isAvailable: true,
};

/** Accounts that are not listed cannot make withdrawals. */
export const WITHDRAWAL_METHODS: Record<string, WithdrawalMethod[]> = {
  acc_operating: [BANK_TRANSFER, CARD, WALLET, PAPER_CHECK],
  acc_reserve: [BANK_TRANSFER, WALLET],
  acc_tokyo: [DOMESTIC_TRANSFER],
};
