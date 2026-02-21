import { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Stack,
  Button,
  Chip,
  Sheet,
  Table,
  IconButton,
  Select,
  Option,
  Textarea,
  Modal,
  ModalDialog,
  ModalClose,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Tooltip,
  Input,
} from '@mui/joy';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import DirectionsCarRoundedIcon from '@mui/icons-material/DirectionsCarRounded';
import PersonRemoveRoundedIcon from '@mui/icons-material/PersonRemoveRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import MainCard from '@/components/common/MainCard';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

const statusConfig: Record<string, { label: string; color: 'primary' | 'warning' | 'success' | 'neutral' | 'danger' }> = {
  locked: { label: 'Locked', color: 'neutral' },
  not_available: { label: 'Not Available', color: 'danger' },
  available: { label: 'Available', color: 'success' },
  in_bid: { label: 'In Bid', color: 'warning' },
  on_load: { label: 'On Load', color: 'primary' },
};

const formatNotesTimestamp = (timestamp: string | null): string => {
  if (!timestamp) return 'Never updated';
  
  const nyTimezone = 'America/New_York';
  const zonedDate = toZonedTime(new Date(timestamp), nyTimezone);
  return format(zonedDate, 'MMM dd, yyyy HH:mm:ss zzz', { timeZone: nyTimezone });
};

export default function UnitDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isEditingResponsibleDispatcher, setIsEditingResponsibleDispatcher] = useState(false);
  const [isEditingUnitNumber, setIsEditingUnitNumber] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newUnitNumber, setNewUnitNumber] = useState('');
  const [selectedResponsibleDispatcherId, setSelectedResponsibleDispatcherId] = useState<number | null>(null);
  const [assignDriverModalOpen, setAssignDriverModalOpen] = useState(false);
  const [assignVehicleModalOpen, setAssignVehicleModalOpen] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);

  // Load unit details
  const { data: unitData, isLoading: unitLoading } = useQuery({
    queryKey: ['/api/units', id],
    queryFn: async () => {
      const response = await fetch(`/api/units/${id}`);
      if (!response.ok) throw new Error('Failed to fetch unit');
      return response.json();
    },
    enabled: !!id,
  });

  // Load unit history
  const { data: historyData } = useQuery({
    queryKey: ['/api/units', id, 'history'],
    queryFn: async () => {
      const response = await fetch(`/api/units/${id}/history`);
      if (!response.ok) throw new Error('Failed to fetch history');
      return response.json();
    },
    enabled: !!id,
  });

  // Load all drivers for assignment
  const { data: driversData } = useQuery({
    queryKey: ['/api/drivers'],
    enabled: assignDriverModalOpen,
  });

  // Load all vehicles for assignment
  const { data: vehiclesData } = useQuery({
    queryKey: ['/api/vehicles'],
    enabled: assignVehicleModalOpen,
  });

  // Load all dispatchers for responsible dispatcher assignment
  const { data: dispatchersData } = useQuery({
    queryKey: ['/api/users'],
    enabled: isEditingResponsibleDispatcher,
  });

  const unit = unitData?.unit;
  const history = historyData?.history || [];
  const drivers = driversData?.drivers || [];
  const vehicles = vehiclesData?.vehicles || [];
  const dispatchers = dispatchersData?.users?.filter((u: any) => 
    u.licenseType === 'dispatcher' || u.licenseType === 'full' || u.role === 'admin'
  ) || [];
  
  // Find last GPS update from history
  const lastGPSUpdate = history.find((h: any) => h.action === 'gps_updated');

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      await apiRequest('PATCH', `/api/units/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      toast({
        title: 'Status updated',
        description: 'Unit status has been updated successfully',
      });
      setIsEditingStatus(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating status',
        description: error.message || 'Failed to update status',
        variant: 'destructive',
      });
    },
  });

  // Update notes mutation
  const updateNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      await apiRequest('PATCH', `/api/units/${id}/notes`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      toast({
        title: 'Notes updated',
        description: 'Unit notes have been updated successfully',
      });
      setIsEditingNotes(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating notes',
        description: error.message || 'Failed to update notes',
        variant: 'destructive',
      });
    },
  });

  // Update responsible dispatcher mutation
  const updateResponsibleDispatcherMutation = useMutation({
    mutationFn: async (dispatcherId: number | null) => {
      await apiRequest('PATCH', `/api/units/${id}/responsible-dispatcher`, { dispatcherId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      toast({
        title: 'Responsible dispatcher updated',
        description: 'Unit responsible dispatcher has been updated successfully',
      });
      setIsEditingResponsibleDispatcher(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating responsible dispatcher',
        description: error.message || 'Failed to update responsible dispatcher',
        variant: 'destructive',
      });
    },
  });

  // Update unit number mutation
  const updateUnitNumberMutation = useMutation({
    mutationFn: async (unitNumber: string) => {
      await apiRequest('PATCH', `/api/units/${id}/unit-number`, { unitNumber });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/units'] });
      toast({
        title: 'Unit number updated',
        description: 'Unit number has been updated successfully',
      });
      setIsEditingUnitNumber(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating unit number',
        description: error.message || 'Failed to update unit number',
        variant: 'destructive',
      });
    },
  });

  // Assign driver mutation
  const assignDriverMutation = useMutation({
    mutationFn: async (driverId: number) => {
      await apiRequest('POST', `/api/units/${id}/assign-driver`, { driverId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      toast({
        title: 'Driver assigned',
        description: 'Driver has been assigned to this unit',
      });
      setAssignDriverModalOpen(false);
      setSelectedDriverId(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error assigning driver',
        description: error.message || 'Failed to assign driver',
        variant: 'destructive',
      });
    },
  });

  // Assign vehicle mutation
  const assignVehicleMutation = useMutation({
    mutationFn: async (vehicleId: number) => {
      await apiRequest('POST', `/api/units/${id}/assign-vehicle`, { vehicleId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
      toast({
        title: 'Vehicle assigned',
        description: 'Vehicle has been assigned to this unit',
      });
      setAssignVehicleModalOpen(false);
      setSelectedVehicleId(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error assigning vehicle',
        description: error.message || 'Failed to assign vehicle',
        variant: 'destructive',
      });
    },
  });

  // Unassign driver mutation
  const unassignDriverMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/units/${id}/unassign-driver`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      toast({
        title: 'Driver unassigned',
        description: 'Driver has been removed from this unit',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error unassigning driver',
        description: error.message || 'Failed to unassign driver',
        variant: 'destructive',
      });
    },
  });

  // Unassign vehicle mutation
  const unassignVehicleMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/units/${id}/unassign-vehicle`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/units', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/units', id, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
      toast({
        title: 'Vehicle unassigned',
        description: 'Vehicle has been removed from this unit',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error unassigning vehicle',
        description: error.message || 'Failed to unassign vehicle',
        variant: 'destructive',
      });
    },
  });

  if (unitLoading) {
    return <LoadingSpinner />;
  }

  if (!unit) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="danger">Unit not found</Typography>
      </Box>
    );
  }

  const statusInfo = statusConfig[unit.status] || { label: unit.status, color: 'neutral' as const };

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <IconButton
            variant="outlined"
            onClick={() => setLocation('/units')}
            data-testid="button-back"
          >
            <ArrowBackRoundedIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            {isEditingUnitNumber ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography level="h3">Unit #</Typography>
                <Input
                  value={newUnitNumber}
                  onChange={(e) => setNewUnitNumber(e.target.value)}
                  placeholder="Unit number (1-20 chars)"
                  sx={{ maxWidth: 200 }}
                  data-testid="input-unit-number"
                />
                <IconButton
                  variant="solid"
                  color="primary"
                  onClick={() => updateUnitNumberMutation.mutate(newUnitNumber)}
                  disabled={updateUnitNumberMutation.isPending || !newUnitNumber || newUnitNumber.length > 20}
                  data-testid="button-save-unit-number"
                >
                  <SaveRoundedIcon />
                </IconButton>
                <IconButton
                  variant="outlined"
                  onClick={() => setIsEditingUnitNumber(false)}
                  data-testid="button-cancel-unit-number"
                >
                  <CloseRoundedIcon />
                </IconButton>
              </Stack>
            ) : (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography level="h2" data-testid="unit-number">
                  Unit #{unit.unitNumber}
                </Typography>
                <IconButton
                  size="sm"
                  variant="plain"
                  onClick={() => {
                    setNewUnitNumber(unit.unitNumber);
                    setIsEditingUnitNumber(true);
                  }}
                  data-testid="button-edit-unit-number"
                >
                  <EditRoundedIcon />
                </IconButton>
              </Stack>
            )}
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              Created {formatDistanceToNow(new Date(unit.createdAt), { addSuffix: true })}
            </Typography>
          </Box>
        </Stack>

        {/* Status & Notes */}
        <MainCard>
          <Stack spacing={3}>
            {/* Status */}
            <Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1 }}>
                <Typography level="title-md">Status</Typography>
                {!isEditingStatus && (
                  <IconButton
                    size="sm"
                    variant="plain"
                    onClick={() => {
                      setNewStatus(unit.status);
                      setIsEditingStatus(true);
                    }}
                    data-testid="button-edit-status"
                  >
                    <EditRoundedIcon />
                  </IconButton>
                )}
              </Stack>
              {isEditingStatus ? (
                <Stack direction="row" spacing={1}>
                  <Select
                    value={newStatus}
                    onChange={(_, value) => setNewStatus(value || '')}
                    sx={{ flexGrow: 1 }}
                    data-testid="select-status"
                  >
                    <Option value="locked">Locked</Option>
                    <Option value="not_available">Not Available</Option>
                    <Option value="available">Available</Option>
                    <Option value="in_bid">In Bid</Option>
                    <Option value="on_load">On Load</Option>
                  </Select>
                  <IconButton
                    variant="solid"
                    color="primary"
                    onClick={() => updateStatusMutation.mutate(newStatus)}
                    disabled={updateStatusMutation.isPending}
                    data-testid="button-save-status"
                  >
                    <SaveRoundedIcon />
                  </IconButton>
                  <IconButton
                    variant="outlined"
                    onClick={() => setIsEditingStatus(false)}
                    data-testid="button-cancel-status"
                  >
                    <CloseRoundedIcon />
                  </IconButton>
                </Stack>
              ) : (
                <Chip size="lg" color={statusInfo.color} data-testid="unit-status">
                  {statusInfo.label}
                </Chip>
              )}
            </Box>

            <Divider />

            {/* Notes */}
            <Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1 }}>
                <Tooltip title={`Last edited: ${formatNotesTimestamp(unit.notesUpdatedAt)}`} arrow>
                  <Typography level="title-md" sx={{ cursor: 'help' }}>Notes</Typography>
                </Tooltip>
                {!isEditingNotes && (
                  <IconButton
                    size="sm"
                    variant="plain"
                    onClick={() => {
                      setNewNotes(unit.notes || '');
                      setIsEditingNotes(true);
                    }}
                    data-testid="button-edit-notes"
                  >
                    <EditRoundedIcon />
                  </IconButton>
                )}
              </Stack>
              {isEditingNotes ? (
                <Stack spacing={1}>
                  <Textarea
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    minRows={3}
                    maxRows={6}
                    placeholder="Add notes about this unit..."
                    data-testid="textarea-notes"
                  />
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                    <Button
                      variant="solid"
                      color="primary"
                      onClick={() => updateNotesMutation.mutate(newNotes)}
                      disabled={updateNotesMutation.isPending}
                      startDecorator={<SaveRoundedIcon />}
                      data-testid="button-save-notes"
                    >
                      Save
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setIsEditingNotes(false)}
                      data-testid="button-cancel-notes"
                    >
                      Cancel
                    </Button>
                  </Stack>
                </Stack>
              ) : (
                <Tooltip title={unit.notes ? `Last edited: ${formatNotesTimestamp(unit.notesUpdatedAt)}` : ''} arrow>
                  <Typography level="body-md" data-testid="unit-notes" sx={{ cursor: unit.notes ? 'help' : 'default' }}>
                    {unit.notes || (
                      <span style={{ fontStyle: 'italic', color: 'var(--joy-palette-text-tertiary)' }}>
                        No notes
                      </span>
                    )}
                  </Typography>
                </Tooltip>
              )}
            </Box>

            <Divider />

            {/* Responsible Dispatcher */}
            <Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1 }}>
                <Typography level="title-md">Responsible Dispatcher</Typography>
                {!isEditingResponsibleDispatcher && (
                  <IconButton
                    size="sm"
                    variant="plain"
                    onClick={() => {
                      setSelectedResponsibleDispatcherId(unit.responsibleDispatcherId);
                      setIsEditingResponsibleDispatcher(true);
                    }}
                    data-testid="button-edit-responsible-dispatcher"
                  >
                    <EditRoundedIcon />
                  </IconButton>
                )}
              </Stack>
              {isEditingResponsibleDispatcher ? (
                <Stack direction="row" spacing={1}>
                  <Select
                    value={selectedResponsibleDispatcherId || ''}
                    onChange={(_, value) => setSelectedResponsibleDispatcherId(value as number | null)}
                    sx={{ flexGrow: 1 }}
                    placeholder="Select dispatcher..."
                    data-testid="select-responsible-dispatcher"
                  >
                    <Option value="">None</Option>
                    {dispatchers.map((dispatcher: any) => (
                      <Option key={dispatcher.id} value={dispatcher.id}>
                        {dispatcher.username} ({dispatcher.email})
                      </Option>
                    ))}
                  </Select>
                  <IconButton
                    variant="solid"
                    color="primary"
                    onClick={() => updateResponsibleDispatcherMutation.mutate(selectedResponsibleDispatcherId)}
                    disabled={updateResponsibleDispatcherMutation.isPending}
                    data-testid="button-save-responsible-dispatcher"
                  >
                    <SaveRoundedIcon />
                  </IconButton>
                  <IconButton
                    variant="outlined"
                    onClick={() => setIsEditingResponsibleDispatcher(false)}
                    data-testid="button-cancel-responsible-dispatcher"
                  >
                    <CloseRoundedIcon />
                  </IconButton>
                </Stack>
              ) : (
                <Typography level="body-md" data-testid="responsible-dispatcher-name">
                  {unit.responsibleDispatcher ? (
                    `${unit.responsibleDispatcher.username} (${unit.responsibleDispatcher.email})`
                  ) : (
                    <span style={{ fontStyle: 'italic', color: 'var(--joy-palette-text-tertiary)' }}>
                      No dispatcher assigned
                    </span>
                  )}
                </Typography>
              )}
            </Box>
          </Stack>
        </MainCard>

        {/* Assignments */}
        <MainCard>
          <Typography level="title-lg" sx={{ mb: 2 }}>
            Assignments
          </Typography>
          <Stack spacing={3}>
            {/* Last GPS Update */}
            {lastGPSUpdate && (
              <>
                <Box>
                  <Typography level="title-md" sx={{ mb: 1 }}>Last GPS Update</Typography>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 'sm',
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'background.level1',
                    }}
                  >
                    <Typography level="body-sm" sx={{ mb: 0.5 }}>
                      <strong>Updated by:</strong> {lastGPSUpdate.user?.username || lastGPSUpdate.user?.email || 'Unknown'}
                    </Typography>
                    <Typography level="body-sm" sx={{ mb: 0.5 }}>
                      <strong>When:</strong> {format(new Date(lastGPSUpdate.createdAt), 'MMM dd, yyyy HH:mm:ss')}
                    </Typography>
                    <Typography level="body-sm">
                      <strong>Position:</strong> {lastGPSUpdate.newValue ? JSON.parse(lastGPSUpdate.newValue).lat.toFixed(6) : 'N/A'}, {lastGPSUpdate.newValue ? JSON.parse(lastGPSUpdate.newValue).lng.toFixed(6) : 'N/A'}
                    </Typography>
                  </Box>
                </Box>
                <Divider />
              </>
            )}

            {/* Driver Assignment */}
            <Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography level="title-md">Driver</Typography>
                {unit.driver ? (
                  <IconButton
                    size="sm"
                    variant="outlined"
                    color="danger"
                    onClick={() => unassignDriverMutation.mutate()}
                    disabled={unassignDriverMutation.isPending}
                    data-testid="button-unassign-driver"
                  >
                    <PersonRemoveRoundedIcon />
                  </IconButton>
                ) : (
                  <Button
                    size="sm"
                    variant="outlined"
                    startDecorator={<PersonAddRoundedIcon />}
                    onClick={() => setAssignDriverModalOpen(true)}
                    data-testid="button-assign-driver"
                  >
                    Assign Driver
                  </Button>
                )}
              </Stack>
              {unit.driver ? (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 'sm',
                    border: '1px solid',
                    borderColor: 'divider',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'background.level1' },
                  }}
                  onClick={() => setLocation(`/drivers/${unit.driver.id}`)}
                  data-testid="driver-info"
                >
                  <Typography level="body-md" fontWeight="lg">
                    {unit.driver.firstName} {unit.driver.lastName}
                  </Typography>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    {unit.driver.phone}
                  </Typography>
                  {unit.driver.email && (
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      {unit.driver.email}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Typography level="body-sm" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                  No driver assigned
                </Typography>
              )}
            </Box>

            <Divider />

            {/* Vehicle Assignment */}
            <Box>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography level="title-md">Vehicle</Typography>
                {unit.vehicle ? (
                  <IconButton
                    size="sm"
                    variant="outlined"
                    color="danger"
                    onClick={() => unassignVehicleMutation.mutate()}
                    disabled={unassignVehicleMutation.isPending}
                    data-testid="button-unassign-vehicle"
                  >
                    <PersonRemoveRoundedIcon />
                  </IconButton>
                ) : (
                  <Button
                    size="sm"
                    variant="outlined"
                    startDecorator={<DirectionsCarRoundedIcon />}
                    onClick={() => setAssignVehicleModalOpen(true)}
                    data-testid="button-assign-vehicle"
                  >
                    Assign Vehicle
                  </Button>
                )}
              </Stack>
              {unit.vehicle ? (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 'sm',
                    border: '1px solid',
                    borderColor: 'divider',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'background.level1' },
                  }}
                  onClick={() => setLocation(`/vehicles/${unit.vehicle.id}`)}
                  data-testid="vehicle-info"
                >
                  <Typography level="body-md" fontWeight="lg">
                    {unit.vehicle.year} {unit.vehicle.make} {unit.vehicle.model}
                  </Typography>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    VIN: {unit.vehicle.vin}
                  </Typography>
                  {unit.vehicle.plateNumber && (
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      Plate: {unit.vehicle.plateNumber}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Typography level="body-sm" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                  No vehicle assigned
                </Typography>
              )}
            </Box>
          </Stack>
        </MainCard>

        {/* History */}
        {history.length > 0 && (
          <MainCard>
            <Typography level="title-lg" sx={{ mb: 2 }}>
              Change History
            </Typography>
            <Sheet sx={{ overflow: 'auto' }}>
              <Table size="sm" stickyHeader>
                <thead>
                  <tr>
                    <th style={{ width: 150 }}>Date</th>
                    <th style={{ width: 120 }}>Action</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((entry: any) => (
                    <tr key={entry.id}>
                      <td>
                        <Typography level="body-xs">
                          {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
                        </Typography>
                      </td>
                      <td>
                        <Typography level="body-xs" fontWeight="md">
                          {entry.action}
                        </Typography>
                      </td>
                      <td>
                        <Typography level="body-xs">
                          {entry.description || `${entry.fieldName}: ${entry.oldValue} → ${entry.newValue}`}
                        </Typography>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Sheet>
          </MainCard>
        )}
      </Stack>

      {/* Assign Driver Modal */}
      <Modal open={assignDriverModalOpen} onClose={() => setAssignDriverModalOpen(false)}>
        <ModalDialog>
          <ModalClose />
          <DialogTitle>Assign Driver</DialogTitle>
          <DialogContent>
            <Select
              placeholder="Select a driver"
              value={selectedDriverId}
              onChange={(_, value) => setSelectedDriverId(value)}
              data-testid="select-driver"
            >
              {drivers
                .filter((d: any) => !d.currentUnitId)
                .map((driver: any) => (
                  <Option key={driver.id} value={driver.id}>
                    {driver.firstName} {driver.lastName} - {driver.phone}
                  </Option>
                ))}
            </Select>
          </DialogContent>
          <DialogActions>
            <Button
              variant="solid"
              color="primary"
              onClick={() => selectedDriverId && assignDriverMutation.mutate(selectedDriverId)}
              disabled={!selectedDriverId || assignDriverMutation.isPending}
              data-testid="button-confirm-assign-driver"
            >
              Assign
            </Button>
            <Button variant="outlined" onClick={() => setAssignDriverModalOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>

      {/* Assign Vehicle Modal */}
      <Modal open={assignVehicleModalOpen} onClose={() => setAssignVehicleModalOpen(false)}>
        <ModalDialog>
          <ModalClose />
          <DialogTitle>Assign Vehicle</DialogTitle>
          <DialogContent>
            <Select
              placeholder="Select a vehicle"
              value={selectedVehicleId}
              onChange={(_, value) => setSelectedVehicleId(value)}
              data-testid="select-vehicle"
            >
              {vehicles
                .filter((v: any) => !v.currentUnitId)
                .map((vehicle: any) => (
                  <Option key={vehicle.id} value={vehicle.id}>
                    {vehicle.year} {vehicle.make} {vehicle.model} - {vehicle.vin}
                  </Option>
                ))}
            </Select>
          </DialogContent>
          <DialogActions>
            <Button
              variant="solid"
              color="primary"
              onClick={() => selectedVehicleId && assignVehicleMutation.mutate(selectedVehicleId)}
              disabled={!selectedVehicleId || assignVehicleMutation.isPending}
              data-testid="button-confirm-assign-vehicle"
            >
              Assign
            </Button>
            <Button variant="outlined" onClick={() => setAssignVehicleModalOpen(false)}>
              Cancel
            </Button>
          </DialogActions>
        </ModalDialog>
      </Modal>
    </Box>
  );
}
