import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import type { CreateTransferInput } from '@/domain/transaction';
import { createTransferSchema, type TransferFormValues } from './transferSchema';
import styles from './TransferForm.module.scss';

interface TransferFormProps {
  accounts: Account[];
  defaultSourceId: string;
  isProcessing: boolean;
  errorMessage: string | null;
  onDirtyChange: (isDirty: boolean) => void;
  onSubmit: (input: CreateTransferInput) => Promise<void>;
}

export function TransferForm({
  accounts,
  defaultSourceId,
  isProcessing,
  errorMessage,
  onDirtyChange,
  onSubmit,
}: TransferFormProps) {
  const { register, handleSubmit, setValue, control, formState } = useForm<
    TransferFormValues,
    unknown,
    CreateTransferInput
  >({
    resolver: zodResolver(createTransferSchema(accounts)),
    defaultValues: {
      sourceAccountId: defaultSourceId,
      destinationAccountId: '',
      amount: '',
      memo: '',
    },
  });
  const { errors } = formState;

  const sourceAccountId = useWatch({ control, name: 'sourceAccountId' });
  const source = accounts.find(({ id }) => id === sourceAccountId);
  const destinations = accounts.filter(
    ({ id, currency }) => id !== sourceAccountId && currency === source?.currency,
  );

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      onChange={() => onDirtyChange(true)}
    >
      <FormField
        id="transfer-source"
        label="From"
        error={errors.sourceAccountId?.message}
        hint={source && `${formatMoney(source.availableBalance)} available`}
      >
        <Select
          id="transfer-source"
          aria-describedby="transfer-source-message"
          {...register('sourceAccountId', {
            onChange: () => setValue('destinationAccountId', ''),
          })}
        >
          {accounts.map(({ id, name, maskedNumber, currency }) => (
            <option key={id} value={id}>
              {name} {maskedNumber} ({currency})
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        id="transfer-destination"
        label="To"
        error={errors.destinationAccountId?.message}
        hint={
          destinations.length === 0 && `You have no other ${source?.currency} account to send to.`
        }
      >
        <Select
          id="transfer-destination"
          disabled={destinations.length === 0}
          aria-invalid={Boolean(errors.destinationAccountId)}
          aria-describedby="transfer-destination-message"
          {...register('destinationAccountId')}
        >
          <option value="">Choose an account</option>
          {destinations.map(({ id, name, maskedNumber }) => (
            <option key={id} value={id}>
              {name} {maskedNumber}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        id="transfer-amount"
        label={`Amount (${source?.currency ?? ''})`}
        error={errors.amount?.message}
      >
        <Input
          id="transfer-amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder={source?.currency === 'JPY' ? '0' : '0.00'}
          aria-invalid={Boolean(errors.amount)}
          aria-describedby="transfer-amount-message"
          {...register('amount')}
        />
      </FormField>

      <FormField id="transfer-memo" label="Memo (optional)" error={errors.memo?.message}>
        <Input
          id="transfer-memo"
          autoComplete="off"
          aria-invalid={Boolean(errors.memo)}
          aria-describedby="transfer-memo-message"
          {...register('memo')}
        />
      </FormField>

      {isProcessing && (
        <Alert tone="info">Processing your transfer. Keep this window open until it is done.</Alert>
      )}
      {errorMessage && <Alert tone="error">{errorMessage}</Alert>}

      <div className={styles.actions}>
        <Button type="submit" loading={isProcessing}>
          Send transfer
        </Button>
      </div>
    </form>
  );
}
