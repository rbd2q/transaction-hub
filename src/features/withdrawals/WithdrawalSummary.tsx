import styles from './WithdrawalSummary.module.scss';

export function WithdrawalSummary() {
  return (
    <dl className={styles.summary}>
      <div className={styles.row}>
        <dt>Fee</dt>
        <dd>—</dd>
      </div>
      <div className={styles.row}>
        <dt>You receive</dt>
        <dd>—</dd>
      </div>
    </dl>
  );
}
