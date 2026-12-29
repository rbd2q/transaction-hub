import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ChangeEvent, type SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import type { WithdrawalMethod, WithdrawalQuote } from '@/domain/withdrawal';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { useWithdrawalMethods, useWithdrawalQuote } from './api';
import { createWithdrawalSchema } from './withdrawalSchema';

const BASIS_POINTS_PER_PERCENT = 100;
const QUOTE_DELAY_MS = 500;

interface Review {
  idempotencyKey: string;
  account: Account;
  method: WithdrawalMethod;
  quote: WithdrawalQuote;
}

export function useWithdrawalForm(accounts: Account[], defaultSourceId: string) {
  const [review, setReview] = useState<Review | null>(null);
  const [accountId, setAccountId] = useState(defaultSourceId);
  const account = accounts.find(({ id }) => id === accountId);
  const {
    data: methods = [],
    isPending,
    isError,
    refetch: retryMethods,
  } = useWithdrawalMethods(accountId);
  const schema = account && createWithdrawalSchema(account, methods);
  const { control, register, formState, reset, handleSubmit } = useForm({
    defaultValues: { methodId: '', amount: '' },
    resolver: schema && zodResolver(schema),
  });
  const { errors } = formState;
  const [methodId, amount] = useWatch({ control, name: ['methodId', 'amount'] });
  const params = schema?.safeParse({ methodId, amount }).data;
  const debouncedAmount = useDebouncedValue(params?.amountMinor, QUOTE_DELAY_MS);
  const quoteParams = params && !isError && !review ? params : null;
  const amountSettled = params?.amountMinor === debouncedAmount;
  const {
    data: cachedQuote,
    isStale,
    isFetching,
    isError: quoteError,
    refetch: retryQuote,
  } = useWithdrawalQuote(quoteParams, amountSettled);
  const quote = isStale || quoteError ? undefined : cachedQuote;
  const calculating = !!quoteParams && !quote && (!amountSettled || isFetching);

  const method = methods.find(({ id }) => id === methodId);
  const balanceHint = account && `${formatMoney(account.availableBalance)} available`;
  const methodHint =
    method &&
    `${method.feeBasisPoints / BASIS_POINTS_PER_PERCENT}% fee · ${method.estimatedArrival}`;
  const amountHint =
    method && `Between ${formatMoney(method.minimum)} and ${formatMoney(method.maximum)}`;
  const isYen = account?.currency === 'JPY';
  const hasMethods = methods.some(({ isAvailable }) => isAvailable);
  const disabled = !account || isPending || isError || !hasMethods;

  function changeAccount(event: ChangeEvent<HTMLSelectElement>) {
    setAccountId(event.target.value);
    reset();
  }

  function reviewWithdrawal() {
    if (!account || !method || !quote || calculating || quoteError) return;
    if (Date.parse(quote.expiresAt) <= Date.now()) return retryQuote();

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
    back,
    quote,
    calculating,
    quoteError,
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
