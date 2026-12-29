import type { SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import { WithdrawalSummary } from './WithdrawalSummary';
import styles from './WithdrawalForm.module.scss';

interface WithdrawalFormProps {
  accounts: Account[];
  defaultSourceId: string;
}

export function WithdrawalForm({ accounts, defaultSourceId }: WithdrawalFormProps) {
  const { control, register } = useForm({
    defaultValues: { accountId: defaultSourceId, methodId: '', amount: '' },
  });
  const accountId = useWatch({ control, name: 'accountId' });

  const account = accounts.find(({ id }) => id === accountId);
  const balanceHint = account && `${formatMoney(account.availableBalance)} available`;
  const isYen = account?.currency === 'JPY';

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => event.preventDefault();

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <FormField id="withdrawal-account" label="From account" hint={balanceHint}>
        <Select
          id="withdrawal-account"
          aria-describedby="withdrawal-account-message"
          {...register('accountId')}
        >
          {accounts.map(({ id, name, maskedNumber, currency }) => (
            <option key={id} value={id}>
              {name} {maskedNumber} ({currency})
            </option>
          ))}
        </Select>
      </FormField>
      <FormField id="withdrawal-method" label="Payment method">
        <Select id="withdrawal-method" {...register('methodId')}>
          <option value="">Choose a payment method</option>
        </Select>
      </FormField>
      <FormField id="withdrawal-amount" label={`Amount (${account?.currency ?? ''})`}>
        <Input
          id="withdrawal-amount"
          inputMode={isYen ? 'numeric' : 'decimal'}
          autoComplete="off"
          placeholder={isYen ? '0' : '0.00'}
          {...register('amount')}
        />
      </FormField>
      <WithdrawalSummary />
      <Button className={styles.continueButton} aria-disabled="true">
        Continue
      </Button>
    </form>
  );
}
