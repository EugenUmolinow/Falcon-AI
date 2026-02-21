import { Chip } from '@mui/joy';
import { OrderStatus } from '@/types';

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusConfig = {
  new: {
    label: 'New',
    color: 'primary' as const,
  },
  in_progress: {
    label: 'In Progress',
    color: 'warning' as const,
  },
  completed: {
    label: 'Completed',
    color: 'success' as const,
  },
  cancelled: {
    label: 'Cancelled',
    color: 'danger' as const,
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.new;

  return (
    <Chip
      color={config.color}
      size="sm"
      variant="soft"
      sx={{ borderRadius: 'sm' }}
    >
      {config.label}
    </Chip>
  );
}
