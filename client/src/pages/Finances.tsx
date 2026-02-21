import { useState } from 'react';
import { Box, Button, Stack, IconButton, Tooltip, Typography, Chip, Select, Option, Sheet, Table, Checkbox, Input } from '@mui/joy';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SendIcon from '@mui/icons-material/Send';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import SearchIcon from '@mui/icons-material/Search';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

type AccountingRecord = {
  id: number;
  orderId: number;
  organizationId: number;
  status: number;
  sylNumber: string | null;
  rNumber: number | null;
  netSuite: string | null;
  regDate: string;
  week: string;
  loadCount: number | null;
  comment: string | null;
  dispatcherId: number | null;
  dispatcherPercentage: number | null;
  isFactoring: boolean;
  quickPay: boolean;
  directPayment: boolean;
  unitNumber: string | null;
  driverName: string | null;
  ownerOperatorBusinessName: string | null;
  brokerageName: string | null;
  fromAddress: string | null;
  fromState: string | null;
  fromDate: string | null;
  toAddress: string | null;
  toState: string | null;
  toDate: string | null;
  miles: number | null;
  gross: number | null;
  driverCost: number | null;
  driverIsPayed: boolean;
  externalId: number | null;
  syncedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const getStatusLabel = (status: number): string => {
  switch (status) {
    case 0: return 'Pending';
    case 1: return 'Sent';
    case 2: return 'Paid';
    default: return 'Unknown';
  }
};

const getStatusColor = (status: number): 'neutral' | 'primary' | 'success' => {
  switch (status) {
    case 0: return 'neutral';
    case 1: return 'primary';
    case 2: return 'success';
    default: return 'neutral';
  }
};

const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatMoney = (amount: number | null): string => {
  if (amount === null) return '-';
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function Finances() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | 'all'>('all');
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: records = [], isLoading } = useQuery<AccountingRecord[]>({
    queryKey: ['/api/accounting-records'],
  });

  const updateRecordMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<AccountingRecord> }) => {
      return apiRequest('PATCH', `/api/accounting-records/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/accounting-records'] });
      toast({ title: 'Record updated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to update record', variant: 'destructive' });
    },
  });

  const syncRecordMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('POST', `/api/accounting-records/${id}/sync`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/accounting-records'] });
      toast({ title: 'Record synced to Finance Backend' });
    },
    onError: (error: any) => {
      toast({ title: error?.message || 'Failed to sync record', variant: 'destructive' });
    },
  });

  const syncWeekMutation = useMutation({
    mutationFn: async (recordIds: number[]) => {
      return apiRequest('POST', '/api/accounting-records/sync-batch', { recordIds });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/accounting-records'] });
      toast({ title: `Week synced: ${data.synced} records sent, ${data.failed} failed` });
    },
    onError: (error: any) => {
      toast({ title: error?.message || 'Failed to sync week', variant: 'destructive' });
    },
  });

  const weeks = Array.from(new Set(records.map(r => r.week))).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const unsyncedInWeek = weekFilter !== 'all' 
    ? records.filter(r => r.week === weekFilter && !r.externalId)
    : [];

  const handleSyncWeek = () => {
    if (unsyncedInWeek.length === 0) return;
    const ids = unsyncedInWeek.map(r => r.id);
    syncWeekMutation.mutate(ids);
  };

  const filteredRecords = records.filter(record => {
    if (statusFilter !== 'all' && record.status !== statusFilter) return false;
    if (weekFilter !== 'all' && record.week !== weekFilter) return false;
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        record.driverName?.toLowerCase().includes(searchLower) ||
        record.unitNumber?.toLowerCase().includes(searchLower) ||
        record.brokerageName?.toLowerCase().includes(searchLower) ||
        record.fromAddress?.toLowerCase().includes(searchLower) ||
        record.toAddress?.toLowerCase().includes(searchLower) ||
        record.sylNumber?.toLowerCase().includes(searchLower) ||
        String(record.orderId).includes(search)
      );
    }
    return true;
  });

  const handleToggleDriverPaid = (record: AccountingRecord) => {
    updateRecordMutation.mutate({
      id: record.id,
      data: { driverIsPayed: !record.driverIsPayed },
    });
  };

  const handleSetStatus = (record: AccountingRecord, newStatus: number) => {
    updateRecordMutation.mutate({
      id: record.id,
      data: { status: newStatus },
    });
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography level="h2" startDecorator={<AttachMoneyIcon />}>
          Finances
        </Typography>
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 3 }} flexWrap="wrap" useFlexGap>
        <Input
          placeholder="Search by driver, unit, broker..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startDecorator={<SearchIcon />}
          sx={{ minWidth: 250 }}
          data-testid="input-search-finances"
        />
        <Select
          value={String(statusFilter)}
          onChange={(_, val) => setStatusFilter(val === 'all' ? 'all' : Number(val))}
          sx={{ minWidth: 150 }}
          data-testid="select-status-filter"
        >
          <Option value="all">All Status</Option>
          <Option value="0">Pending</Option>
          <Option value="1">Sent</Option>
          <Option value="2">Paid</Option>
        </Select>
        <Select
          value={weekFilter}
          onChange={(_, val) => setWeekFilter(val as string)}
          sx={{ minWidth: 180 }}
          data-testid="select-week-filter"
        >
          <Option value="all">All Weeks</Option>
          {weeks.map(week => (
            <Option key={week} value={week}>
              Week of {formatDate(week)}
            </Option>
          ))}
        </Select>
        {weekFilter !== 'all' && unsyncedInWeek.length > 0 && (
          <Button
            variant="solid"
            color="warning"
            startDecorator={<CloudUploadIcon />}
            onClick={handleSyncWeek}
            loading={syncWeekMutation.isPending}
            data-testid="button-sync-week"
          >
            Sync Week ({unsyncedInWeek.length})
          </Button>
        )}
      </Stack>

      <Sheet variant="outlined" sx={{ borderRadius: 'sm', overflow: 'auto' }}>
        <Table stickyHeader hoverRow>
          <thead>
            <tr>
              <th style={{ width: 80 }}>Order #</th>
              <th>Week</th>
              <th>Unit</th>
              <th>Driver</th>
              <th>Broker</th>
              <th>Route</th>
              <th style={{ width: 100 }}>Miles</th>
              <th style={{ width: 100 }}>Gross</th>
              <th style={{ width: 100 }}>Driver Cost</th>
              <th style={{ width: 80 }}>Profit</th>
              <th style={{ width: 80 }}>Disp %</th>
              <th style={{ width: 80 }}>Driver Paid</th>
              <th style={{ width: 100 }}>Status</th>
              <th style={{ width: 60 }}>Synced</th>
              <th style={{ width: 120 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={15}>
                  <Typography level="body-sm" sx={{ textAlign: 'center', py: 4 }}>
                    Loading...
                  </Typography>
                </td>
              </tr>
            ) : filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={15}>
                  <Typography level="body-sm" sx={{ textAlign: 'center', py: 4 }}>
                    No accounting records found
                  </Typography>
                </td>
              </tr>
            ) : (
              filteredRecords.map(record => (
                <tr key={record.id} data-testid={`row-accounting-${record.id}`}>
                  <td>
                    <Button
                      variant="plain"
                      size="sm"
                      onClick={() => navigate(`/orders/${record.orderId}`)}
                      data-testid={`link-order-${record.orderId}`}
                    >
                      #{record.orderId}
                    </Button>
                  </td>
                  <td>{formatDate(record.week)}</td>
                  <td>{record.unitNumber || '-'}</td>
                  <td>{record.driverName || '-'}</td>
                  <td>{record.brokerageName || '-'}</td>
                  <td>
                    <Typography level="body-xs">
                      {record.fromAddress ? `${record.fromAddress}` : '-'}
                      {' → '}
                      {record.toAddress ? `${record.toAddress}` : '-'}
                    </Typography>
                  </td>
                  <td>{record.miles ? `${record.miles.toFixed(0)} mi` : '-'}</td>
                  <td>{formatMoney(record.gross)}</td>
                  <td>{formatMoney(record.driverCost)}</td>
                  <td>
                    <Typography 
                      level="body-sm" 
                      color={(record.gross && record.driverCost && (record.gross - record.driverCost) > 0) ? 'success' : 'neutral'}
                    >
                      {record.gross && record.driverCost 
                        ? formatMoney(record.gross - record.driverCost) 
                        : '-'}
                    </Typography>
                  </td>
                  <td>
                    <Input
                      type="number"
                      size="sm"
                      placeholder="%"
                      value={record.dispatcherPercentage ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? parseFloat(e.target.value) : null;
                        updateRecordMutation.mutate({
                          id: record.id,
                          data: { dispatcherPercentage: val },
                        });
                      }}
                      slotProps={{ input: { min: 0, max: 100, step: 0.5 } }}
                      sx={{ width: 60 }}
                      data-testid={`input-dispatcher-pct-${record.id}`}
                    />
                  </td>
                  <td>
                    <Checkbox
                      checked={record.driverIsPayed}
                      onChange={() => handleToggleDriverPaid(record)}
                      data-testid={`checkbox-driver-paid-${record.id}`}
                    />
                  </td>
                  <td>
                    <Chip
                      size="sm"
                      color={getStatusColor(record.status)}
                      variant="soft"
                    >
                      {getStatusLabel(record.status)}
                    </Chip>
                  </td>
                  <td>
                    {record.externalId ? (
                      <Tooltip title={`Synced: ID ${record.externalId}`}>
                        <CloudDoneIcon fontSize="small" color="success" />
                      </Tooltip>
                    ) : (
                      <Typography level="body-xs" color="neutral">-</Typography>
                    )}
                  </td>
                  <td>
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="View Order">
                        <IconButton
                          size="sm"
                          variant="plain"
                          onClick={() => navigate(`/orders/${record.orderId}`)}
                          data-testid={`button-view-order-${record.id}`}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {!record.externalId && (
                        <Tooltip title="Sync to Finance Backend">
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="warning"
                            onClick={() => syncRecordMutation.mutate(record.id)}
                            disabled={syncRecordMutation.isPending}
                            data-testid={`button-sync-${record.id}`}
                          >
                            <CloudUploadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {record.status === 0 && (
                        <Tooltip title="Mark as Sent">
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="primary"
                            onClick={() => handleSetStatus(record, 1)}
                            data-testid={`button-mark-sent-${record.id}`}
                          >
                            <SendIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {record.status === 1 && (
                        <Tooltip title="Mark as Paid">
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="success"
                            onClick={() => handleSetStatus(record, 2)}
                            data-testid={`button-mark-paid-${record.id}`}
                          >
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Sheet>

      {filteredRecords.length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography level="body-sm">
            Showing {filteredRecords.length} of {records.length} records
          </Typography>
          <Typography level="body-sm" fontWeight="lg">
            Total Gross: {formatMoney(filteredRecords.reduce((sum, r) => sum + (r.gross || 0), 0))}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
