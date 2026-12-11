import styles from './Spinner.module.scss';

/** Decoration only. Set `aria-busy` on the element that is loading, or add a text. */
export function Spinner() {
  return <span aria-hidden="true" className={styles.spinner} />;
}
