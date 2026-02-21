import { useState } from 'react';
import { Box, Button, Stack, IconButton, Tooltip, LinearProgress, Typography, Chip } from '@mui/joy';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import VisibilityIcon from '@mui/icons-material/Visibility';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DataTable from '@/components/common/DataTable';
import SearchBar from '@/components/common/SearchBar';
import StatusBadge from '@/components/common/StatusBadge';
import { TableColumn } from '@/types';
import { useWebSocket } from '@/hooks/use-websocket';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

type Order = {
  id: number;
  orderNumber: string;
  status: string;
  pickupAddress: string;
  pickupCity: string | null;
  pickupState: string | null;
  deliveryAddress: string;
  deliveryCity: string | null;
  deliveryState: string | null;
  carrierCompany: string | null;
  brokerCompany: string | null;
  assignedDriverId: number | null;
  assignedVehicleId: number | null;
  totalPrice: number | null;
  distanceMiles: number | null;
  distanceLeftMiles: number | null;
  pickupDate: string | null;
  deliveryDate: string | null;
  createdAt: string;
  // JOIN fields from drivers and vehicles
  driverFirstName?: string | null;
  driverLastName?: string | null;
  driverPhone?: string | null;
  driverEmail?: string | null;
  vehicleVin?: string | null;
  vehicleMakeModel?: string | null;
};

const getStatusProgress = (status: string): number => {
  const progressMap: Record<string, number> = {
    new: 0,
    in_progress: 20,
    picked_up: 40,
    in_transit: 60,
    delivered: 80,
    completed: 100,
    cancelled: 0,
  };
  return progressMap[status] || 0;
};

const getProgressColor = (status: string): "primary" | "success" | "neutral" | "danger" => {
  if (status === 'completed') return 'success';
  if (status === 'cancelled') return 'danger';
  if (status === 'in_transit' || status === 'delivered') return 'primary';
  return 'neutral';
};

export default function Orders() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: ordersData, isLoading } = useQuery<{ orders: Order[] }>({
    queryKey: ['/api/orders'],
  });

  const orders = ordersData?.orders || [];

  // WebSocket for real-time order status updates
  useWebSocket({
    onEvent: (event) => {
      if (event.type === 'order_status_changed') {
        console.log('[Orders] Order status changed:', event);
        
        // Refetch orders to update the table
        void queryClient.refetchQueries({ queryKey: ['/api/orders'] });
        
        const eventData = event.data || {};
        toast({
          title: 'Order Status Updated',
          description: `Order ${eventData.orderNumber}: ${eventData.oldStatus} → ${eventData.newStatus}`,
        });
      }
    },
    reconnect: true,
  });

  const filteredOrders = orders.filter(order =>
    order.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
    order.pickupCity?.toLowerCase().includes(search.toLowerCase()) ||
    order.deliveryCity?.toLowerCase().includes(search.toLowerCase()) ||
    order.carrierCompany?.toLowerCase().includes(search.toLowerCase()) ||
    order.brokerCompany?.toLowerCase().includes(search.toLowerCase()) ||
    order.driverFirstName?.toLowerCase().includes(search.toLowerCase()) ||
    order.driverLastName?.toLowerCase().includes(search.toLowerCase())
  );

  const handleCallDriver = (order: Order) => {
    if (order.driverPhone) {
      window.location.href = `tel:${order.driverPhone}`;
    }
  };

  const handleEmailDriver = (order: Order) => {
    if (order.driverEmail) {
      window.location.href = `mailto:${order.driverEmail}`;
    }
  };

  const columns: TableColumn<Order>[] = [
    { 
      key: 'orderNumber', 
      label: 'Order #', 
      sortable: true,
      render: (_, row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LocalShippingIcon fontSize="small" color="primary" />
          <Typography level="body-sm" fontWeight="md" data-testid={`text-order-${row.id}`}>
            {row.orderNumber}
          </Typography>
        </Box>
      ),
    },
    {
      key: 'route',
      label: 'Route',
      render: (_, row) => (
        <Box>
          <Typography level="body-sm" fontWeight="md">
            {row.pickupCity}, {row.pickupState}
          </Typography>
          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
            → {row.deliveryCity}, {row.deliveryState}
          </Typography>
        </Box>
      ),
    },
    {
      key: 'status',
      label: 'Status & Progress',
      render: (_, row) => (
        <Box sx={{ minWidth: 200 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <StatusBadge status={row.status as any} />
            <Typography level="body-xs" sx={{ ml: 'auto' }}>
              {getStatusProgress(row.status)}%
            </Typography>
          </Box>
          <LinearProgress
            determinate
            value={getStatusProgress(row.status)}
            color={getProgressColor(row.status)}
            size="sm"
            sx={{ '--LinearProgress-radius': '4px' }}
          />
        </Box>
      ),
    },
    {
      key: 'assignedDriver',
      label: 'Driver',
      render: (_, row) => {
        if (!row.driverFirstName) {
          return <Chip size="sm" variant="soft" color="neutral">Unassigned</Chip>;
        }
        return (
          <Typography level="body-sm" data-testid={`text-driver-${row.id}`}>
            {row.driverFirstName} {row.driverLastName}
          </Typography>
        );
      },
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (_, row) => {
        if (!row.vehicleVin) {
          return <Chip size="sm" variant="soft" color="neutral">Unassigned</Chip>;
        }
        return (
          <Box>
            <Typography level="body-sm" fontWeight="md" data-testid={`text-vehicle-${row.id}`}>
              {row.vehicleVin}
            </Typography>
            {row.vehicleMakeModel && (
              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                {row.vehicleMakeModel}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      key: 'carrier',
      label: 'Carrier',
      render: (_, row) => (
        <Typography level="body-sm">
          {row.carrierCompany || <span style={{ color: 'var(--joy-palette-text-tertiary)' }}>-</span>}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="View Details">
            <IconButton
              size="sm"
              variant="plain"
              color="primary"
              data-testid={`button-view-${row.id}`}
              onClick={() => navigate(`/orders/${row.id}`)}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {row.driverPhone && (
            <Tooltip title="Call Driver">
              <IconButton
                size="sm"
                variant="plain"
                color="success"
                data-testid={`button-call-${row.id}`}
                onClick={() => handleCallDriver(row)}
              >
                <PhoneIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {row.driverEmail && (
            <Tooltip title="Email Driver">
              <IconButton
                size="sm"
                variant="plain"
                color="neutral"
                data-testid={`button-email-${row.id}`}
                onClick={() => handleEmailDriver(row)}
              >
                <EmailIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography level="h2">Orders Management</Typography>
        <Button
          data-testid="button-create-order"
          startDecorator={<AddRoundedIcon />}
          onClick={() => console.log('Create order')}
        >
          Create Order
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <SearchBar
          placeholder="Search by order #, city, carrier..."
          onSearch={setSearch}
        />
      </Stack>

      <DataTable
        columns={columns}
        data={filteredOrders}
        pagination={{
          page,
          pageSize: 10,
          total: filteredOrders.length,
        }}
        onPageChange={setPage}
        onSort={(key, direction) => console.log('Sort:', key, direction)}
        loading={isLoading}
      />
    </Box>
  );
}
