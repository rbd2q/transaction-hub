import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type TransactionStatus,
  type TransactionType,
} from '@/domain/transaction';
import { STATUS_LABELS, TYPE_LABELS } from './labels';
import styles from './TransactionFilters.module.scss';

export interface TransactionFilterValues {
  type: TransactionType | null;
  status: TransactionStatus | null;
  search: string;
}

interface TransactionFiltersProps {
  values: TransactionFilterValues;
  onChange: (changes: Partial<TransactionFilterValues>) => void;
}

export function TransactionFilters({ values, onChange }: TransactionFiltersProps) {
  return (
    <div role="search" className={styles.filters}>
      <Input
        type="search"
        aria-label="Search transactions"
        placeholder="Search by reference, name or description"
        value={values.search}
        onChange={(event) => onChange({ search: event.target.value })}
      />
      <Select
        aria-label="Type"
        value={values.type ?? ''}
        onChange={(event) =>
          onChange({ type: (event.target.value || null) as TransactionType | null })
        }
      >
        <option value="">All types</option>
        {TRANSACTION_TYPES.map((type) => (
          <option key={type} value={type}>
            {TYPE_LABELS[type]}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Status"
        value={values.status ?? ''}
        onChange={(event) =>
          onChange({ status: (event.target.value || null) as TransactionStatus | null })
        }
      >
        <option value="">All statuses</option>
        {TRANSACTION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </Select>
    </div>
  );
}
