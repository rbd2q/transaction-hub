import { Button } from '@/components/ui/Button';
import type { TransactionPage } from '@/domain/transaction';
import styles from './Pagination.module.scss';

interface PaginationProps {
  page: TransactionPage;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, onPageChange }: PaginationProps) {
  const first = (page.page - 1) * page.pageSize + 1;
  const last = first + page.items.length - 1;

  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      <p className={styles.range}>
        {first}–{last} of {page.totalItems}
      </p>
      <div className={styles.buttons}>
        <Button
          variant="secondary"
          disabled={page.page <= 1}
          onClick={() => onPageChange(page.page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          disabled={page.page >= page.totalPages}
          onClick={() => onPageChange(page.page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
