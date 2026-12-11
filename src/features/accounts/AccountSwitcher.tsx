import type { Account } from '@/domain/account';
import { formatMoney } from '@/domain/money';
import styles from './AccountSwitcher.module.scss';

interface AccountSwitcherProps {
  accounts: Account[];
  selectedId: string;
  onSelect: (accountId: string) => void;
}

export function AccountSwitcher({ accounts, selectedId, onSelect }: AccountSwitcherProps) {
  return (
    <nav aria-label="Accounts" className={styles.accounts}>
      {accounts.map(({ id, name, maskedNumber, availableBalance }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === selectedId}
          onClick={() => onSelect(id)}
          className={styles.account}
        >
          <span className={styles.heading}>
            <span className={styles.name}>{name}</span>
            <span className={styles.number}>{maskedNumber}</span>
          </span>
          <span className={styles.balance}>{formatMoney(availableBalance)}</span>
        </button>
      ))}
    </nav>
  );
}
