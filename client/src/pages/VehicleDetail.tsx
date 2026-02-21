import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useParams } from 'wouter';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Box,
  Stack,
  Typography,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Chip,
  Input,
} from '@mui/joy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import { APIProvider, Map, AdvancedMarker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import SearchIcon from '@mui/icons-material/Search';
import { queryClient } from '@/lib/queryClient';
import axios from 'axios';

interface Vehicle {
  id: number;
  unitNumber: string;
  make: string | null;
  model: string | null;
  year: number | null;
  vin: string | null;
  licensePlate: string | null;
  size: string | null;
  payloadLbs: number | null;
  lat: number;
  lng: number;
  location: string | null;
  speedMph: number | null;
  headingDegrees: number | null;
  status: string;
  lastUpdate: string;
  carrierId: number;
  organizationId: number | null;
}

interface Driver {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  currentVehicleId: number | null;
  status: string | null;
  isAvailable: boolean;
}

// Map Click Handler Component
function MapClickHandler({ 
  isSettingGPS, 
  onPositionSet 
}: { 
  isSettingGPS: boolean; 
  onPositionSet: (position: { lat: number; lng: number }) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !isSettingGPS) return;

    const listener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        const position = {
          lat: event.latLng.lat(),
          lng: event.latLng.lng(),
        };
        onPositionSet(position);
      }
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, isSettingGPS, onPositionSet]);

  return null;
}

// Location Search Box Component with Google Places Autocomplete
function LocationSearchBox({ 
  onLocationSelect,
  isSettingGPS 
}: { 
  onLocationSelect: (position: { lat: number; lng: number }) => void;
  isSettingGPS: boolean;
}) {
  const map = useMap();
  const places = useMapsLibrary('places');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [autocomplete, setAutocomplete] = React.useState<google.maps.places.Autocomplete | null>(null);

  React.useEffect(() => {
    if (!places || !inputRef.current) return;

    const autocompleteInstance = new places.Autocomplete(inputRef.current, {
      fields: ['geometry', 'formatted_address'],
      componentRestrictions: { country: 'us' },
    });

    autocompleteInstance.addListener('place_changed', () => {
      const place = autocompleteInstance.getPlace();
      if (place.geometry?.location) {
        const position = {
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        };
        
        // Center map on selected location
        if (map) {
          map.panTo(position);
          map.setZoom(14);
        }
        
        // Set the GPS position
        onLocationSelect(position);
        
        // Clear input
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }
    });

    setAutocomplete(autocompleteInstance);

    return () => {
      if (autocompleteInstance) {
        google.maps.event.clearInstanceListeners(autocompleteInstance);
      }
    };
  }, [places, map, onLocationSelect]);

  if (isSettingGPS) return null;

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 16,
        left: 16,
        right: 16,
        zIndex: 1000,
        maxWidth: 400,
      }}
    >
      <Input
        slotProps={{ input: { ref: inputRef } }}
        placeholder="Search address to set location..."
        size="md"
        startDecorator={<SearchIcon />}
        sx={{
          backgroundColor: 'white',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          '--Input-focusedThickness': '2px',
        }}
        data-testid="input-location-search"
      />
    </Box>
  );
}

function VehicleDetailsContent({ vehicle, driver, onRefresh }: { vehicle: Vehicle; driver: Driver | null; onRefresh: () => void }) {
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [isSettingGPS, setIsSettingGPS] = useState(false);
  const [selectedGPSPosition, setSelectedGPSPosition] = useState<{ lat: number; lng: number } | null>(null);

  const updateGPSMutation = useMutation({
    mutationFn: async (position: { lat: number; lng: number }) => {
      const response = await axios.patch(`/api/vehicles/${vehicle.id}/gps`, position);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles', vehicle.id] });
      setSelectedGPSPosition(null);
      onRefresh();
    },
  });

  const handlePositionSet = useCallback((position: { lat: number; lng: number }) => {
    setSelectedGPSPosition(position);
    setIsSettingGPS(false);
    updateGPSMutation.mutate(position);
  }, [updateGPSMutation]);

  return (
    <Stack spacing={3}>
      {/* Vehicle Information Card */}
      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Vehicle Information
          </Typography>
          <Grid container spacing={2}>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Vehicle ID
              </Typography>
              <Typography level="body-md">#{vehicle.id}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Unit Number
              </Typography>
              <Typography level="body-md">{vehicle.unitNumber}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Make/Model
              </Typography>
              <Typography level="body-md">
                {vehicle.make} {vehicle.model} {vehicle.year ? `(${vehicle.year})` : ''}
              </Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                VIN
              </Typography>
              <Typography level="body-md">{vehicle.vin || 'N/A'}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                License Plate
              </Typography>
              <Typography level="body-md">{vehicle.licensePlate || 'N/A'}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Status
              </Typography>
              <Chip
                size="sm"
                color={vehicle.status === 'available' ? 'success' : vehicle.status === 'busy' ? 'warning' : 'neutral'}
              >
                {vehicle.status}
              </Chip>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Cargo Space (L x W x H)
              </Typography>
              <Typography level="body-md">
                {vehicle.size ? `${vehicle.size} in` : 'Not specified'}
              </Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Payload Capacity
              </Typography>
              <Typography level="body-md">
                {vehicle.payloadLbs ? `${vehicle.payloadLbs.toLocaleString()} lbs` : 'Not specified'}
              </Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Current Location
              </Typography>
              <Typography level="body-md">{vehicle.location || 'Unknown'}</Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Speed
              </Typography>
              <Typography level="body-md">
                {vehicle.speedMph !== null ? `${vehicle.speedMph} mph` : 'N/A'}
              </Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                GPS Coordinates
              </Typography>
              <Typography level="body-md">
                {vehicle.lat.toFixed(6)}, {vehicle.lng.toFixed(6)}
              </Typography>
            </Grid>
            <Grid xs={12} md={6}>
              <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                Last Update
              </Typography>
              <Typography level="body-md">
                {new Date(vehicle.lastUpdate).toLocaleString()}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {driver && (
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Assigned Driver
            </Typography>
            <Grid container spacing={2}>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Driver ID
                </Typography>
                <Typography level="body-md">#{driver.id}</Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Full Name
                </Typography>
                <Typography level="body-md">
                  {driver.firstName} {driver.lastName}
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Username
                </Typography>
                <Typography level="body-md">{driver.username}</Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Status
                </Typography>
                <Chip
                  size="sm"
                  color={driver.isAvailable ? 'success' : 'neutral'}
                >
                  {driver.isAvailable ? 'Available' : 'Unavailable'}
                </Chip>
              </Grid>
              {driver.email && (
                <Grid xs={12} md={6}>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    Email
                  </Typography>
                  <Typography level="body-md">{driver.email}</Typography>
                </Grid>
              )}
              {driver.phone && (
                <Grid xs={12} md={6}>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    Phone
                  </Typography>
                  <Typography level="body-md">{driver.phone}</Typography>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Map with GPS Position */}
      <Card id="vehicle-location">
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Vehicle Location
          </Typography>
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <Box
              sx={{
                height: 500,
                width: '100%',
                borderRadius: 'md',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: '100%',
                  cursor: isSettingGPS ? 'crosshair' : 'default',
                  border: isSettingGPS ? '3px solid' : 'none',
                  borderColor: isSettingGPS ? 'warning.500' : 'transparent',
                }}
              >
                <Map
                  mapId={'falcon-tms-vehicle-map'}
                  defaultCenter={{ lat: vehicle.lat, lng: vehicle.lng }}
                  defaultZoom={12}
                  gestureHandling={'greedy'}
                  disableDefaultUI={false}
                >
                  <MapClickHandler isSettingGPS={isSettingGPS} onPositionSet={handlePositionSet} />
                  <LocationSearchBox onLocationSelect={handlePositionSet} isSettingGPS={isSettingGPS} />
                  
                  {/* Vehicle Position Marker */}
                  <AdvancedMarker position={{ lat: vehicle.lat, lng: vehicle.lng }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        bgcolor: '#2196F3',
                        border: '3px solid #FFF',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                      }}
                    >
                      <LocalShippingIcon sx={{ color: '#FFF', fontSize: 24 }} />
                    </Box>
                  </AdvancedMarker>

                  {/* Temporary Marker for Selected GPS Position (Orange) */}
                  {selectedGPSPosition && isSettingGPS && (
                    <AdvancedMarker position={selectedGPSPosition}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          bgcolor: '#ff6f00',
                          border: '3px solid #FFF',
                          boxShadow: '0 3px 10px rgba(255, 111, 0, 0.5)',
                          animation: 'pulse 1.5s infinite',
                        }}
                      >
                        <MyLocationIcon sx={{ color: '#FFF', fontSize: 28 }} />
                      </Box>
                    </AdvancedMarker>
                  )}
                </Map>
              </Box>

              {/* GPS Control Button - Overlay on bottom left of map */}
              {!isSettingGPS && (
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 16,
                    left: 16,
                    zIndex: 1000,
                  }}
                >
                  <Button
                    size="lg"
                    color="primary"
                    startDecorator={<MyLocationIcon />}
                    onClick={() => setIsSettingGPS(true)}
                    data-testid="button-set-vehicle-gps"
                    sx={{
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    }}
                  >
                    Set GPS Position
                  </Button>
                </Box>
              )}
            </Box>
          </APIProvider>
        </CardContent>
      </Card>
    </Stack>
  );
}

export default function VehicleDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  const { data: vehicleData, isLoading, refetch } = useQuery<{ vehicle: Vehicle }>({
    queryKey: ['/api/vehicles', id],
    enabled: !!id,
  });

  const { data: driversData } = useQuery<{ drivers: Driver[] }>({
    queryKey: ['/api/drivers'],
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!vehicleData?.vehicle) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography level="h4">Vehicle not found</Typography>
      </Box>
    );
  }

  const vehicle = vehicleData.vehicle;
  const driver = driversData?.drivers.find(d => d.currentVehicleId === vehicle.id) || null;

  return (
    <Box sx={{ p: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Button
            variant="outlined"
            color="neutral"
            startDecorator={<ArrowBackIcon />}
            onClick={() => setLocation('/vehicles')}
            data-testid="button-back"
          >
            Back to Vehicles
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalShippingIcon sx={{ fontSize: '2rem', color: 'primary.main' }} />
            <Typography level="h2">
              {vehicle.unitNumber} - {vehicle.make} {vehicle.model}
            </Typography>
          </Box>
        </Stack>

        <VehicleDetailsContent vehicle={vehicle} driver={driver} onRefresh={refetch} />
      </Stack>
    </Box>
  );
}
