import { useState, useEffect } from 'react';
import { Box, Typography, Stack, Button, Input, Select, Option, FormControl, FormLabel, FormHelperText, Card, Divider } from '@mui/joy';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import DirectionsCarRoundedIcon from '@mui/icons-material/DirectionsCarRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useRoute } from 'wouter';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { Carrier, Driver, Vehicle } from '@shared/schema';

export default function VehiclesNew() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute('/vehicles/:id/edit');
  const vehicleId = match ? parseInt(params!.id) : null;
  const isEditMode = !!vehicleId;
  
  // Form state
  const [vin, setVin] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState<number | ''>('');
  const [vehicleType, setVehicleType] = useState('cargo_van');
  const [payloadLbs, setPayloadLbs] = useState<number | ''>('');
  const [size, setSize] = useState(''); // Format: "LxWxH" in inches, e.g., "630x110x130"
  const [carrierId, setCarrierId] = useState<number | null>(null);
  const [status, setStatus] = useState('available');
  const [assignedDriverId, setAssignedDriverId] = useState<number | null>(null);

  // Form errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load vehicle data if editing
  const { data: vehicleData, isLoading: vehicleLoading } = useQuery<{ vehicle: Vehicle }>({
    queryKey: ['/api/vehicles', vehicleId],
    enabled: isEditMode,
  });

  // Populate form when vehicle data loads
  useEffect(() => {
    if (vehicleData?.vehicle) {
      const vehicle = vehicleData.vehicle;
      setVin(vehicle.vin || '');
      setCarrierId(vehicle.carrierId);
      setStatus(vehicle.status || 'available');
      setVehicleType(vehicle.vehicleType || 'cargo_van');
      setPayloadLbs(vehicle.payloadLbs || '');
      setSize(vehicle.size || '');
      
      // Set year directly from vehicle data
      if (vehicle.year) {
        setYear(vehicle.year);
      }
      
      // Extract make/model from makeModel field
      if (vehicle.makeModel) {
        const parts = vehicle.makeModel.split(' ');
        setMake(parts[0] || '');
        setModel(parts.slice(1).join(' ') || '');
      }
    }
  }, [vehicleData]);

  // Load vehicle-driver assignment
  const { data: driversData } = useQuery<{ drivers: Driver[] }>({
    queryKey: ['/api/drivers'],
  });

  useEffect(() => {
    if (vehicleId && driversData?.drivers) {
      const assignedDriver = driversData.drivers.find(d => d.currentVehicleId === vehicleId);
      if (assignedDriver) {
        setAssignedDriverId(assignedDriver.id);
      }
    }
  }, [vehicleId, driversData]);

  // Load carriers from API
  const { data: carriersData, isLoading: carriersLoading } = useQuery<{ carriers: Carrier[] }>({
    queryKey: ['/api/carriers'],
  });

  const carriers = carriersData?.carriers || [];
  const drivers = driversData?.drivers || [];

  // Create vehicle mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/vehicles', data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create vehicle');
      }
      return await res.json();
    },
    onSuccess: async (result) => {
      // If driver assigned, update driver
      if (assignedDriverId && result.vehicle?.id) {
        await apiRequest('PUT', `/api/drivers/${assignedDriverId}`, {
          currentVehicleId: result.vehicle.id
        });
      }

      toast({
        title: 'Vehicle Created',
        description: 'Vehicle has been added successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      setLocation('/vehicles');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create vehicle',
        variant: 'destructive',
      });
    },
  });

  // Update vehicle mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('PUT', `/api/vehicles/${vehicleId}`, data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update vehicle');
      }
      return await res.json();
    },
    onSuccess: async () => {
      // Update driver assignment if changed
      if (vehicleData?.vehicle && driversData?.drivers) {
        const previousDriver = driversData.drivers.find(d => d.currentVehicleId === vehicleId);
        
        // Unassign previous driver if needed
        if (previousDriver && previousDriver.id !== assignedDriverId) {
          await apiRequest('PUT', `/api/drivers/${previousDriver.id}`, {
            currentVehicleId: null
          });
        }

        // Assign new driver if selected
        if (assignedDriverId && assignedDriverId !== previousDriver?.id) {
          await apiRequest('PUT', `/api/drivers/${assignedDriverId}`, {
            currentVehicleId: vehicleId
          });
        }
      }

      toast({
        title: 'Vehicle Updated',
        description: 'Vehicle has been updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      setLocation('/vehicles');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update vehicle',
        variant: 'destructive',
      });
    },
  });

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!vin.trim()) {
      newErrors.vin = 'VIN is required';
    } else if (vin.length !== 17) {
      newErrors.vin = 'VIN must be exactly 17 characters';
    }

    if (!make.trim()) {
      newErrors.make = 'Make is required';
    }

    if (!model.trim()) {
      newErrors.model = 'Model is required';
    }

    if (!carrierId) {
      newErrors.carrierId = 'Carrier is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      return;
    }

    // Find selected carrier to get company name
    const selectedCarrier = carriers.find(c => c.id === carrierId);
    
    const vehicleData: any = {
      vin: vin.trim().toUpperCase(),
      carrierId,
      company: selectedCarrier?.companyName || '',
      makeModel: `${make} ${model}`,
      year: year || null,
      vehicleType,
      payloadLbs: payloadLbs || null,
      size: size.trim() || null,
      status,
    };

    // Only set these fields for new vehicles
    if (!isEditMode) {
      vehicleData.lat = 0;
      vehicleData.lng = 0;
      vehicleData.location = null;
    }

    if (isEditMode) {
      updateMutation.mutate(vehicleData);
    } else {
      createMutation.mutate(vehicleData);
    }
  };

  if (vehicleLoading || carriersLoading) {
    return (
      <Box sx={{ py: 4 }}>
        <LoadingSpinner variant="skeleton" />
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <DirectionsCarRoundedIcon sx={{ fontSize: 32, color: 'primary.500' }} />
          <Typography level="h2" data-testid="page-title">
            {isEditMode ? 'Edit Vehicle' : 'Add New Vehicle'}
          </Typography>
        </Stack>
        <Button
          data-testid="button-back"
          variant="plain"
          startDecorator={<ArrowBackRoundedIcon />}
          onClick={() => setLocation('/vehicles')}
        >
          Back to Vehicles
        </Button>
      </Stack>

      <Card sx={{ maxWidth: 800 }}>
        <Stack spacing={3}>
          <Box>
            <Typography level="title-md" sx={{ mb: 2 }}>
              Vehicle Information
            </Typography>
            <Stack spacing={2}>
              <FormControl error={!!errors.vin}>
                <FormLabel>VIN *</FormLabel>
                <Input
                  data-testid="input-vin"
                  placeholder="Enter 17-character VIN"
                  value={vin}
                  onChange={(e) => setVin(e.target.value)}
                  slotProps={{
                    input: {
                      maxLength: 17,
                      style: { textTransform: 'uppercase' }
                    }
                  }}
                />
                {errors.vin && <FormHelperText>{errors.vin}</FormHelperText>}
              </FormControl>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <FormControl error={!!errors.make} sx={{ flex: 1 }}>
                  <FormLabel>Make *</FormLabel>
                  <Input
                    data-testid="input-make"
                    placeholder="e.g. Ford, Freightliner"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                  />
                  {errors.make && <FormHelperText>{errors.make}</FormHelperText>}
                </FormControl>

                <FormControl error={!!errors.model} sx={{ flex: 1 }}>
                  <FormLabel>Model *</FormLabel>
                  <Input
                    data-testid="input-model"
                    placeholder="e.g. F-150, Cascadia"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                  {errors.model && <FormHelperText>{errors.model}</FormHelperText>}
                </FormControl>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <FormControl sx={{ flex: 1 }}>
                  <FormLabel>Year</FormLabel>
                  <Input
                    data-testid="input-year"
                    type="number"
                    placeholder="e.g. 2020"
                    value={year}
                    onChange={(e) => setYear(e.target.value ? parseInt(e.target.value) : '')}
                    slotProps={{
                      input: {
                        min: 1990,
                        max: new Date().getFullYear() + 1
                      }
                    }}
                  />
                </FormControl>

                <FormControl sx={{ flex: 1 }}>
                  <FormLabel>Payload (lbs)</FormLabel>
                  <Input
                    data-testid="input-payload"
                    type="number"
                    placeholder="e.g. 5000"
                    value={payloadLbs}
                    onChange={(e) => setPayloadLbs(e.target.value ? parseInt(e.target.value) : '')}
                    slotProps={{
                      input: {
                        min: 0
                      }
                    }}
                  />
                </FormControl>
              </Stack>

              <FormControl>
                <FormLabel>Vehicle Type</FormLabel>
                <Select
                  data-testid="select-vehicle-type"
                  value={vehicleType}
                  onChange={(_, value) => setVehicleType(value || 'cargo_van')}
                >
                  <Option value="cargo_van">Cargo Van</Option>
                  <Option value="small_straight">Small Straight</Option>
                  <Option value="large_straight">Large Straight</Option>
                  <Option value="tractor_trailer">Tractor Trailer</Option>
                  <Option value="flatbed">Flatbed</Option>
                  <Option value="refrigerated">Refrigerated</Option>
                </Select>
              </FormControl>

              <FormControl error={!!errors.size}>
                <FormLabel>Cargo Space Dimensions (L x W x H in inches)</FormLabel>
                <Input
                  data-testid="input-size"
                  placeholder="e.g. 630x110x130"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                />
                <FormHelperText>
                  {errors.size || 'Format: Length x Width x Height in inches (e.g. 168x53x72 for cargo van)'}
                </FormHelperText>
              </FormControl>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography level="title-md" sx={{ mb: 2 }}>
              Assignment
            </Typography>
            <Stack spacing={2}>
              <FormControl error={!!errors.carrierId}>
                <FormLabel>Carrier *</FormLabel>
                <Select
                  data-testid="select-carrier"
                  placeholder="Select a carrier"
                  value={carrierId}
                  onChange={(_, value) => setCarrierId(value)}
                >
                  {carriers.map((carrier) => (
                    <Option key={carrier.id} value={carrier.id}>
                      {carrier.companyName}
                    </Option>
                  ))}
                </Select>
                {errors.carrierId && <FormHelperText>{errors.carrierId}</FormHelperText>}
              </FormControl>

              <FormControl>
                <FormLabel>Assigned Driver</FormLabel>
                <Select
                  data-testid="select-driver"
                  placeholder="Select a driver (optional)"
                  value={assignedDriverId ?? ''}
                  onChange={(_, value) => setAssignedDriverId(value === '' ? null : value)}
                >
                  <Option value="">No driver assigned</Option>
                  {drivers
                    .filter(d => d.status === 'available' || d.id === assignedDriverId)
                    .map((driver) => (
                      <Option key={driver.id} value={driver.id}>
                        {driver.firstName} {driver.lastName}
                        {driver.currentVehicleId && driver.currentVehicleId !== vehicleId && ' (Already assigned)'}
                      </Option>
                    ))}
                </Select>
                <FormHelperText>
                  Assign a driver to this vehicle
                </FormHelperText>
              </FormControl>

              <FormControl>
                <FormLabel>Status</FormLabel>
                <Select
                  data-testid="select-status"
                  value={status}
                  onChange={(_, value) => setStatus(value || 'available')}
                >
                  <Option value="available">Available</Option>
                  <Option value="busy">Busy</Option>
                  <Option value="in_service">In Service</Option>
                  <Option value="out_of_service">Out of Service</Option>
                </Select>
              </FormControl>
            </Stack>
          </Box>

          <Divider />

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              data-testid="button-cancel"
              variant="outlined"
              color="neutral"
              onClick={() => setLocation('/vehicles')}
            >
              Cancel
            </Button>
            <Button
              data-testid="button-submit"
              startDecorator={<SaveRoundedIcon />}
              onClick={handleSubmit}
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {isEditMode ? 'Update Vehicle' : 'Create Vehicle'}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </Box>
  );
}
