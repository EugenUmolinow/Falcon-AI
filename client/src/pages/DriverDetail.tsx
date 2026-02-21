import { useState } from 'react';
import { useParams } from 'wouter';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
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
  Tabs,
  TabList,
  Tab,
  TabPanel,
} from '@mui/joy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import MapIcon from '@mui/icons-material/Map';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';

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
  organizationId: number | null;
}

interface Vehicle {
  id: number;
  unitNumber: string;
  make: string | null;
  model: string | null;
  year: number | null;
  vin: string | null;
  licensePlate: string | null;
  lat: number;
  lng: number;
  location: string | null;
  speedMph: number | null;
  headingDegrees: number | null;
  status: string;
  lastUpdate: string;
}

interface Bid {
  id: number;
  status: string;
  brokerStatus: string;
  driverStatus: string;
  brokerPrice: number | null;
  driverPrice: number | null;
  margin: number | null;
  offer?: {
    id: number;
    pickupCity: string | null;
    pickupState: string | null;
    deliveryCity: string | null;
    deliveryState: string | null;
  };
}

function DetailsTab({ driver, vehicle }: { driver: Driver; vehicle: Vehicle | null }) {
  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Driver Information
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
                Username
              </Typography>
              <Typography level="body-md">{driver.username}</Typography>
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

      {vehicle && (
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Assigned Vehicle
            </Typography>
            <Grid container spacing={2}>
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
                  Last Update
                </Typography>
                <Typography level="body-md">
                  {new Date(vehicle.lastUpdate).toLocaleString()}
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
            </Grid>
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}

function MapTab({ vehicle }: { vehicle: Vehicle | null }) {
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  if (!vehicle) {
    return (
      <Card>
        <CardContent>
          <Typography level="body-md">Driver has no assigned vehicle</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box sx={{ height: '600px', width: '100%' }}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
        <Map
          mapId="driver-location-map"
          defaultCenter={{ lat: vehicle.lat, lng: vehicle.lng }}
          defaultZoom={10}
          gestureHandling={'greedy'}
        >
          <AdvancedMarker position={{ lat: vehicle.lat, lng: vehicle.lng }}>
            <Pin
              background={'#1976d2'}
              borderColor={'#0d47a1'}
              glyphColor={'#fff'}
            />
          </AdvancedMarker>
        </Map>
      </APIProvider>
    </Box>
  );
}

function BidsTab({ driverId }: { driverId: number }) {
  const { data: bidsData, isLoading } = useQuery<{ bids: Bid[] }>({
    queryKey: ['/api/bids', { assignedDriverId: driverId }],
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  const bids = bidsData?.bids || [];

  if (bids.length === 0) {
    return (
      <Card>
        <CardContent>
          <Typography level="body-md">No bids assigned to this driver</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Stack spacing={2}>
      {bids.map((bid) => (
        <Card key={bid.id}>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography level="h4">Bid #{bid.id}</Typography>
                {bid.offer && (
                  <Typography level="body-sm" sx={{ color: 'text.secondary', mt: 0.5 }}>
                    {bid.offer.pickupCity}, {bid.offer.pickupState} → {bid.offer.deliveryCity}, {bid.offer.deliveryState}
                  </Typography>
                )}
              </Box>
              <Stack direction="row" spacing={1}>
                <Chip
                  size="sm"
                  color={bid.status === 'accepted' ? 'success' : bid.status === 'rejected' ? 'danger' : 'neutral'}
                >
                  {bid.status}
                </Chip>
                <Chip
                  size="sm"
                  color={bid.driverStatus === 'accepted' ? 'success' : bid.driverStatus === 'rejected' ? 'danger' : 'neutral'}
                >
                  Driver: {bid.driverStatus}
                </Chip>
              </Stack>
            </Stack>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid xs={6} md={3}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Broker Price
                </Typography>
                <Typography level="body-md" fontWeight="lg">
                  ${bid.brokerPrice?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid xs={6} md={3}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Driver Price
                </Typography>
                <Typography level="body-md" fontWeight="lg">
                  ${bid.driverPrice?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid xs={6} md={3}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Margin
                </Typography>
                <Typography level="body-md" fontWeight="lg">
                  ${bid.margin?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}

export default function DriverDetail() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState(0);

  const { data: driverData, isLoading: isDriverLoading } = useQuery<{ driver: Driver }>({
    queryKey: ['/api/drivers', id],
  });

  const driver = driverData?.driver;

  const { data: vehicleData, isLoading: isVehicleLoading } = useQuery<{ vehicle: Vehicle }>({
    queryKey: ['/api/vehicles', driver?.currentVehicleId],
    enabled: !!driver?.currentVehicleId,
  });

  const vehicle = vehicleData?.vehicle || null;

  if (isDriverLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!driver) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography level="h3">Driver not found</Typography>
        <Button onClick={() => navigate('/drivers')} sx={{ mt: 2 }} data-testid="button-back">
          Back to Drivers
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <Button
          variant="plain"
          startDecorator={<ArrowBackIcon />}
          onClick={() => navigate('/drivers')}
          data-testid="button-back"
        >
          Back to Drivers
        </Button>
        <Box sx={{ flex: 1 }}>
          <Typography level="h2" data-testid="heading-driver-name">
            {driver.firstName} {driver.lastName}
          </Typography>
          <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
            Driver #{driver.id} - {driver.username}
          </Typography>
        </Box>
        <Chip
          size="lg"
          color={driver.isAvailable ? 'success' : 'neutral'}
          variant="soft"
        >
          {driver.isAvailable ? 'Available' : 'Unavailable'}
        </Chip>
      </Stack>

      <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value as number)}>
        <TabList>
          <Tab data-testid="tab-details">
            <PersonIcon sx={{ mr: 1 }} />
            Details
          </Tab>
          <Tab data-testid="tab-map">
            <MapIcon sx={{ mr: 1 }} />
            GPS Location
          </Tab>
          <Tab data-testid="tab-bids">
            <AssignmentIcon sx={{ mr: 1 }} />
            Assigned Bids
          </Tab>
        </TabList>

        <TabPanel value={0} sx={{ pt: 3 }}>
          {isVehicleLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <DetailsTab driver={driver} vehicle={vehicle} />
          )}
        </TabPanel>

        <TabPanel value={1} sx={{ pt: 3 }}>
          {isVehicleLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <MapTab vehicle={vehicle} />
          )}
        </TabPanel>

        <TabPanel value={2} sx={{ pt: 3 }}>
          <BidsTab driverId={driver.id} />
        </TabPanel>
      </Tabs>
    </Box>
  );
}
