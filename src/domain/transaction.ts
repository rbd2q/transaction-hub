import type { Money } from './money';

export const TRANSACTION_TYPES = ['deposit', 'withdrawal', 'internal_transfer'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled',
] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export interface Transaction {
  id: string;
  reference: string;
  type: TransactionType;
  status: TransactionStatus;
  /** The account that initiated the transaction. For transfers this is the source account. */
  accountId: string;
  // internal transfers only
  destinationAccountId: string | null;
  counterparty: string;
  description: string;
  /** Always positive. Direction follows from the type and the account being viewed. */
  amount: Money;
  createdAt: string;
  updatedAt: string;
  failureReason: string | null;
}

export interface TransactionPage {
  items: Transaction[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface TransactionListParams {
  accountId: string;
  type: TransactionType | null;
  status: TransactionStatus | null;
  search: string;
  page: number;
  pageSize: number;
}

export interface CreateTransferInput {
  sourceAccountId: string;
  destinationAccountId: string;
  amount: Money;
  memo: string;
}

export function isIncoming(transaction: Transaction, accountId: string): boolean {
  if (transaction.type === 'deposit') return true;
  return transaction.type === 'internal_transfer' && transaction.destinationAccountId === accountId;
}
