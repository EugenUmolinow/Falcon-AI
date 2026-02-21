import LoadingSpinner from '../common/LoadingSpinner';
import { Stack } from '@mui/joy';

export default function LoadingSpinnerExample() {
  return (
    <Stack spacing={4}>
      <LoadingSpinner text="Загрузка данных..." />
      <LoadingSpinner variant="skeleton" rows={5} />
    </Stack>
  );
}
