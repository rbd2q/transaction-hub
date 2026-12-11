import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/Badge';
import type { TransactionStatus } from '@/domain/transaction';
import { STATUS_LABELS } from './labels';

const TONES: Record<TransactionStatus, ComponentProps<typeof Badge>['tone']> = {
  pending: 'warning',
  processing: 'info',
  completed: 'success',
  failed: 'danger',
  cancelled: 'neutral',
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return <Badge tone={TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
