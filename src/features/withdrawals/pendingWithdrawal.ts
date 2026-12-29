import type { Account } from '@/domain/account';
import type { WithdrawalMethod, WithdrawalQuote } from '@/domain/withdrawal';
import { reportError } from '@/lib/reportError';

export interface WithdrawalReviewData {
  idempotencyKey: string;
  account: Account;
  method: WithdrawalMethod;
  quote: WithdrawalQuote;
}

const STORAGE_KEY = 'transaction-hub:pending-withdrawal';

export function readPendingWithdrawal() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const review = JSON.parse(stored) as WithdrawalReviewData;
    if (review?.idempotencyKey && review.account?.id && review.method?.id && review.quote?.token) {
      return review;
    }
  } catch (error) {
    reportError(error);
  }

  return null;
}

export function savePendingWithdrawal(review: WithdrawalReviewData) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(review));
}

export function clearPendingWithdrawal() {
  sessionStorage.removeItem(STORAGE_KEY);
}
