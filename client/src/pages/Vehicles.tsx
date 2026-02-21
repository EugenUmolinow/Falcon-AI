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
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import { Vehicle, Driver } from '@shared/schema';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MainCard from '@/components/common/MainCard';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' | 'danger' }> = {
  available: { label: 'Available', color: 'success' },
  busy: { label: 'Busy', color: 'warning' },
  in_service: { label: 'In Service', color: 'primary' },
  out_of_service: { label: 'Out of Service', color: 'danger' },
};

export default function Vehicles() {
  const [, setLocation] = useLocation();
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const { toast } = useToast();
  
  const pageSize = 20;

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

  // Build query params for API
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (statusFilter !== 'all') {
      params.status = statusFilter;
    }
    return new URLSearchParams(params).toString();
  }, [statusFilter]);

  // Load vehicles from API
  const { data: vehiclesData, isLoading: isLoadingVehicles, error: vehiclesError } = useQuery<{ vehicles: Vehicle[] }>({
    queryKey: ['/api/vehicles', queryParams],
  });

  // Load drivers for assignment info
  const { data: driversData } = useQuery<{ drivers: Driver[] }>({
    queryKey: ['/api/drivers'],
  });

  const allVehicles = vehiclesData?.vehicles || [];
  const drivers = driversData?.drivers || [];

  // Create driver lookup map
  const driverMap = useMemo(() => {
    const map = new Map<number, Driver>();
    drivers.forEach(driver => {
      if (driver.currentVehicleId) {
        map.set(driver.currentVehicleId, driver);
      }
    });
    return map;
  }, [drivers]);

  // Client-side search filtering (minimum 3 characters)
  const filteredVehicles = useMemo(() => {
    const trimmedQuery = searchQuery.trim();
    
    console.log('[Vehicle Search] Query:', trimmedQuery, 'Length:', trimmedQuery.length);
    
    // Require minimum 3 characters for search
    if (trimmedQuery.length < 3) {
      console.log('[Vehicle Search] Query too short, showing all vehicles');
      return allVehicles;
    }
    
    const query = trimmedQuery.toLowerCase();
    const results = allVehicles.filter(vehicle => 
      vehicle.vin?.toLowerCase().includes(query) ||
      vehicle.company?.toLowerCase().includes(query) ||
      vehicle.makeModel?.toLowerCase().includes(query)
    );
    
    console.log('[Vehicle Search] Filtering with:', query, 'Results:', results.length);
    return results;
  }, [allVehicles, searchQuery]);

  // Client-side pagination
  const paginatedVehicles = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredVehicles.slice(start, end);
  }, [filteredVehicles, page, pageSize]);

  const totalPages = Math.ceil(filteredVehicles.length / pageSize);

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPage(1);
  };

  const hasActiveFilters = searchQuery.trim().length >= 3 || statusFilter !== 'all';

  // Delete vehicle mutation
  const deleteMutation = useMutation({
    mutationFn: async (vehicleId: number) => {
      await apiRequest('DELETE', `/api/vehicles/${vehicleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
      toast({
        title: 'Vehicle deleted',
        description: 'Vehicle has been successfully deleted',
      });
      setDeleteModalOpen(false);
      setVehicleToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting vehicle',
        description: error.message || 'Failed to delete vehicle',
        variant: 'destructive',
      });
    },
  });

  const handleDeleteClick = (vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (vehicleToDelete) {
      deleteMutation.mutate(vehicleToDelete.id);
    }
  };

  const handleCancelDelete = () => {
    setDeleteModalOpen(false);
    setVehicleToDelete(null);
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <LocalShippingIcon sx={{ fontSize: 32, color: 'primary.500' }} />
          <Typography level="h2" data-testid="page-title">
            Vehicle Management
          </Typography>
        </Stack>
        <Button
          data-testid="button-add-vehicle"
          startDecorator={<AddRoundedIcon />}
          onClick={() => setLocation('/vehicles/new')}
        >
          Add Vehicle
        </Button>
      </Stack>

      <MainCard border boxShadow>
        {/* Filters */}
        <Stack spacing={2} sx={{ mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Input
              data-testid="input-search"
              placeholder="Search by VIN, make/model, or company (min 3 chars)..."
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
              <Option value="busy">Busy</Option>
              <Option value="in_service">In Service</Option>
              <Option value="out_of_service">Out of Service</Option>
            </Select>
          </Stack>

          {hasActiveFilters && (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography level="body-sm" data-testid="text-results-count">
                {filteredVehicles.length} {filteredVehicles.length === 1 ? 'result' : 'results'}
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
        </Stack>

        {/* Table */}
        {isLoadingVehicles ? (
          <Box data-testid="loading-vehicles">
            <LoadingSpinner variant="skeleton" />
          </Box>
        ) : vehiclesError ? (
          <Box sx={{ textAlign: 'center', py: 4 }} data-testid="error-vehicles">
            <Typography level="body-sm" sx={{ color: 'danger.500' }}>
              Failed to load vehicles. Please try again.
            </Typography>
          </Box>
        ) : allVehicles.length === 0 && !hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="empty-vehicles">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No vehicles found
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
              Add your first vehicle to get started
            </Typography>
          </Box>
        ) : filteredVehicles.length === 0 && hasActiveFilters ? (
          <Box sx={{ textAlign: 'center', py: 6 }} data-testid="no-results">
            <Typography level="body-md" sx={{ color: 'text.secondary', mb: 2 }}>
              No vehicles match your filters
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
                data-testid="table-vehicles"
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
                    <th style={{ width: 160 }}>VIN</th>
                    <th style={{ width: 180 }}>Make/Model</th>
                    <th style={{ width: 140 }}>Type</th>
                    <th style={{ width: 120 }}>Payload (lbs)</th>
                    <th style={{ width: 100 }}>Status</th>
                    <th style={{ width: 200 }}>Assigned Driver</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedVehicles.map((vehicle) => {
                    const assignedDriver = driverMap.get(vehicle.id);
                    
                    return (
                      <tr 
                        key={vehicle.id} 
                        data-testid={`row-vehicle-${vehicle.id}`}
                        onClick={() => setLocation(`/vehicles/${vehicle.id}`)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td data-testid={`text-vehicle-id-${vehicle.id}`}>
                          {vehicle.id}
                        </td>
                        <td data-testid={`text-vehicle-vin-${vehicle.id}`}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Typography level="body-sm" fontWeight="lg">
                              {vehicle.vin || '—'}
                            </Typography>
                            {vehicle.source === 'crm2' && (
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
                        <td data-testid={`text-vehicle-model-${vehicle.id}`}>
                          <Typography level="body-sm">
                            {vehicle.makeModel || vehicle.company || '—'}
                          </Typography>
                        </td>
                        <td data-testid={`text-vehicle-type-${vehicle.id}`}>
                          <Typography level="body-sm" sx={{ textTransform: 'capitalize' }}>
                            {vehicle.vehicleType?.replace(/_/g, ' ') || '—'}
                          </Typography>
                        </td>
                        <td data-testid={`text-vehicle-payload-${vehicle.id}`}>
                          <Typography level="body-sm">
                            {vehicle.payloadLbs?.toLocaleString() || '—'}
                          </Typography>
                        </td>
                        <td data-testid={`status-vehicle-${vehicle.id}`}>
                          <Chip
                            size="sm"
                            variant="soft"
                            color={(statusConfig[vehicle.status || 'available'] || statusConfig['available']).color}
                          >
                            {(statusConfig[vehicle.status || 'available'] || statusConfig['available']).label}
                          </Chip>
                        </td>
                        <td data-testid={`text-vehicle-driver-${vehicle.id}`}>
                          {assignedDriver ? (
                            <Typography level="body-sm">
                              {assignedDriver.firstName} {assignedDriver.lastName}
                            </Typography>
                          ) : (
                            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                              Not assigned
                            </Typography>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            {vehicle.source === 'crm2' ? (
                              <Tooltip title="Managed by HR Platform - edit in CRM2">
                                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                  Read-only
                                </Typography>
                              </Tooltip>
                            ) : (
                              <>
                                <Tooltip title="Edit vehicle">
                                  <IconButton
                                    data-testid={`button-edit-vehicle-${vehicle.id}`}
                                    size="sm"
                                    variant="plain"
                                    color="neutral"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setLocation(`/vehicles/${vehicle.id}/edit`);
                                    }}
                                  >
                                    <EditRoundedIcon />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete vehicle">
                                  <IconButton
                                    data-testid={`button-delete-vehicle-${vehicle.id}`}
                                    size="sm"
                                    variant="plain"
                                    color="danger"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteClick(vehicle);
                                    }}
                                  >
                                    <DeleteRoundedIcon />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                          </Stack>
                        </td>
                      </tr>
                    );
                  })}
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
                  Page {page} of {totalPages} ({filteredVehicles.length} total)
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
            Are you sure you want to delete vehicle <strong>{vehicleToDelete?.makeModel || vehicleToDelete?.company}</strong> (VIN: {vehicleToDelete?.vin})?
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
              Delete Vehicle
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
