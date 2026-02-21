import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import axios from 'axios';
import {
  Box,
  Typography,
  Stack,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Divider,
  Table,
  Select,
  Option,
  Textarea,
  Input,
  IconButton,
  Modal,
  ModalDialog,
  ModalClose,
  FormControl,
  FormLabel,
  Sheet,
  AccordionGroup,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  ToggleButtonGroup,
  Grid,
} from '@mui/joy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MapIcon from '@mui/icons-material/Map';
import InfoIcon from '@mui/icons-material/Info';
import DescriptionIcon from '@mui/icons-material/Description';
import HistoryIcon from '@mui/icons-material/History';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ChatIcon from '@mui/icons-material/Chat';
import PersonIcon from '@mui/icons-material/Person';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import AddIcon from '@mui/icons-material/Add';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import CancelIcon from '@mui/icons-material/Cancel';
import SendIcon from '@mui/icons-material/Send';
import PhoneIcon from '@mui/icons-material/Phone';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import StatusBadge from '@/components/common/StatusBadge';
import EditableField from '@/components/common/EditableField';
import AddressAutocompleteField from '@/components/common/AddressAutocompleteField';
import ChatBox from '@/components/common/ChatBox';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { Polyline } from '@/components/map/Polyline';
import polyline from '@mapbox/polyline';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/use-websocket';
import type { OrderDocument } from '@shared/schema';

type Order = {
  id: number;
  orderNumber: string;
  status: string;
  pickupAddress: string;
  pickupCity: string | null;
  pickupState: string | null;
  pickupLat: number | null;
  pickupLng: number | null;
  deliveryAddress: string;
  deliveryCity: string | null;
  deliveryState: string | null;
  deliveryLat: number | null;
  deliveryLng: number | null;
  carrierCompany: string | null;
  brokerCompany: string | null;
  assignedDriverId: number | null;
  assignedVehicleId: number | null;
  totalPrice: number | null;
  distanceMiles: number | null;
  distanceLeftMiles: number | null;
  currentLat: number | null;
  currentLng: number | null;
  routePolyline: string | null;
  eta: number | null;
  pickupDate: string | null;
  deliveryDate: string | null;
  cargoDescription: string | null;
  cargoWeight: number | null;
  piecesCount: number | null;
  pickupContactName: string | null;
  pickupContactPhone: string | null;
  deliveryContactName: string | null;
  deliveryContactPhone: string | null;
  createdAt: string;
  broker?: {
    id: number;
    name: string | null;
    email: string;
    company: string | null;
    phone: string | null;
    notes: string | null;
  };
  assignedDriver?: {
    firstName: string;
    lastName: string;
    phone: string | null;
  };
};

// GPS History Polyline - Shows actual traveled path
interface GPSHistoryPolylineProps {
  orderId: number;
}

interface GPSPoint {
  lat: number;
  lng: number;
  createdAt: string;
}

interface GPSHistoryResponse {
  gpsHistory: GPSPoint[];
}

function GPSHistoryPolyline({ orderId }: GPSHistoryPolylineProps) {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  // Fetch GPS history with auto-refresh every 30 seconds
  const { data: gpsData } = useQuery<GPSHistoryResponse>({
    queryKey: ['/api/orders', orderId, 'gps-history'],
    enabled: !!orderId && !!map,
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  useEffect(() => {
    if (!map || !window.google || !gpsData?.gpsHistory || gpsData.gpsHistory.length === 0) {
      console.log('GPSHistoryPolyline: Map or data not ready');
      return;
    }

    console.log(`GPSHistoryPolyline: Rendering ${gpsData.gpsHistory.length} GPS points`);

    // Convert GPS history to LatLng array
    const path = gpsData.gpsHistory
      .map((point) => ({
        lat: point.lat,
        lng: point.lng,
      }))
      .reverse(); // Reverse to show oldest → newest

    // Create or update polyline
    if (!polylineRef.current) {
      polylineRef.current = new google.maps.Polyline({
        map,
        path,
        strokeColor: '#2196F3', // Blue
        strokeOpacity: 0.7,
        strokeWeight: 4,
        geodesic: true, // Follow Earth's curvature
      });
    } else {
      polylineRef.current.setPath(path);
      polylineRef.current.setMap(map);
    }

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
    };
  }, [map, gpsData]);

  return null;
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

function MapTab({ order, onRefresh }: { order: Order; onRefresh: () => void }) {
  const [isSettingGPS, setIsSettingGPS] = useState(false);
  const [selectedGPSPosition, setSelectedGPSPosition] = useState<{ lat: number; lng: number } | null>(null);
  const { toast } = useToast();

  const hasValidCoordinates = 
    order.pickupLat && order.pickupLng && 
    order.deliveryLat && order.deliveryLng;

  const updateGPSMutation = useMutation({
    mutationFn: async (position: { lat: number; lng: number }) => {
      if (!order.assignedVehicleId) {
        throw new Error('No vehicle assigned to this order');
      }
      const response = await axios.patch(`/api/vehicles/${order.assignedVehicleId}/gps`, position);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id] });
      setIsSettingGPS(false);
      setSelectedGPSPosition(null);
      onRefresh();
    },
  });

  const sendProgressMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/orders/${order.id}/send-progress`, {});
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Progress update sent to broker',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send progress update',
        variant: 'destructive',
      });
    },
  });

  const handleSendProgress = () => {
    sendProgressMutation.mutate();
  };

  const handlePositionSet = useCallback((position: { lat: number; lng: number }) => {
    setSelectedGPSPosition(position);
    updateGPSMutation.mutate(position);
  }, [updateGPSMutation]);

  if (!hasValidCoordinates) {
    return (
      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Route Tracking
          </Typography>
          <Box
            sx={{
              height: 600,
              bgcolor: 'background.level1',
              borderRadius: 'md',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography level="body-lg" sx={{ color: 'text.tertiary' }}>
              Map coordinates not available for this order
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  // Calculate progress percentage
  const progressPercent = useMemo(() => {
    if (!order.distanceMiles || !order.distanceLeftMiles) return 0;
    const traveled = order.distanceMiles - order.distanceLeftMiles;
    return Math.round((traveled / order.distanceMiles) * 100);
  }, [order.distanceMiles, order.distanceLeftMiles]);

  // Calculate map center (midpoint between pickup and delivery)
  const mapCenter = useMemo(() => {
    return {
      lat: (order.pickupLat! + order.deliveryLat!) / 2,
      lng: (order.pickupLng! + order.deliveryLng!) / 2,
    };
  }, [order.pickupLat, order.pickupLng, order.deliveryLat, order.deliveryLng]);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <APIProvider apiKey={apiKey || ''}>
      <Stack spacing={2} sx={{ height: '100%', minHeight: 0 }}>
        <Card sx={{ flexShrink: 0 }}>
          <CardContent>
            <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap', mb: 2 }}>
              {order.distanceMiles && (
                <Box>
                  <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Total Distance
                  </Typography>
                  <Typography level="h4">{order.distanceMiles.toFixed(1)} mi</Typography>
                </Box>
              )}
              {order.distanceLeftMiles !== null && (
                <Box>
                  <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Distance Remaining
                  </Typography>
                  <Typography level="h4" color="primary">
                    {order.distanceLeftMiles.toFixed(1)} mi
                  </Typography>
                </Box>
              )}
              {order.eta && (
                <Box>
                  <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    ETA
                  </Typography>
                  <Typography level="h4" color="success">
                    {order.eta} min
                  </Typography>
                </Box>
              )}
              {order.currentLat && order.currentLng && (
                <Box>
                  <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Current Location
                  </Typography>
                  <Typography level="body-md">
                    {order.currentLat.toFixed(4)}, {order.currentLng.toFixed(4)}
                  </Typography>
                </Box>
              )}
            </Stack>

            {/* Progress Bar */}
            {order.distanceMiles && order.distanceLeftMiles !== null && (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Typography level="body-sm" fontWeight="md">
                    Delivery Progress
                  </Typography>
                  <Typography level="body-xs" sx={{ ml: 'auto', mr: 1 }}>
                    {progressPercent}% Complete
                  </Typography>
                  {order.broker?.email && order.currentLat && order.currentLng && (
                    <IconButton
                      size="sm"
                      variant="soft"
                      color="primary"
                      onClick={handleSendProgress}
                      disabled={sendProgressMutation.isPending}
                      title="Send progress to broker"
                      data-testid="button-send-progress"
                    >
                      {sendProgressMutation.isPending ? (
                        <CircularProgress size="sm" />
                      ) : (
                        <SendIcon sx={{ fontSize: 16 }} />
                      )}
                    </IconButton>
                  )}
                </Box>
                <LinearProgress
                  determinate
                  value={progressPercent}
                  color={progressPercent === 100 ? 'success' : 'primary'}
                  size="lg"
                  sx={{ '--LinearProgress-radius': '8px', '--LinearProgress-thickness': '12px' }}
                />
                <Typography level="body-xs" sx={{ color: 'text.tertiary', mt: 0.5 }}>
                  {order.distanceLeftMiles.toFixed(1)} mi remaining
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>

        <Card sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <CardContent sx={{ p: 0, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <Box 
              sx={{ 
                flex: 1,
                minHeight: 300,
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
                  mapId={'falcon-tms-map'}
                  defaultCenter={mapCenter}
                  defaultZoom={6}
                  gestureHandling={'greedy'}
                  disableDefaultUI={false}
                >
                  <MapClickHandler isSettingGPS={isSettingGPS} onPositionSet={handlePositionSet} />
                {/* Pickup Marker (Green) */}
                <AdvancedMarker
                  position={{ lat: order.pickupLat!, lng: order.pickupLng! }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      bgcolor: '#4CAF50',
                      border: '3px solid #FFF',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                      fontSize: '18px',
                      fontWeight: 'bold',
                      color: '#FFF',
                    }}
                  >
                    P
                  </Box>
                </AdvancedMarker>

                {/* Delivery Marker (Red) */}
                <AdvancedMarker
                  position={{ lat: order.deliveryLat!, lng: order.deliveryLng! }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      bgcolor: '#F44336',
                      border: '3px solid #FFF',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                      fontSize: '18px',
                      fontWeight: 'bold',
                      color: '#FFF',
                    }}
                  >
                    D
                  </Box>
                </AdvancedMarker>

                {/* Current Position Marker (Vehicle - Blue with icon) */}
                {order.currentLat && order.currentLng && (
                  <AdvancedMarker
                    position={{ lat: order.currentLat, lng: order.currentLng }}
                  >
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
                )}

                {/* Route Polyline - use Google Directions route if available */}
                <Polyline
                  path={
                    order.routePolyline
                      ? polyline.decode(order.routePolyline).map(([lat, lng]) => ({ lat, lng }))
                      : [
                          { lat: order.pickupLat!, lng: order.pickupLng! },
                          { lat: order.deliveryLat!, lng: order.deliveryLng! },
                        ]
                  }
                  strokeColor="#1976D2"
                  strokeWeight={4}
                  strokeOpacity={0.7}
                  geodesic={true}
                />

                {/* GPS History - Actual traveled path (blue line) */}
                <GPSHistoryPolyline orderId={order.id} />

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
              {order.assignedVehicleId && !isSettingGPS && (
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
                    data-testid="button-set-driver-gps"
                    sx={{
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    }}
                  >
                    Set Driver GPS Position
                  </Button>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      </Stack>
    </APIProvider>
  );
}

function DetailsTab({ order }: { order: Order }) {
  const { toast } = useToast();

  // Mutation for updating order fields
  const updateOrderMutation = useMutation({
    mutationFn: async (data: Partial<Order>) => {
      return await apiRequest('PATCH', `/api/orders/${order.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id.toString()] });
      toast({
        title: 'Success',
        description: 'Order updated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update order',
        variant: 'destructive',
      });
    },
  });

  const handleFieldUpdate = async (field: string, value: string) => {
    // Handle date fields - convert to ISO string
    if (field === 'pickupDate' || field === 'deliveryDate') {
      await updateOrderMutation.mutateAsync({
        [field]: value ? new Date(value).toISOString() : null,
      });
      return;
    }

    // Handle number fields
    if (field === 'cargoWeight' || field === 'piecesCount') {
      await updateOrderMutation.mutateAsync({
        [field]: value ? parseFloat(value) : null,
      });
      return;
    }

    // Handle text fields
    await updateOrderMutation.mutateAsync({
      [field]: value || null,
    });
  };

  // Handle pickup address update from autocomplete
  const handlePickupAddressUpdate = async (data: {
    address: string;
    city: string | null;
    state: string | null;
    lat: number | null;
    lng: number | null;
  }) => {
    await updateOrderMutation.mutateAsync({
      pickupAddress: data.address,
      pickupCity: data.city,
      pickupState: data.state,
      pickupLat: data.lat,
      pickupLng: data.lng,
    });

    // Recalculate route if both pickup and delivery coordinates are available
    if (data.lat && data.lng && order.deliveryLat && order.deliveryLng) {
      try {
        await apiRequest('POST', `/api/orders/${order.id}/update-route`, {});
        queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id.toString()] });
      } catch (error) {
        console.error('Failed to update route:', error);
      }
    }
  };

  // Handle delivery address update from autocomplete
  const handleDeliveryAddressUpdate = async (data: {
    address: string;
    city: string | null;
    state: string | null;
    lat: number | null;
    lng: number | null;
  }) => {
    await updateOrderMutation.mutateAsync({
      deliveryAddress: data.address,
      deliveryCity: data.city,
      deliveryState: data.state,
      deliveryLat: data.lat,
      deliveryLng: data.lng,
    });

    // Recalculate route if both pickup and delivery coordinates are available
    if (order.pickupLat && order.pickupLng && data.lat && data.lng) {
      try {
        await apiRequest('POST', `/api/orders/${order.id}/update-route`, {});
        queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id.toString()] });
      } catch (error) {
        console.error('Failed to update route:', error);
      }
    }
  };

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <APIProvider apiKey={apiKey || ''}>
      <Stack spacing={3}>
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Pickup Information
            </Typography>
            <Stack spacing={2}>
              <AddressAutocompleteField
                label="Address"
                currentAddress={order.pickupAddress}
                currentCity={order.pickupCity}
                currentState={order.pickupState}
                onSave={handlePickupAddressUpdate}
                placeholder="Start typing pickup address..."
              />
              <Stack direction="row" spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <EditableField
                    label="City"
                    value={order.pickupCity}
                    onSave={(value) => handleFieldUpdate('pickupCity', value)}
                    disabled={true}
                  />
                </Box>
                <Box sx={{ width: 100 }}>
                  <EditableField
                    label="State"
                    value={order.pickupState}
                    onSave={(value) => handleFieldUpdate('pickupState', value)}
                    disabled={true}
                  />
                </Box>
              </Stack>
            <EditableField
              label="Contact Name"
              value={order.pickupContactName}
              onSave={(value) => handleFieldUpdate('pickupContactName', value)}
            />
            <EditableField
              label="Contact Phone"
              value={order.pickupContactPhone}
              onSave={(value) => handleFieldUpdate('pickupContactPhone', value)}
              type="phone"
            />
            <EditableField
              label="Scheduled Pickup Date"
              value={order.pickupDate ? new Date(order.pickupDate).toISOString().split('T')[0] : ''}
              onSave={(value) => handleFieldUpdate('pickupDate', value)}
              type="date"
            />
          </Stack>
        </CardContent>
      </Card>

        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Delivery Information
            </Typography>
            <Stack spacing={2}>
              <AddressAutocompleteField
                label="Address"
                currentAddress={order.deliveryAddress}
                currentCity={order.deliveryCity}
                currentState={order.deliveryState}
                onSave={handleDeliveryAddressUpdate}
                placeholder="Start typing delivery address..."
              />
              <Stack direction="row" spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <EditableField
                    label="City"
                    value={order.deliveryCity}
                    onSave={(value) => handleFieldUpdate('deliveryCity', value)}
                    disabled={true}
                  />
                </Box>
                <Box sx={{ width: 100 }}>
                  <EditableField
                    label="State"
                    value={order.deliveryState}
                    onSave={(value) => handleFieldUpdate('deliveryState', value)}
                    disabled={true}
                  />
                </Box>
              </Stack>
            <EditableField
              label="Contact Name"
              value={order.deliveryContactName}
              onSave={(value) => handleFieldUpdate('deliveryContactName', value)}
            />
            <EditableField
              label="Contact Phone"
              value={order.deliveryContactPhone}
              onSave={(value) => handleFieldUpdate('deliveryContactPhone', value)}
              type="phone"
            />
            <EditableField
              label="Scheduled Delivery Date"
              value={order.deliveryDate ? new Date(order.deliveryDate).toISOString().split('T')[0] : ''}
              onSave={(value) => handleFieldUpdate('deliveryDate', value)}
              type="date"
            />
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Cargo Details
          </Typography>
          <Stack spacing={2}>
            <EditableField
              label="Description"
              value={order.cargoDescription}
              onSave={(value) => handleFieldUpdate('cargoDescription', value)}
            />
            <Stack direction="row" spacing={2}>
              <EditableField
                label="Weight (lbs)"
                value={order.cargoWeight}
                onSave={(value) => handleFieldUpdate('cargoWeight', value)}
                type="number"
              />
              <EditableField
                label="Pieces Count"
                value={order.piecesCount}
                onSave={(value) => handleFieldUpdate('piecesCount', value)}
                type="number"
              />
            </Stack>
            {order.distanceMiles && (
              <Box>
                <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                  Distance
                </Typography>
                <Typography level="body-md">{order.distanceMiles.toFixed(1)} miles</Typography>
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Pricing
          </Typography>
          <Stack spacing={2}>
            {order.totalPrice && (
              <Box>
                <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                  Total Price
                </Typography>
                <Typography level="h3" sx={{ color: 'success.main' }}>
                  ${order.totalPrice.toFixed(2)}
                </Typography>
              </Box>
            )}
            {!order.totalPrice && (
              <Box>
                <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                  No pricing information available
                </Typography>
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography level="h4" sx={{ mb: 2 }}>
            Assignment
          </Typography>
          <Stack spacing={2}>
            <EditableField
              label="Carrier Company"
              value={order.carrierCompany}
              onSave={(value) => handleFieldUpdate('carrierCompany', value)}
            />
            <EditableField
              label="Broker Company"
              value={order.brokerCompany}
              onSave={(value) => handleFieldUpdate('brokerCompany', value)}
            />
            {order.assignedDriverId && (
              <Box>
                <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                  Assigned Driver
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography level="body-md">
                    {order.assignedDriver 
                      ? `${order.assignedDriver.firstName} ${order.assignedDriver.lastName}`
                      : `Driver #${order.assignedDriverId}`}
                  </Typography>
                  {order.assignedDriver?.phone && (
                    <IconButton
                      component="a"
                      href={`tel:${order.assignedDriver.phone}`}
                      size="sm"
                      variant="soft"
                      color="primary"
                      data-testid="button-call-driver"
                    >
                      <PhoneIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  )}
                </Box>
                {order.assignedDriver?.phone && (
                  <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                    {order.assignedDriver.phone}
                  </Typography>
                )}
              </Box>
            )}
            {order.assignedVehicleId && (
              <Box>
                <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                  Assigned Vehicle
                </Typography>
                <Typography level="body-md">Vehicle #{order.assignedVehicleId}</Typography>
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>

      {order.broker && (
        <Card>
          <CardContent>
            <Typography level="h4" sx={{ mb: 2 }}>
              Broker Info
            </Typography>
            <Grid container spacing={2}>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Contact Name
                </Typography>
                <Typography level="body-md">
                  {order.broker.name || 'N/A'}
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Company
                </Typography>
                <Typography level="body-md">
                  {order.broker.company || 'N/A'}
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Email
                </Typography>
                <Typography level="body-md">
                  <a href={`mailto:${order.broker.email}`} style={{ color: 'inherit' }}>
                    {order.broker.email}
                  </a>
                </Typography>
              </Grid>
              <Grid xs={12} md={6}>
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  Phone
                </Typography>
                {order.broker.phone ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography level="body-md">
                      {order.broker.phone}
                    </Typography>
                    <IconButton
                      component="a"
                      href={`tel:${order.broker.phone}`}
                      size="sm"
                      variant="soft"
                      color="primary"
                      data-testid="button-call-broker"
                    >
                      <PhoneIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                ) : (
                  <Typography level="body-md">N/A</Typography>
                )}
              </Grid>
              {order.broker.notes && (
                <Grid xs={12}>
                  <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                    Notes
                  </Typography>
                  <Typography level="body-md" sx={{ whiteSpace: 'pre-wrap' }}>
                    {order.broker.notes}
                  </Typography>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>
      )}
      </Stack>
    </APIProvider>
  );
}

function DocumentsTab({ order }: { order: Order }) {
  const { toast } = useToast();
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<string>('bill_of_lading');
  const [notes, setNotes] = useState('');

  // Get current user for WebSocket auth
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number } }>({
    queryKey: ['/api/auth/me'],
  });

  // Fetch documents
  const { data: documentsData, isLoading: documentsLoading } = useQuery<{ documents: OrderDocument[] }>({
    queryKey: ['/api/orders', order.id, 'documents'],
  });

  // WebSocket for real-time document updates
  useWebSocket({
    userId: currentUserData?.user?.id,
    organizationId: currentUserData?.user?.organizationId,
    onEvent: (event: any) => {
      if (event.type === 'document_uploaded' && event.entityId === order.id) {
        queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id, 'documents'] });
        toast({
          title: 'New Document Uploaded',
          description: `${event.data.fileName} has been uploaded`,
        });
      }
    },
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async ({ file, type, notes }: { file: File; type: string; notes: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', type);
      formData.append('notes', notes);

      const response = await fetch(`/api/orders/${order.id}/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload document');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id, 'documents'] });
      toast({
        title: 'Document Uploaded',
        description: 'Document has been uploaded successfully',
      });
      setUploadModalOpen(false);
      setSelectedFile(null);
      setDocumentType('bill_of_lading');
      setNotes('');
    },
    onError: (error: Error) => {
      toast({
        title: 'Upload Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (docId: number) => {
      return await apiRequest('DELETE', `/api/orders/${order.id}/documents/${docId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id, 'documents'] });
      toast({
        title: 'Document Deleted',
        description: 'Document has been deleted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleDownload = async (doc: OrderDocument) => {
    try {
      const response = await fetch(`/api/orders/${order.id}/documents/${doc.id}/download`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download document');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: 'Download Failed',
        description: 'Failed to download document',
        variant: 'destructive',
      });
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast({
        title: 'No File Selected',
        description: 'Please select a file to upload',
        variant: 'destructive',
      });
      return;
    }

    uploadMutation.mutate({ file: selectedFile, type: documentType, notes });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDocumentType = (type: string) => {
    const types: Record<string, string> = {
      bill_of_lading: 'Bill of Lading',
      proof_of_delivery: 'Proof of Delivery',
      rate_confirmation: 'Rate Confirmation',
      cargo_photo: 'Cargo Photo',
      damage_report: 'Damage Report',
      signature: 'Signature',
      invoice: 'Invoice',
      lumper_receipt: 'Lumper Receipt',
      detention_notice: 'Detention Notice',
      other: 'Other',
    };
    return types[type] || type;
  };

  return (
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography level="h4" data-testid="heading-documents">
            Documents
          </Typography>
          <Button
            startDecorator={<AddIcon />}
            onClick={() => setUploadModalOpen(true)}
            data-testid="button-upload-document"
          >
            Upload Document
          </Button>
        </Stack>

        {documentsLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Sheet variant="outlined" sx={{ borderRadius: 'sm', overflow: 'auto' }}>
            <Table stickyHeader>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Uploaded By</th>
                  <th>Upload Date</th>
                  <th>Status</th>
                  <th style={{ width: 120 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documentsData?.documents && documentsData.documents.length > 0 ? (
                  documentsData.documents.map((doc) => (
                    <tr key={doc.id} data-testid={`row-document-${doc.id}`}>
                      <td>{formatDocumentType(doc.documentType)}</td>
                      <td>{doc.fileName}</td>
                      <td>{formatFileSize(doc.fileSize)}</td>
                      <td>
                        <Chip size="sm" variant="soft">
                          {doc.uploadedByType || 'Unknown'}
                        </Chip>
                      </td>
                      <td>{new Date(doc.createdAt).toLocaleString()}</td>
                      <td>
                        <Chip
                          size="sm"
                          color={doc.status === 'approved' ? 'success' : doc.status === 'rejected' ? 'danger' : 'neutral'}
                        >
                          {doc.status}
                        </Chip>
                      </td>
                      <td>
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="primary"
                            onClick={() => handleDownload(doc)}
                            data-testid={`button-download-${doc.id}`}
                          >
                            <DownloadIcon />
                          </IconButton>
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="danger"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this document?')) {
                                deleteMutation.mutate(doc.id);
                              }
                            }}
                            data-testid={`button-delete-${doc.id}`}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Stack>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>
                      <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                        No documents uploaded yet
                      </Typography>
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Sheet>
        )}
      </CardContent>

      {/* Upload Modal */}
      <Modal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)}>
        <ModalDialog>
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>
            Upload Document
          </Typography>

          <Stack spacing={2}>
            <FormControl>
              <FormLabel>Document Type</FormLabel>
              <Select
                value={documentType}
                onChange={(_, value) => setDocumentType(value as string)}
                data-testid="select-document-type"
              >
                <Option value="bill_of_lading">Bill of Lading</Option>
                <Option value="proof_of_delivery">Proof of Delivery</Option>
                <Option value="rate_confirmation">Rate Confirmation</Option>
                <Option value="cargo_photo">Cargo Photo</Option>
                <Option value="damage_report">Damage Report</Option>
                <Option value="signature">Signature</Option>
                <Option value="invoice">Invoice</Option>
                <Option value="lumper_receipt">Lumper Receipt</Option>
                <Option value="detention_notice">Detention Notice</Option>
                <Option value="other">Other</Option>
              </Select>
            </FormControl>

            <FormControl>
              <FormLabel>File</FormLabel>
              <Input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                slotProps={{
                  input: {
                    accept: '.pdf,.jpg,.jpeg,.png',
                  },
                }}
                data-testid="input-file"
              />
              {selectedFile && (
                <Typography level="body-sm" sx={{ mt: 1 }}>
                  Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </Typography>
              )}
            </FormControl>

            <FormControl>
              <FormLabel>Notes (Optional)</FormLabel>
              <Textarea
                minRows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this document..."
                data-testid="textarea-notes"
              />
            </FormControl>

            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                color="neutral"
                onClick={() => setUploadModalOpen(false)}
                data-testid="button-cancel-upload"
              >
                Cancel
              </Button>
              <Button
                startDecorator={<UploadFileIcon />}
                onClick={handleUpload}
                loading={uploadMutation.isPending}
                data-testid="button-confirm-upload"
              >
                Upload
              </Button>
            </Stack>
          </Stack>
        </ModalDialog>
      </Modal>
    </Card>
  );
}

function HistoryTab({ order }: { order: Order }) {
  const { data: historyData, isLoading } = useQuery<{ history: any[] }>({
    queryKey: ['/api/orders', order.id, 'history'],
  });

  return (
    <Card>
      <CardContent>
        <Typography level="h4" sx={{ mb: 2 }}>
          Order History
        </Typography>
        <Stack spacing={2}>
          <Box>
            <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
              Created
            </Typography>
            <Typography level="body-md">
              {new Date(order.createdAt).toLocaleString()}
            </Typography>
          </Box>
          
          <Divider />
          
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size="sm" />
            </Box>
          ) : historyData?.history && historyData.history.length > 0 ? (
            <Stack spacing={2} sx={{ maxHeight: 500, overflowY: 'auto' }}>
              {historyData.history.map((entry: any) => (
                <Box
                  key={entry.history.id}
                  sx={{
                    p: 2,
                    bgcolor: 'background.level1',
                    borderRadius: 'md',
                    borderLeft: '3px solid',
                    borderColor: 'primary.500',
                  }}
                  data-testid={`history-entry-${entry.history.id}`}
                >
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Typography level="title-sm" data-testid={`history-description-${entry.history.id}`}>
                        {entry.history.description}
                      </Typography>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        {new Date(entry.history.createdAt).toLocaleString()}
                      </Typography>
                    </Box>
                    
                    {entry.user && (
                      <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                        by {entry.user.username}
                      </Typography>
                    )}
                    
                    {entry.history.oldValue && entry.history.newValue && (
                      <Box sx={{ mt: 1, p: 1, bgcolor: 'background.surface', borderRadius: 'sm' }}>
                        <Stack spacing={0.5}>
                          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                            Changed: <strong>{entry.history.fieldName}</strong>
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            <Chip
                              size="sm"
                              variant="outlined"
                              color="danger"
                              startDecorator={<Typography level="body-xs">From:</Typography>}
                            >
                              {entry.history.oldValue}
                            </Chip>
                            <Typography level="body-xs" sx={{ alignSelf: 'center' }}>→</Typography>
                            <Chip
                              size="sm"
                              variant="outlined"
                              color="success"
                              startDecorator={<Typography level="body-xs">To:</Typography>}
                            >
                              {entry.history.newValue}
                            </Chip>
                          </Box>
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </Box>
              ))}
            </Stack>
          ) : (
            <Box
              sx={{
                height: 200,
                bgcolor: 'background.level1',
                borderRadius: 'md',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography level="body-lg" sx={{ color: 'text.tertiary' }}>
                No history entries yet
              </Typography>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

type BrokerMessageAttachment = {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
};

type BrokerMessage = {
  id: number;
  direction: 'incoming' | 'outgoing';
  fromEmail: string;
  toEmail: string;
  subject: string | null;
  body: string;
  attachments: BrokerMessageAttachment[] | null;
  createdAt: string;
};

function MessageToBrokerTab({ order }: { order: Order }) {
  const { toast } = useToast();

  // Get current user for WebSocket auth
  const { data: currentUserData } = useQuery<{ user: { id: number; organizationId: number } }>({
    queryKey: ['/api/auth/me'],
  });
  
  // Fetch broker messages for this order
  const { data: messagesData, isLoading: isLoadingMessages } = useQuery<{ messages: BrokerMessage[] }>({
    queryKey: ['/api/orders', order.id, 'messages'],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  // WebSocket for real-time message updates
  useWebSocket({
    userId: currentUserData?.user?.id,
    organizationId: currentUserData?.user?.organizationId,
    onEvent: (event) => {
      // Refresh messages when new broker message is received or sent
      if (event.type === 'broker_message_received' || event.type === 'broker_message_sent') {
        if (event.data?.orderId === order.id) {
          queryClient.invalidateQueries({ queryKey: ['/api/orders', order.id, 'messages'] });
          
          if (event.type === 'broker_message_received') {
            toast({
              title: 'New message from broker',
              description: 'You have a new message in your broker conversation',
            });
          }
        }
      }
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (data: { body: string; files?: File[] }) => {
      // Use FormData if files are attached
      if (data.files && data.files.length > 0) {
        const formData = new FormData();
        formData.append('body', data.body);
        data.files.forEach((file) => {
          formData.append('attachments', file);
        });

        const response = await fetch(`/api/orders/${order.id}/messages`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to send message');
        }

        return response.json();
      } else {
        // Regular JSON request if no files
        return apiRequest('POST', `/api/orders/${order.id}/messages`, { body: data.body });
      }
    },
    onSuccess: () => {
      toast({
        title: 'Message sent',
        description: 'Your message has been sent to the broker via email',
      });
      // WebSocket event will handle refetch automatically - no need to invalidate here
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to send message',
        description: error.message || 'Please try again',
        variant: 'destructive',
      });
    },
  });

  // Convert broker messages to chat format
  const chatMessages = useMemo(() => {
    if (!messagesData?.messages) return [];
    
    return messagesData.messages.map((msg) => ({
      id: msg.id.toString(),
      sender: msg.direction === 'outgoing' ? ('user' as const) : ('other' as const),
      senderName: msg.direction === 'outgoing' ? 'You' : msg.fromEmail,
      text: msg.body,
      timestamp: new Date(msg.createdAt),
      attachments: msg.attachments || undefined,
    }));
  }, [messagesData]);

  const handleSendMessage = (text: string, files?: File[]) => {
    sendMessageMutation.mutate({ body: text, files });
  };

  if (isLoadingMessages) {
    return (
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size="sm" />
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <ChatBox
          recipientName={order.brokerCompany || 'Broker'}
          recipientRole="Broker"
          brokerContactName={order.broker?.name || undefined}
          brokerCompany={order.broker?.company || order.brokerCompany || undefined}
          brokerEmail={order.broker?.email || undefined}
          messages={chatMessages}
          onSendMessage={handleSendMessage}
        />
      </CardContent>
    </Card>
  );
}

const mockDriverMessages = [
  {
    id: '1',
    sender: 'other' as const,
    senderName: 'Zafar Safarov',
    text: 'Got the assignment. Will be at pickup location by 7:45 AM.',
    timestamp: new Date(Date.now() - 86400000 * 1 - 3600000 * 4), // 1 day + 4 hours ago
  },
  {
    id: '2',
    sender: 'user' as const,
    senderName: 'Dispatcher',
    text: 'Great! Make sure to check cargo condition before loading.',
    timestamp: new Date(Date.now() - 86400000 * 1 - 3600000 * 3), // 1 day + 3 hours ago
  },
  {
    id: '3',
    sender: 'other' as const,
    senderName: 'Zafar Safarov',
    text: 'Will do. Also, any special delivery instructions?',
    timestamp: new Date(Date.now() - 3600000 * 6), // 6 hours ago
  },
  {
    id: '4',
    sender: 'user' as const,
    senderName: 'Dispatcher',
    text: 'Receiver prefers delivery between 2-4 PM. Contact them 30 min before arrival.',
    timestamp: new Date(Date.now() - 3600000 * 5), // 5 hours ago
  },
];

function MessageToDriverTab({ order }: { order: Order }) {
  const [messages, setMessages] = useState(mockDriverMessages);

  const handleSendMessage = (text: string) => {
    const newMessage = {
      id: Date.now().toString(),
      sender: 'user' as const,
      senderName: 'Dispatcher',
      text,
      timestamp: new Date(),
    };
    setMessages([...messages, newMessage]);
  };

  return (
    <Card>
      <CardContent>
        <ChatBox
          recipientName={`Driver #${order.assignedDriverId || 'Not Assigned'}`}
          recipientRole="Driver"
          messages={messages}
          onSendMessage={handleSendMessage}
        />
      </CardContent>
    </Card>
  );
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [expandedSections, setExpandedSections] = useState<string[]>(['details']);
  const [messageRecipient, setMessageRecipient] = useState<'broker' | 'driver'>('broker');
  const { toast } = useToast();

  const { data, isLoading, refetch } = useQuery<{ order: Order }>({
    queryKey: ['/api/orders', id],
  });

  // Mutation for updating order status
  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return await apiRequest('PATCH', `/api/orders/${id}`, { status: newStatus });
    },
    onSuccess: (_, newStatus) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({
        title: 'Status Updated',
        description: `Order status changed to ${newStatus}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update order status',
        variant: 'destructive',
      });
    },
  });

  // Mutation for sending order to accounting
  const sendToAccountingMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/accounting-records/from-order/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/accounting-records'] });
      toast({
        title: 'Sent to Accounting',
        description: 'Order has been sent to accounting for processing',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send order to accounting',
        variant: 'destructive',
      });
    },
  });

  // WebSocket for real-time order status updates
  useWebSocket({
    onEvent: (event) => {
      if (event.type === 'order_status_changed' && event.entityId === parseInt(id || '0')) {
        refetch();
      }
    },
    reconnect: true,
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!data?.order) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography level="h3" sx={{ mb: 2 }}>
          Order not found
        </Typography>
        <Button onClick={() => navigate('/orders')}>Back to Orders</Button>
      </Box>
    );
  }

  const order = data.order;

  return (
    <Box sx={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2, flexShrink: 0 }}>
        <Button
          variant="plain"
          color="neutral"
          startDecorator={<ArrowBackIcon />}
          onClick={() => navigate('/orders')}
          data-testid="button-back"
        >
          Back
        </Button>
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Typography level="h3" data-testid="text-order-number">
              {order.orderNumber}
            </Typography>
            <Select
              size="sm"
              value={order.status}
              onChange={(_, newStatus) => {
                if (newStatus && newStatus !== order.status) {
                  updateStatusMutation.mutate(newStatus as string);
                }
              }}
              data-testid="select-order-status"
              sx={{ minWidth: 140 }}
              disabled={updateStatusMutation.isPending}
            >
              <Option value="new">New</Option>
              <Option value="in_progress">In Progress</Option>
              <Option value="picked_up">Picked Up</Option>
              <Option value="in_transit">In Transit</Option>
              <Option value="delivered">Delivered</Option>
              <Option value="completed">Completed</Option>
              <Option value="cancelled">Cancelled</Option>
            </Select>
            {order.status === 'completed' && (
              <Button
                size="sm"
                color="success"
                variant="soft"
                startDecorator={<AccountBalanceIcon />}
                onClick={() => sendToAccountingMutation.mutate()}
                loading={sendToAccountingMutation.isPending}
                data-testid="button-send-to-accounting"
              >
                Send to Accounting
              </Button>
            )}
            {order.eta && (
              <Chip variant="soft" color="primary">
                ETA: {order.eta} min
              </Chip>
            )}
          </Stack>
          <Typography level="body-sm" sx={{ color: 'text.tertiary', mt: 0.5 }}>
            {order.pickupCity}, {order.pickupState} → {order.deliveryCity}, {order.deliveryState}
          </Typography>
        </Box>
      </Stack>

      {/* 3-Column Layout */}
      <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        {/* Left Column - Map (1/3) */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Typography level="title-md" startDecorator={<MapIcon />} sx={{ mb: 1, flexShrink: 0 }}>
            Route Map
          </Typography>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <MapTab order={order} onRefresh={refetch} />
          </Box>
        </Grid>

        {/* Center Column - Details (1/3) */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <AccordionGroup sx={{ maxWidth: '100%', flex: 1, overflow: 'auto' }}>
            <Accordion 
              expanded={expandedSections.includes('details')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'details'] : prev.filter(s => s !== 'details')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<InfoIcon />}>Details</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <DetailsTab order={order} />
              </AccordionDetails>
            </Accordion>

            <Accordion 
              expanded={expandedSections.includes('documents')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'documents'] : prev.filter(s => s !== 'documents')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<DescriptionIcon />}>Documents</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <DocumentsTab order={order} />
              </AccordionDetails>
            </Accordion>

            <Accordion 
              expanded={expandedSections.includes('history')}
              onChange={(_, expanded) => {
                setExpandedSections(prev => 
                  expanded ? [...prev, 'history'] : prev.filter(s => s !== 'history')
                );
              }}
            >
              <AccordionSummary>
                <Typography startDecorator={<HistoryIcon />}>History</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <HistoryTab order={order} />
              </AccordionDetails>
            </Accordion>
          </AccordionGroup>
        </Grid>

        {/* Right Column - Messages (1/3) with Broker/Driver Toggle */}
        <Grid xs={12} md={4} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1, flexShrink: 0 }}>
            <Typography level="title-md" startDecorator={<ChatIcon />}>
              Messages
            </Typography>
            <ToggleButtonGroup
              value={messageRecipient}
              onChange={(_, newValue) => {
                if (newValue) setMessageRecipient(newValue as 'broker' | 'driver');
              }}
              size="sm"
            >
              <Button value="broker" data-testid="toggle-broker">
                <ChatIcon sx={{ mr: 0.5, fontSize: 16 }} />
                Broker
              </Button>
              <Button value="driver" data-testid="toggle-driver">
                <PersonIcon sx={{ mr: 0.5, fontSize: 16 }} />
                Driver
              </Button>
            </ToggleButtonGroup>
          </Stack>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            {messageRecipient === 'broker' ? (
              <MessageToBrokerTab order={order} />
            ) : (
              <MessageToDriverTab order={order} />
            )}
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
