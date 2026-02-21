export interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  origin: string;
  destination: string;
  status: OrderStatus;
  carrier?: string;
  createdAt: string;
  deliveryDate?: string;
}

export interface Carrier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  rating: number;
}

export interface Broker {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  totalOrders: number;
}

export type OrderStatus = 'new' | 'in_progress' | 'completed' | 'cancelled';

export interface TableColumn<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
}
