import { useState } from 'react';
import DataTable from '../common/DataTable';
import StatusBadge from '../common/StatusBadge';
import { Order, TableColumn } from '@/types';

const mockOrders: Order[] = [
  {
    id: '1',
    orderNumber: 'ORD-2025-001',
    customer: 'ООО "Логистика Плюс"',
    origin: 'Москва',
    destination: 'Санкт-Петербург',
    status: 'in_progress',
    carrier: 'Транс Карго',
    createdAt: '2025-01-15',
  },
  {
    id: '2',
    orderNumber: 'ORD-2025-002',
    customer: 'АО "Транспортные Решения"',
    origin: 'Новосибирск',
    destination: 'Екатеринбург',
    status: 'new',
    createdAt: '2025-01-16',
  },
  {
    id: '3',
    orderNumber: 'ORD-2025-003',
    customer: 'ИП Петров',
    origin: 'Казань',
    destination: 'Москва',
    status: 'completed',
    carrier: 'Быстрая Доставка',
    createdAt: '2025-01-14',
  },
];

const columns: TableColumn<Order>[] = [
  { key: 'orderNumber', label: 'Номер заказа', sortable: true },
  { key: 'customer', label: 'Клиент', sortable: true },
  { key: 'origin', label: 'Откуда', sortable: true },
  { key: 'destination', label: 'Куда', sortable: true },
  {
    key: 'status',
    label: 'Статус',
    render: (_, row) => <StatusBadge status={row.status} />,
  },
  { key: 'carrier', label: 'Перевозчик' },
];

export default function DataTableExample() {
  const [page, setPage] = useState(1);

  return (
    <DataTable
      columns={columns}
      data={mockOrders}
      pagination={{
        page,
        pageSize: 10,
        total: 23,
      }}
      onPageChange={setPage}
      onSort={(key, direction) => console.log('Sort:', key, direction)}
    />
  );
}
