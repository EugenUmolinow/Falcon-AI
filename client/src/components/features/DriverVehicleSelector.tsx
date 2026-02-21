import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Stack,
  Select,
  Option,
  FormControl,
  FormLabel,
  Chip,
  CircularProgress,
} from '@mui/joy';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import { useQuery } from '@tanstack/react-query';
import type { Offer } from '@shared/schema';

interface DriverVehicleSelectorProps {
  offer: Offer;
  selectedDriverId: number | null;
  selectedVehicleId: number | null;
  onDriverChange: (driverId: number | null) => void;
  onVehicleChange: (vehicleId: number | null) => void;
}

interface Vehicle {
  id: number;
  vin: string;
  company: string;
  lat: number;
  lng: number;
  location: string | null;
  status: string;
  vehicleType: string;
  makeModel: string | null;
  year: number | null;
  payloadLbs: number | null;
  distance?: number; // Calculated distance from pickup
}

interface Driver {
  id: number;
  username: string;
  email: string;
  companyName: string | null;
  phoneNumber: string | null;
}

/**
 * Calculate Haversine distance between two points
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function DriverVehicleSelector({
  offer,
  selectedDriverId,
  selectedVehicleId,
  onDriverChange,
  onVehicleChange,
}: DriverVehicleSelectorProps) {
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('available');

  // Fetch available vehicles
  const { data: vehiclesData, isLoading: vehiclesLoading } = useQuery<{ vehicles: Vehicle[] }>({
    queryKey: ['/api/vehicles', { status: statusFilter !== 'all' ? statusFilter : undefined }],
  });

  // Fetch drivers (users with role 'carrier' or 'driver')
  const { data: driversData, isLoading: driversLoading } = useQuery<{ users: Driver[] }>({
    queryKey: ['/api/users', { role: 'carrier' }],
  });

  const vehicles: Vehicle[] = vehiclesData?.vehicles || [];
  const drivers: Driver[] = driversData?.users || [];

  // Calculate distances and filter vehicles
  const processedVehicles = vehicles
    .map((vehicle) => {
      let distance = 0;
      if (offer.pickupLat && offer.pickupLng) {
        distance = calculateDistance(
          offer.pickupLat,
          offer.pickupLng,
          vehicle.lat,
          vehicle.lng
        );
      }
      return { ...vehicle, distance };
    })
    .filter((vehicle) => {
      if (vehicleTypeFilter !== 'all' && vehicle.vehicleType !== vehicleTypeFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.distance - b.distance); // Sort by distance (nearest first)

  return (
    <Box>
      <Typography level="title-sm" sx={{ mb: 1.5 }}>
        Assign Driver & Vehicle
      </Typography>

      <Stack spacing={2}>
        {/* Driver Selection */}
        <FormControl>
          <FormLabel>
            <Stack direction="row" spacing={1} alignItems="center">
              <PersonRoundedIcon sx={{ fontSize: 16 }} />
              <Typography level="body-xs">Driver</Typography>
            </Stack>
          </FormLabel>
          {driversLoading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
              <CircularProgress size="sm" />
              <Typography level="body-xs">Loading drivers...</Typography>
            </Box>
          ) : (
            <Select
              placeholder="Select a driver"
              value={selectedDriverId}
              onChange={(_, value) => onDriverChange(value)}
              data-testid="select-driver"
            >
              {drivers.map((driver) => (
                <Option key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                  {driver.username} {driver.companyName && `(${driver.companyName})`}
                </Option>
              ))}
            </Select>
          )}
        </FormControl>

        {/* Vehicle Type Filter */}
        <FormControl>
          <FormLabel>
            <Typography level="body-xs">Filter by Vehicle Type</Typography>
          </FormLabel>
          <Select
            value={vehicleTypeFilter}
            onChange={(_, value) => setVehicleTypeFilter(value || 'all')}
            data-testid="select-vehicle-type-filter"
          >
            <Option value="all">All Types</Option>
            <Option value="cargo_van">Cargo Van</Option>
            <Option value="box_truck">Box Truck</Option>
            <Option value="small_straight">Small Straight</Option>
            <Option value="large_straight">Large Straight</Option>
            <Option value="tractor_trailer">Tractor Trailer</Option>
            <Option value="flatbed">Flatbed</Option>
            <Option value="refrigerated">Refrigerated</Option>
          </Select>
        </FormControl>

        {/* Status Filter */}
        <FormControl>
          <FormLabel>
            <Typography level="body-xs">Filter by Status</Typography>
          </FormLabel>
          <Select
            value={statusFilter}
            onChange={(_, value) => setStatusFilter(value || 'available')}
            data-testid="select-status-filter"
          >
            <Option value="all">All Statuses</Option>
            <Option value="available">Available</Option>
            <Option value="in_service">In Service</Option>
            <Option value="busy">Busy</Option>
          </Select>
        </FormControl>

        {/* Vehicle Selection */}
        <FormControl>
          <FormLabel>
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalShippingRoundedIcon sx={{ fontSize: 16 }} />
              <Typography level="body-xs">Vehicle</Typography>
            </Stack>
          </FormLabel>
          {vehiclesLoading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
              <CircularProgress size="sm" />
              <Typography level="body-xs">Loading vehicles...</Typography>
            </Box>
          ) : (
            <Select
              placeholder="Select a vehicle"
              value={selectedVehicleId}
              onChange={(_, value) => onVehicleChange(value)}
              data-testid="select-vehicle"
            >
              {processedVehicles.map((vehicle) => (
                <Option 
                  key={vehicle.id} 
                  value={vehicle.id}
                  data-testid={`option-vehicle-${vehicle.id}`}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                    <Typography level="body-sm">
                      {vehicle.makeModel || vehicle.vehicleType} ({vehicle.vin.slice(-6)})
                    </Typography>
                    {vehicle.distance > 0 && (
                      <Chip size="sm" variant="soft" color="primary">
                        {vehicle.distance.toFixed(0)} mi
                      </Chip>
                    )}
                    <Chip
                      size="sm"
                      variant="soft"
                      color={
                        vehicle.status === 'available'
                          ? 'success'
                          : vehicle.status === 'in_service'
                          ? 'primary'
                          : vehicle.status === 'busy'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {vehicle.status}
                    </Chip>
                  </Stack>
                </Option>
              ))}
            </Select>
          )}
          {selectedVehicleId && processedVehicles.find((v) => v.id === selectedVehicleId) && (
            <Box sx={{ mt: 1, p: 1, bgcolor: 'background.level1', borderRadius: 'sm' }}>
              {(() => {
                const vehicle = processedVehicles.find((v) => v.id === selectedVehicleId);
                if (!vehicle) return null;
                
                return (
                  <Stack spacing={0.5}>
                    <Typography level="body-xs" sx={{ fontWeight: 600 }}>
                      {vehicle.makeModel || vehicle.vehicleType}
                    </Typography>
                    {vehicle.location && (
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <LocationOnRoundedIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                        <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                          {vehicle.location}
                        </Typography>
                      </Stack>
                    )}
                    {vehicle.distance > 0 && (
                      <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                        Distance from pickup: {vehicle.distance.toFixed(1)} miles
                      </Typography>
                    )}
                    {vehicle.payloadLbs && (
                      <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                        Payload: {vehicle.payloadLbs.toLocaleString()} lbs
                      </Typography>
                    )}
                  </Stack>
                );
              })()}
            </Box>
          )}
        </FormControl>
      </Stack>
    </Box>
  );
}
