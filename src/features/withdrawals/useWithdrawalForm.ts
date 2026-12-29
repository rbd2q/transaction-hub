import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { Account } from '@/domain/account';
import { CURRENCY_FRACTION_DIGITS, formatMoney, type Money } from '@/domain/money';
import type { WithdrawalMethod, WithdrawalQuote } from '@/domain/withdrawal';
import { reportError } from '@/lib/reportError';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { refreshWithdrawalData, useWithdrawalMethods, useWithdrawalQuote } from './api';
import { readPendingWithdrawal } from './pendingWithdrawal';
import { withdrawalRecovery } from './withdrawalError';
import { createWithdrawalSchema } from './withdrawalSchema';

const BASIS_POINTS_PER_PERCENT = 100;
const BASIS_POINTS_PER_UNIT = 10_000;
const QUOTE_DELAY_MS = 500;

function formatAmountInput({ amountMinor, currency }: Money) {
  const digits = CURRENCY_FRACTION_DIGITS[currency];

  return (amountMinor / 10 ** digits).toFixed(digits);
}

function getMethodHint(
  { feeBasisPoints, estimatedArrival }: WithdrawalMethod,
  quote?: WithdrawalQuote,
) {
  // A valid quote can outlive the rate shown in the payment method list.
  if (quote) {
    const expectedFee = Math.round(
      (quote.amount.amountMinor * feeBasisPoints) / BASIS_POINTS_PER_UNIT,
    );
    if (expectedFee !== quote.fee.amountMinor) return estimatedArrival;
  }

  return `${feeBasisPoints / BASIS_POINTS_PER_PERCENT}% fee · ${estimatedArrival}`;
}

export function useWithdrawalForm(accounts: Account[], defaultSourceId: string) {
  const queryClient = useQueryClient();
  const [restored] = useState(readPendingWithdrawal);
  const [review, setReview] = useState(restored);
  const [accountId, setAccountId] = useState(restored?.account.id ?? defaultSourceId);
  const account = accounts.find(({ id }) => id === accountId);
  const {
    data: methods = [],
    isPending,
    isFetching: updatingMethods,
    isError,
    refetch: retryMethods,
  } = useWithdrawalMethods(accountId);
  const schema = account && createWithdrawalSchema(account, methods);
  const { control, register, formState, reset, setValue, setError, clearErrors, handleSubmit } =
    useForm({
      defaultValues: {
        methodId: restored?.method.id ?? '',
        amount: restored ? formatAmountInput(restored.quote.amount) : '',
      },
      resolver: schema && zodResolver(schema),
    });
  const { errors } = formState;
  const [methodId, amount] = useWatch({ control, name: ['methodId', 'amount'] });
  const params = schema?.safeParse({ methodId, amount }).data;
  const debouncedAmount = useDebouncedValue(params?.amountMinor, QUOTE_DELAY_MS);
  const notice = errors.root?.withdrawal;
  const needsCorrection = notice?.type === 'amount';
  const quoteParams = params && !isError && !review && !needsCorrection ? params : null;
  const amountSettled = params?.amountMinor === debouncedAmount;
  const {
    data: cachedQuote,
    isStale,
    isFetching,
    error: quoteError,
    refetch: retryQuote,
  } = useWithdrawalQuote(quoteParams, amountSettled);
  const quote = isStale || quoteError ? undefined : cachedQuote;
  const calculating = !!quoteParams && !quote && (!amountSettled || isFetching);

  const method = methods.find(({ id }) => id === methodId);
  const balanceHint = account && `${formatMoney(account.availableBalance)} available`;
  const methodHint = method && getMethodHint(method, quote);
  const amountHint =
    method && `Between ${formatMoney(method.minimum)} and ${formatMoney(method.maximum)}`;
  const isYen = account?.currency === 'JPY';
  const hasMethods = methods.some(({ isAvailable }) => isAvailable);
  const disabled = !account || isPending || isError || !hasMethods;

  const recover = useCallback(
    (error: Error | 'QUOTE_EXPIRED') => {
      const recovery = withdrawalRecovery(error);
      if (!recovery) return false;

      const { type, message, refresh } = recovery;
      if (type === 'method') setValue('methodId', '');
      refreshWithdrawalData(queryClient, accountId, refresh).catch(reportError);
      setError('root.withdrawal', { type, message });

      return true;
    },
    [accountId, queryClient, setError, setValue],
  );

  useEffect(() => {
    if (quoteError) recover(quoteError);
  }, [quoteError, recover]);

  useEffect(() => {
    if (!restored || review || isPending || updatingMethods || isError) return;

    if (methodId && !method?.isAvailable) {
      setValue('methodId', '');
    }
  }, [restored, review, isPending, updatingMethods, isError, methodId, method, setValue]);

  function clearNotice() {
    if (notice) clearErrors('root.withdrawal');
  }

  function changeAccount(event: ChangeEvent<HTMLSelectElement>) {
    setAccountId(event.target.value);
    reset({ methodId: '', amount: '' });
  }

  function reviewWithdrawal() {
    if (!account || !method || !quote || calculating || quoteError) return;
    if (Date.parse(quote.expiresAt) <= Date.now()) {
      recover('QUOTE_EXPIRED');
      return retryQuote();
    }

    // Reuse the same key even when the response is lost and the customer retries.
    setReview({ account, method, quote, idempotencyKey: crypto.randomUUID() });
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    return handleSubmit(reviewWithdrawal)(event);
  }

  function back() {
    setReview(null);
  }

  return {
    accountId,
    review,
    isRestored: !!restored,
    back,
    quote,
    calculating,
    quoteError: !!quoteError,
    recover,
    clearNotice,
    updatingMethods,
    notice: notice?.message,
    retryQuote,
    currency: account?.currency,
    methods,
    isPending,
    isError,
    showEmpty: !isPending && !isError && !hasMethods,
    disabled,
    balanceHint,
    methodHint,
    amountHint,
    isYen,
    register,
    errors,
    changeAccount,
    retryMethods,
    onSubmit,
  };
}
