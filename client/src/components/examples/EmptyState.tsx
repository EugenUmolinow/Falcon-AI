import EmptyState from '../common/EmptyState';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';

export default function EmptyStateExample() {
  return (
    <EmptyState
      icon={<LocalShippingRoundedIcon sx={{ fontSize: 48 }} />}
      title="Нет заказов"
      description="Создайте свой первый заказ для начала работы с системой управления логистикой"
      actionLabel="Создать заказ"
      onAction={() => console.log('Create order clicked')}
    />
  );
}
