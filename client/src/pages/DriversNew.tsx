import { useState, useEffect } from 'react';
import { Box, Typography, Stack, Button, Input, Select, Option, Card, Divider, FormControl, FormLabel, FormHelperText } from '@mui/joy';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useRoute } from 'wouter';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { Carrier, Vehicle, Driver } from '@shared/schema';

export default function DriversNew() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute('/drivers/:id/edit');
  const driverId = match ? parseInt(params!.id) : null;
  const isEditMode = !!driverId;
  
  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [carrierId, setCarrierId] = useState<number | null>(null);
  const [status, setStatus] = useState<string>('active');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseState, setLicenseState] = useState('');
  const [cdlClass, setCdlClass] = useState('');
  const [currentVehicleId, setCurrentVehicleId] = useState<number | null>(null);
  const [assignedDispatcherId, setAssignedDispatcherId] = useState<number | null>(null);

  // Form errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load driver data if editing
  const { data: driverData, isLoading: driverLoading } = useQuery<{ driver: Driver }>({
    queryKey: ['/api/drivers', driverId],
    enabled: isEditMode,
  });

  // Populate form when driver data loads
  useEffect(() => {
    if (driverData?.driver) {
      const driver = driverData.driver;
      setFirstName(driver.firstName || '');
      setLastName(driver.lastName || '');
      setEmail(driver.email || '');
      setPhone(driver.phone || '');
      setCarrierId(driver.carrierId);
      setStatus(driver.status || 'active');
      setLicenseNumber(driver.licenseNumber || '');
      setLicenseState(driver.licenseState || '');
      setCdlClass(driver.licenseClass || '');
      setCurrentVehicleId(driver.currentVehicleId);
      setAssignedDispatcherId(driver.assignedDispatcherId || null);
    }
  }, [driverData]);

  // Load carriers from API
  const { data: carriersData, isLoading: carriersLoading } = useQuery<{ carriers: Carrier[] }>({
    queryKey: ['/api/carriers'],
  });

  const carriers = carriersData?.carriers || [];

  // Load vehicles from API
  const { data: vehiclesData, isLoading: vehiclesLoading } = useQuery<{ vehicles: Vehicle[] }>({
    queryKey: ['/api/vehicles'],
  });

  const vehicles = vehiclesData?.vehicles || [];

  // Load users (dispatchers) from API
  const { data: usersData, isLoading: usersLoading } = useQuery<{ users: Array<{ id: number; username: string; name: string }> }>({
    queryKey: ['/api/users'],
  });

  const users = usersData?.users || [];

  // Create driver mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/drivers', data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create driver');
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Driver Created',
        description: 'Driver has been added successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      setLocation('/drivers');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create driver',
        variant: 'destructive',
      });
    },
  });

  // Update driver mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('PUT', `/api/drivers/${driverId}`, data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update driver');
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Driver Updated',
        description: 'Driver has been updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/drivers'] });
      setLocation('/drivers');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update driver',
        variant: 'destructive',
      });
    },
  });

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email address';
    }

    if (!phone.trim()) {
      newErrors.phone = 'Phone is required';
    }

    // Password is required only when creating a new driver
    if (!isEditMode) {
      if (!password.trim()) {
        newErrors.password = 'Password is required';
      } else if (password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      }
    } else if (password.trim() && password.length < 6) {
      // When editing, password is optional, but if provided must be valid
      newErrors.password = 'Password must be at least 6 characters';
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

    const driverData: any = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      carrierId: carrierId!,
      status,
    };

    // Add password only if provided (required for create, optional for update)
    if (password.trim()) {
      driverData.password = password;
    }

    // Add optional fields if provided
    if (licenseNumber.trim()) {
      driverData.licenseNumber = licenseNumber.trim();
    }
    if (licenseState.trim()) {
      driverData.licenseState = licenseState.trim();
    }
    if (cdlClass.trim()) {
      driverData.cdlClass = cdlClass.trim();
    }
    if (currentVehicleId) {
      driverData.currentVehicleId = currentVehicleId;
    }
    // Always send assignedDispatcherId (even if null) to allow unassignment
    driverData.assignedDispatcherId = assignedDispatcherId;

    // Use appropriate mutation based on mode
    if (isEditMode) {
      updateMutation.mutate(driverData);
    } else {
      createMutation.mutate(driverData);
    }
  };

  if (carriersLoading || vehiclesLoading || usersLoading || (isEditMode && driverLoading)) {
    return <LoadingSpinner />;
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" spacing={2} alignItems="center">
          <Button
            data-testid="button-back"
            variant="plain"
            startDecorator={<ArrowBackRoundedIcon />}
            onClick={() => setLocation('/drivers')}
          >
            Back to Drivers
          </Button>
        </Stack>

        <Stack direction="row" spacing={2} alignItems="center">
          <PersonAddRoundedIcon sx={{ fontSize: 32, color: 'primary.500' }} />
          <Box>
            <Typography level="h2" data-testid="text-page-title">
              {isEditMode ? 'Edit Driver' : 'Add New Driver'}
            </Typography>
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              {isEditMode ? 'Update driver information' : 'Register a new driver in the system'}
            </Typography>
          </Box>
        </Stack>

        <Card variant="outlined">
          <Stack spacing={3}>
            <Typography level="title-md">Personal Information</Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl error={!!errors.firstName} sx={{ flex: 1 }}>
                <FormLabel>First Name</FormLabel>
                <Input
                  data-testid="input-first-name"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={createMutation.isPending}
                  required
                />
                {errors.firstName && <FormHelperText>{errors.firstName}</FormHelperText>}
              </FormControl>

              <FormControl error={!!errors.lastName} sx={{ flex: 1 }}>
                <FormLabel>Last Name</FormLabel>
                <Input
                  data-testid="input-last-name"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={createMutation.isPending}
                  required
                />
                {errors.lastName && <FormHelperText>{errors.lastName}</FormHelperText>}
              </FormControl>
            </Stack>

            <FormControl error={!!errors.email}>
              <FormLabel>Email</FormLabel>
              <Input
                data-testid="input-email"
                type="email"
                placeholder="john.doe@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={createMutation.isPending}
                required
              />
              {errors.email && <FormHelperText>{errors.email}</FormHelperText>}
            </FormControl>

            <FormControl error={!!errors.phone}>
              <FormLabel>Phone</FormLabel>
              <Input
                data-testid="input-phone"
                placeholder="+1 (555) 123-4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={createMutation.isPending}
                required
              />
              {errors.phone && <FormHelperText>{errors.phone}</FormHelperText>}
            </FormControl>

            <FormControl error={!!errors.password}>
              <FormLabel>{isEditMode ? 'Password (Optional)' : 'Password'}</FormLabel>
              <Input
                data-testid="input-password"
                type="password"
                placeholder={isEditMode ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={createMutation.isPending || updateMutation.isPending}
                required={!isEditMode}
              />
              {errors.password && <FormHelperText>{errors.password}</FormHelperText>}
              {isEditMode && !errors.password && (
                <FormHelperText>Leave blank to keep current password</FormHelperText>
              )}
            </FormControl>

            <Divider />

            <Typography level="title-md">Assignment</Typography>

            <FormControl error={!!errors.carrierId}>
              <FormLabel>Carrier</FormLabel>
              <Select
                data-testid="select-carrier"
                placeholder="Select carrier..."
                value={carrierId}
                onChange={(_, value) => setCarrierId(value)}
                disabled={createMutation.isPending}
                required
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
              <FormLabel>Status</FormLabel>
              <Select
                data-testid="select-status"
                value={status}
                onChange={(_, value) => value && setStatus(value)}
                disabled={createMutation.isPending}
              >
                <Option value="available">Available</Option>
                <Option value="on_trip">On Trip</Option>
                <Option value="off_duty">Off Duty</Option>
                <Option value="out_of_service">Out of Service</Option>
              </Select>
            </FormControl>

            <FormControl>
              <FormLabel>Assigned Dispatcher (Optional)</FormLabel>
              <Select
                data-testid="select-dispatcher"
                placeholder="No dispatcher assigned"
                value={assignedDispatcherId ?? undefined}
                onChange={(_, value) => setAssignedDispatcherId(value ?? null)}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {users.map((user) => (
                  <Option key={user.id} value={user.id}>
                    {user.name || user.username}
                  </Option>
                ))}
              </Select>
            </FormControl>

            <FormControl>
              <FormLabel>Assign Vehicle (Optional)</FormLabel>
              <Select
                data-testid="select-vehicle"
                placeholder="Select vehicle..."
                value={currentVehicleId}
                onChange={(_, value) => setCurrentVehicleId(value)}
                disabled={createMutation.isPending}
              >
                <Option value={null}>No vehicle</Option>
                {vehicles.map((vehicle) => (
                  <Option key={vehicle.id} value={vehicle.id}>
                    {vehicle.vin} - {vehicle.makeModel || 'Unknown'}
                  </Option>
                ))}
              </Select>
            </FormControl>

            <Divider />

            <Typography level="title-md">License Information (Optional)</Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl sx={{ flex: 1 }}>
                <FormLabel>License Number</FormLabel>
                <Input
                  data-testid="input-license-number"
                  placeholder="DL123456"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  disabled={createMutation.isPending}
                />
              </FormControl>

              <FormControl sx={{ flex: 1 }}>
                <FormLabel>License State</FormLabel>
                <Input
                  data-testid="input-license-state"
                  placeholder="CA"
                  value={licenseState}
                  onChange={(e) => setLicenseState(e.target.value)}
                  disabled={createMutation.isPending}
                  slotProps={{ input: { maxLength: 2 } }}
                />
              </FormControl>
            </Stack>

            <FormControl>
              <FormLabel>CDL Class</FormLabel>
              <Select
                data-testid="select-cdl-class"
                placeholder="Select CDL class..."
                value={cdlClass}
                onChange={(_, value) => value && setCdlClass(value)}
                disabled={createMutation.isPending}
              >
                <Option value="">No CDL</Option>
                <Option value="A">Class A</Option>
                <Option value="B">Class B</Option>
                <Option value="C">Class C</Option>
              </Select>
            </FormControl>
          </Stack>
        </Card>

        {/* Actions */}
        <Stack direction="row" spacing={2} justifyContent="flex-end">
          <Button
            data-testid="button-cancel"
            variant="outlined"
            onClick={() => setLocation('/drivers')}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            data-testid="button-save"
            startDecorator={<SaveRoundedIcon />}
            onClick={handleSubmit}
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {isEditMode ? 'Update Driver' : 'Create Driver'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
