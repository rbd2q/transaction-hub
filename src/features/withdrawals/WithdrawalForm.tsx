import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { Account } from '@/domain/account';
import type { useWithdrawalForm } from './useWithdrawalForm';
import { WithdrawalSummary } from './WithdrawalSummary';
import styles from './WithdrawalForm.module.scss';

interface WithdrawalFormProps {
  accounts: Account[];
  form: ReturnType<typeof useWithdrawalForm>;
}

export function WithdrawalForm({ accounts, form }: WithdrawalFormProps) {
  const {
    accountId,
    currency,
    methods,
    isPending,
    isError,
    showEmpty,
    disabled,
    balanceHint,
    methodHint,
    amountHint,
    isYen,
    register,
    errors,
    changeAccount,
    retryMethods,
    quote,
    calculating,
    quoteError,
    clearNotice,
    updatingMethods,
    notice,
    retryQuote,
    onSubmit,
  } = form;

  return (
    <form className={styles.form} noValidate onSubmit={onSubmit} onChange={clearNotice}>
      <FormField id="withdrawal-account" label="From account" hint={balanceHint}>
        <Select
          id="withdrawal-account"
          aria-describedby="withdrawal-account-message"
          value={accountId}
          onChange={changeAccount}
        >
          {accounts.map(({ id, name, maskedNumber, currency }) => (
            <option key={id} value={id}>
              {name} {maskedNumber} ({currency})
            </option>
          ))}
        </Select>
      </FormField>
      {isError && (
        <Alert
          tone="error"
          action={
            <Button variant="secondary" onClick={() => void retryMethods()}>
              Try again
            </Button>
          }
        >
          Payment methods could not be loaded.
        </Alert>
      )}
      {showEmpty && <Alert tone="info">This account has no payment methods for withdrawals.</Alert>}
      <FormField
        id="withdrawal-method"
        label="Payment method"
        hint={methodHint}
        error={errors.methodId?.message}
      >
        <Select
          id="withdrawal-method"
          disabled={disabled}
          aria-invalid={!!errors.methodId}
          aria-describedby={methodHint || errors.methodId ? 'withdrawal-method-message' : undefined}
          {...register('methodId', { deps: 'amount' })}
        >
          <option value="">
            {isPending ? 'Loading payment methods…' : 'Choose a payment method'}
          </option>
          {methods.map(({ id, name, isAvailable }) => (
            <option key={id} value={id} disabled={!isAvailable}>
              {name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField
        id="withdrawal-amount"
        label={`Amount (${currency ?? ''})`}
        hint={amountHint}
        error={errors.amount?.message}
      >
        <Input
          id="withdrawal-amount"
          disabled={disabled}
          inputMode={isYen ? 'numeric' : 'decimal'}
          autoComplete="off"
          placeholder={isYen ? '0' : '0.00'}
          aria-invalid={!!errors.amount}
          aria-describedby={amountHint || errors.amount ? 'withdrawal-amount-message' : undefined}
          {...register('amount')}
        />
      </FormField>
      <WithdrawalSummary quote={quote} loading={calculating} />
      {notice && <Alert tone="error">{notice}</Alert>}
      {quoteError && !calculating && (
        <Alert
          tone="error"
          action={
            <Button variant="secondary" onClick={() => void retryQuote()}>
              Try again
            </Button>
          }
        >
          The fee could not be calculated.
        </Alert>
      )}
      <Button
        type="submit"
        className={styles.continueButton}
        loading={calculating}
        disabled={disabled || calculating || quoteError || updatingMethods}
      >
        Continue
      </Button>
    </form>
  );
}
