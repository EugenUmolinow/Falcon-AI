import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import {
  Box,
  Typography,
  Stack,
  Table,
  Chip,
  IconButton,
  Tooltip,
  Sheet,
  Input,
  Select,
  Option,
  Button,
  Modal,
  ModalDialog,
  ModalClose,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/joy';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import SearchIcon from '@mui/icons-material/Search';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import { Driver } from '@shared/schema';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MainCard from '@/components/common/MainCard';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' | 'danger' }> = {
  active: { label: 'Active', color: 'success' },
  available: { label: 'Available', color: 'success' },
  on_trip: { label: 'On Trip', color: 'primary' },
  off_duty: { label: 'Off Duty', color: 'neutral' },
  out_of_service: { label: 'Out of Service', color: 'danger' },
};

export default function Drivers() {
  const [, setLocation] = useLocation();
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [teamFilter, setTeamFilter] = useState<'my_team' | 'all'>(() => {
    if (typeof window === 'undefined') return 'all';
    const saved = localStorage.getItem('driversTeamFilter');
    return (saved as 'my_team' | 'all') || 'all';
  });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);
  const { toast } = useToast();
  
  const pageSize = 20;

  // Save team filter to localStorage
  useEffect(() => {
    localStorage.setItem('driversTeamFilter', teamFilter);
  }, [teamFilter]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, teamFilter]);

  // Get current user (dispatcher)
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number | null } }>({
    queryKey: ['/api/auth/me'],
  });
  const currentUserId = currentUserData?.user?.id;

  // Auto-switch to 'all' if user is not authenticated and 'my_team' is selected
  useEffect(() => {
    if (teamFilter === 'my_team' && currentUserData && !currentUserId) {
      setTeamFilter('all');
      toast({
        title: 'Switched to All',
        description: 'Please log in to view your team',
      });
    }
  }, [teamFilter, currentUserData, currentUserId, toast]);

  // Build query params for API
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (statusFilter !== 'all') {
      params.status = statusFilter;
    }
    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }
    // Add team filter
    if (teamFilter === 'my_team' && currentUserId) {
      params.assignedDispatcherId = currentUserId.toString();
    }
    return new URLSearchParams(params).toString();
  }, [statusFilter, searchQuery, teamFilter, currentUserId]);

  // Load drivers from API
  const { data, isLoading, error } = useQuery<{ drivers: Driver[] }>({
    queryKey: ['/api/drivers', queryParams],
    queryFn: async () => {
      const url = queryParams ? `/api/drivers?${queryParams}` : '/api/drivers';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch drivers');
      return response.json();
    },
    enabled: teamFilter === 'all' || !!currentUserId,
  });

  const drivers = data?.drivers || [];

  // Load all users (dispatchers) for the dispatcher column
  const { data: usersData } = useQuery<{ users: Array<{ id: number; username: string; name: string }> }>({
    queryKey: ['/api/users'],
  });
  const allUsers = usersData?.users || [];

  // Client-side pagination
  const paginatedDrivers = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return drivers.slice(start, end);
  }, [drivers, page, pageSize]);

  const totalPages = Math.ceil(drivers.length / pageSize);

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPage(1);
  };

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'all';

  // Delete driver mutation
  const deleteMutation = useMutation({
    mutationFn: async (driverId: number) => {
      await apiRequest('DELETE', `/api/drivers/${driverId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      toast({
        title: 'Driver deleted',
        description: 'Driver has been successfully deleted',
      });
      setDeleteModalOpen(false);
      setDriverToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting driver',
        description: error.message || 'Failed to delete driver',
        variant: 'destructive',
      });
    },
  });

  const handleDeleteClick = (driver: Driver) => {
    setDriverToDelete(driver);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (driverToDelete) {
      deleteMutation.mutate(driverToDelete.id);
    }
  };

  const handleCancelDelete = () => {
    setDeleteModalOpen(false);
    setDriverToDelete(null);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography level="h2" data-testid="page-title">
          Driver Management
        </Typography>
        <Button
          data-testid="button-add-driver"
          startDecorator={<AddRoundedIcon />}
          onClick={() => setLocation('/drivers/new')}
        >
          Add Driver
        </Button>
      </Stack>

      <MainCard border boxShadow>
        {/* Filters */}
        <Stack spacing={2} sx={{ mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Input
              data-testid="input-search"
              placeholder="Search by name, email, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startDecorator={<SearchIcon />}
              sx={{ flex: 1 }}
              endDecorator={
                searchQuery && (
                  <IconButton
                    data-testid="button-clear-search"
                    size="sm"
                    variant="plain"
                    onClick={() => setSearchQuery('')}
                  >
                    <CloseRoundedIcon />
                  </IconButton>
                )
              }
            />
            
            <Select
              data-testid="select-status-filter"
              value={statusFilter}
              onChange={(_, value) => setStatusFilter(value || 'all')}
              startDecorator={<FilterAltIcon />}
              sx={{ minWidth: 180 }}
            >
              <Option value="all">All Statuses</Option>
              <Option value="available">Available</Option>
              <Option value="on_trip">On Trip</Option>
              <Option value="off_duty">Off Duty</Option>
              <Option value="out_of_service">Out of Service</Option>
            </Select>
          </Stack>

          {hasActiveFilters && (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography level="body-sm" data-testid="text-results-count">
                {drivers.length} {drivers.length === 1 ? 'result' : 'results'}
              </Typography>
              <Button
                data-testid="button-clear-filters"
                variant="plain"
                size="sm"
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            </Stack>
          )}

          {/* Team Filter Toggle */}
          <Stack direction="row" spacing={0.5}>
            <Button
              size="sm"
              variant={teamFilter === 'my_team' ? 'solid' : 'outlined'}
              color={teamFilter === 'my_team' ? 'primary' : 'neutral'}
              onClick={() => setTeamFilter('my_team')}
              data-testid="button-my-team-filter"
            >
              My Team
            </Button>
            <Button
              size="sm"
              variant={teamFilter === 'all' ? 'solid' : 'outlined'}
              color={teamFilter === 'all' ? 'primary' : 'neutral'}
              onClick={() => setTeamFilter('all')}
              data-testid="button-all-team-filter"
            >
              All
            </Button>
          </Stack>
        </Stack>

        {/* Table */}
        {isLoading ? (
          <Box data-testid="loading-drivers">
            <LoadingSpinner variant="skeleton" />
          </Box>
        ) : error ? (
          <Box sx={{ textAlign: 'center', py: 4 }} data-testid="error-drivers">
            <Typography level="body-sm" sx={{ color: 'danger.500' }}>
              Failed to load drivers. Please try again.
            </Typography>
          </Box>
        ) : drivers.length === 0 && !hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="empty-drivers">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No drivers found
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
              Add your first driver to get started
            </Typography>
          </Box>
        ) : drivers.length === 0 && hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="no-results">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No drivers match your filters
            </Typography>
            <Button
              variant="plain"
              size="sm"
              onClick={handleClearFilters}
            >
              Clear Filters
            </Button>
          </Box>
        ) : (
          <>
            <Sheet
              variant="outlined"
              sx={{
                borderRadius: 'sm',
                overflow: 'auto',
              }}
            >
              <Table
                data-testid="table-drivers"
                stickyHeader
                hoverRow
                sx={{
                  '& thead th': {
                    backgroundColor: 'background.surface',
                    fontWeight: 600,
                  },
                }}
              >
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>ID</th>
                    <th style={{ width: 200 }}>Name</th>
                    <th style={{ width: 200 }}>Email</th>
                    <th style={{ width: 140 }}>Phone</th>
                    <th style={{ width: 140 }}>License #</th>
                    <th style={{ width: 100 }}>Status</th>
                    <th style={{ width: 140 }}>Dispatcher</th>
                    <th style={{ width: 100 }}>Total Trips</th>
                    <th style={{ width: 80 }}>Rating</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDrivers.map((driver) => (
                    <tr key={driver.id} data-testid={`row-driver-${driver.id}`}>
                      <td data-testid={`text-driver-id-${driver.id}`}>
                        {driver.id}
                      </td>
                      <td data-testid={`text-driver-name-${driver.id}`}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography level="body-sm" fontWeight="lg">
                            {driver.firstName} {driver.lastName}
                          </Typography>
                          {driver.source === 'crm2' && (
                            <Tooltip title="Managed by HR Platform">
                              <Chip
                                size="sm"
                                variant="soft"
                                color="primary"
                                startDecorator={<BusinessRoundedIcon sx={{ fontSize: 14 }} />}
                              >
                                HR
                              </Chip>
                            </Tooltip>
                          )}
                        </Stack>
                      </td>
                      <td data-testid={`text-driver-email-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.email}
                        </Typography>
                      </td>
                      <td data-testid={`text-driver-phone-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.phone}
                        </Typography>
                      </td>
                      <td data-testid={`text-driver-license-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.licenseNumber || '—'}
                        </Typography>
                      </td>
                      <td data-testid={`status-driver-${driver.id}`}>
                        <Chip
                          size="sm"
                          variant="soft"
                          color={(statusConfig[driver.status || 'active'] || statusConfig['active']).color}
                        >
                          {(statusConfig[driver.status || 'active'] || statusConfig['active']).label}
                        </Chip>
                      </td>
                      <td data-testid={`text-driver-dispatcher-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.assignedDispatcherId 
                            ? (allUsers.find(u => u.id === driver.assignedDispatcherId)?.username || driver.assignedDispatcherId.toString())
                            : '—'}
                        </Typography>
                      </td>
                      <td data-testid={`text-driver-trips-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.totalTrips || 0}
                        </Typography>
                      </td>
                      <td data-testid={`text-driver-rating-${driver.id}`}>
                        <Typography level="body-sm">
                          {driver.rating?.toFixed(1) || '5.0'}
                        </Typography>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          {driver.source === 'crm2' ? (
                            <Tooltip title="Managed by HR Platform - edit in CRM2">
                              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                Read-only
                              </Typography>
                            </Tooltip>
                          ) : (
                            <>
                              <Tooltip title="Edit driver">
                                <IconButton
                                  data-testid={`button-edit-driver-${driver.id}`}
                                  size="sm"
                                  variant="plain"
                                  color="neutral"
                                  onClick={() => setLocation(`/drivers/${driver.id}/edit`)}
                                >
                                  <EditRoundedIcon />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete driver">
                                <IconButton
                                  data-testid={`button-delete-driver-${driver.id}`}
                                  size="sm"
                                  variant="plain"
                                  color="danger"
                                  onClick={() => handleDeleteClick(driver)}
                                >
                                  <DeleteRoundedIcon />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Stack>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Sheet>

            {/* Pagination */}
            {totalPages > 1 && (
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mt: 2 }}
              >
                <Typography level="body-sm" data-testid="text-pagination-info">
                  Page {page} of {totalPages} ({drivers.length} total)
                </Typography>
                <Stack direction="row" spacing={1}>
                  <IconButton
                    data-testid="button-prev-page"
                    size="sm"
                    variant="outlined"
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                  >
                    <KeyboardArrowLeftRoundedIcon />
                  </IconButton>
                  <IconButton
                    data-testid="button-next-page"
                    size="sm"
                    variant="outlined"
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                  >
                    <KeyboardArrowRightRoundedIcon />
                  </IconButton>
                </Stack>
              </Stack>
            )}
          </>
        )}
      </MainCard>

      {/* Delete Confirmation Modal */}
      <Modal open={deleteModalOpen} onClose={handleCancelDelete}>
        <ModalDialog variant="outlined" role="alertdialog">
          <ModalClose />
          <DialogTitle>
            <WarningRoundedIcon color="warning" sx={{ mr: 1 }} />
            Confirm Delete
          </DialogTitle>
          <DialogContent>
            Are you sure you want to delete driver <strong>{driverToDelete?.firstName} {driverToDelete?.lastName}</strong>?
            <br /><br />
            This action cannot be undone.
          </DialogContent>
          <DialogActions>
            <Button
              variant="solid"
              color="danger"
              onClick={handleConfirmDelete}
              loading={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete Driver
            </Button>
            <Button
              variant="plain"
              color="neutral"
              onClick={handleCancelDelete}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
