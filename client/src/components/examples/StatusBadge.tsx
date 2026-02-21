import StatusBadge from '../common/StatusBadge';
import { Stack } from '@mui/joy';

export default function StatusBadgeExample() {
  return (
    <Stack direction="row" spacing={2} flexWrap="wrap">
      <StatusBadge status="new" />
      <StatusBadge status="in_progress" />
      <StatusBadge status="completed" />
      <StatusBadge status="cancelled" />
    </Stack>
  );
}
