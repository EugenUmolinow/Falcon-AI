/// <reference types="@types/google.maps" />
import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Typography, Sheet, Table, Chip, Stack, Card, CardContent, CircularProgress, IconButton, Tooltip, Divider, Grid } from '@mui/joy';
import { APIProvider, Map, Marker, InfoWindow, useMap, AdvancedMarker } from '@vis.gl/react-google-maps';
import { MapIcon, ListIcon, Truck, MapPin, Clock, Navigation, ArrowUpDown, Package, X } from 'lucide-react';
import { useLocation as useRouterLocation } from 'wouter';
import truckIcon from '@assets/truck_1761305945521.png';
import truckGif from '@assets/A_white_truck_202510241318_1761306278898.gif';

// Calculate heading (bearing) between two GPS coordinates
// Returns angle in degrees (0-360) where 0 is North, 90 is East, 180 is South, 270 is West
function calculateHeading(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => deg * (Math.PI / 180);
  const toDeg = (rad: number) => rad * (180 / Math.PI);

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  
  let heading = toDeg(Math.atan2(y, x));
  
  // Normalize to 0-360
  heading = (heading + 360) % 360;
  
  return heading;
}

// Realistic route component using Google Directions API
interface RealisticRouteProps {
  pickup: { lat: number; lng: number };
  currentLocation: { lat: number; lng: number };
  delivery: { lat: number; lng: number };
}

function RealisticRoute({ pickup, currentLocation, delivery }: RealisticRouteProps) {
  const map = useMap();
  const completedRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  const remainingRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  useEffect(() => {
    if (!map || !window.google) {
      console.log('RealisticRoute: Map or Google API not ready');
      return;
    }

    console.log('RealisticRoute: Rendering routes', { pickup, currentLocation, delivery });

    const directionsService = new google.maps.DirectionsService();

    // Initialize or reattach renderers
    if (!completedRendererRef.current) {
      completedRendererRef.current = new google.maps.DirectionsRenderer({
        map,
        preserveViewport: true, // Don't auto-zoom
        suppressMarkers: true,  // Don't show default markers
        polylineOptions: {
          strokeColor: '#4CAF50', // Green
          strokeOpacity: 0.8,
          strokeWeight: 5,
        },
      });
    } else {
      // Reattach to map if already exists
      completedRendererRef.current.setMap(map);
    }

    if (!remainingRendererRef.current) {
      remainingRendererRef.current = new google.maps.DirectionsRenderer({
        map,
        preserveViewport: true,
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: '#9E9E9E', // Gray
          strokeOpacity: 0.6,
          strokeWeight: 5,
          icons: [
            {
              icon: {
                path: 'M 0,-1 0,1',
                strokeOpacity: 1,
                scale: 3,
              },
              offset: '0',
              repeat: '15px',
            },
          ],
        },
      });
    } else {
      // Reattach to map if already exists
      remainingRendererRef.current.setMap(map);
    }

    // Request 1: Completed route (pickup → current location) - Green line
    directionsService.route(
      {
        origin: pickup,
        destination: currentLocation,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        console.log('✓ Completed route:', status);
        if (status === 'OK' && result && completedRendererRef.current) {
          completedRendererRef.current.setDirections(result);
        } else {
          console.error('Completed route failed:', status);
        }
      }
    );

    // Request 2: Remaining route (current location → delivery) - Gray dashed line
    directionsService.route(
      {
        origin: currentLocation,
        destination: delivery,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        console.log('✓ Remaining route:', status);
        if (status === 'OK' && result && remainingRendererRef.current) {
          remainingRendererRef.current.setDirections(result);
        } else {
          console.error('Remaining route failed:', status);
        }
      }
    );

    return () => {
      if (completedRendererRef.current) {
        completedRendererRef.current.setMap(null);
      }
      if (remainingRendererRef.current) {
        remainingRendererRef.current.setMap(null);
      }
    };
  }, [map, pickup.lat, pickup.lng, currentLocation.lat, currentLocation.lng, delivery.lat, delivery.lng]);

  return null;
}

// Component to auto-zoom map when order is selected
function MapAutozoom({ selectedOrder }: { selectedOrder: TrackingOrder | null }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedOrder || !map) return;

    const bounds = new google.maps.LatLngBounds();
    
    // Add pickup point
    if (selectedOrder.pickUpAtGeo) {
      bounds.extend({ lat: selectedOrder.pickUpAtGeo[0], lng: selectedOrder.pickUpAtGeo[1] });
    }
    
    // Add delivery point
    if (selectedOrder.deliverToGeo) {
      bounds.extend({ lat: selectedOrder.deliverToGeo[0], lng: selectedOrder.deliverToGeo[1] });
    }
    
    // Add truck location
    if (selectedOrder.latestLocation) {
      bounds.extend({ lat: selectedOrder.latestLocation.lat, lng: selectedOrder.latestLocation.lng });
    }

    map.fitBounds(bounds, 50); // 50px padding
  }, [selectedOrder, map]);

  return null;
}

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
    if (!map || !window.google || !gpsData?.gpsHistory) {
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

interface TrackingOrder {
  id: number;
  shippingId: string;
  status: number;
  statusName: string;
  pickUpAt: string;
  deliverTo: string;
  pickUpAtGeo: number[];
  deliverToGeo: number[];
  eta: number | null;
  left: number | null;
  vehicleId: number | null;
  companyName: string;
  latestLocation: {
    lat: number;
    lng: number;
    speed: number;
    heading: number | null;
    city: string;
    state: string;
  } | null;
  vehicle: {
    id: number;
    vin: string;
    vehicleType: string;
    makeModel: string;
  } | null;
  gpsHistory?: Array<{
    lat: number;
    lng: number;
    city: string;
    state: string;
    speed: number;
    heading: number | null;
  }>;
}

const statusColors: Record<number, 'primary' | 'warning' | 'success' | 'danger' | 'neutral'> = {
  10: 'neutral',  // Pending - gray
  20: 'warning',  // Picked up - yellow
  30: 'primary',  // In transit to pickup - blue
  40: 'primary',  // In transit to delivery - blue
  70: 'success',  // Delivered - green
  80: 'danger',   // Cancelled - red
};

type SortField = 'shippingId' | 'status' | 'pickUpAt' | 'deliverTo' | 'eta' | 'left';
type SortDirection = 'asc' | 'desc';

export default function Tracking() {
  const [location] = useRouterLocation();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [selectedOrder, setSelectedOrder] = useState<TrackingOrder | null>(null);
  const [showInfoWindow, setShowInfoWindow] = useState(false);
  const [sortField, setSortField] = useState<SortField>('shippingId');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const autoSelectProcessedRef = useRef<number>(0);

  // Fetch active tracking orders
  const { data: orders = [], isLoading } = useQuery<TrackingOrder[]>({
    queryKey: ['/api/tracking/active'],
  });

  // Auto-select order when navigated from AI agent (via localStorage)
  useEffect(() => {
    if (orders.length === 0) return;

    const aiNavigationData = localStorage.getItem('aiNavigationData');
    if (aiNavigationData) {
      try {
        const { selectedOrderId, timestamp } = JSON.parse(aiNavigationData);
        
        // Only auto-select if navigation happened recently (within 3 seconds)
        const isRecent = Date.now() - timestamp < 3000;
        // Check if this is a new navigation (different timestamp from last processed)
        const isNewNavigation = autoSelectProcessedRef.current !== timestamp;
        
        if (isRecent && isNewNavigation) {
          console.log('[Tracking] Auto-selecting order from AI navigation:', selectedOrderId);
          
          const order = orders.find(o => o.shippingId === selectedOrderId);
          if (order) {
            setSelectedOrder(order);
            setViewMode('map');
            console.log('[Tracking] Order found and selected:', order.shippingId);
            // Store timestamp to detect new navigation requests
            autoSelectProcessedRef.current = timestamp;
          }
        }
        
        // Clear localStorage after processing (even if not recent or already processed)
        localStorage.removeItem('aiNavigationData');
      } catch (e) {
        console.error('[Tracking] Error parsing AI navigation data:', e);
        localStorage.removeItem('aiNavigationData');
      }
    }
  }, [orders, location]); // Add location to re-check when URL changes

  // Fetch selected order details (with GPS history)
  const { data: orderDetails } = useQuery<any>({
    queryKey: ['/api/tracking/orders', selectedOrder?.id],
    enabled: !!selectedOrder,
  });

  const mapCenter = selectedOrder?.latestLocation
    ? { lat: selectedOrder.latestLocation.lat, lng: selectedOrder.latestLocation.lng }
    : { lat: 39.8283, lng: -98.5795 }; // Center of USA

  const handleMarkerClick = (order: TrackingOrder) => {
    setSelectedOrder(order);
    setShowInfoWindow(true);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Calculate route progress
  const calculateProgress = (order: TrackingOrder) => {
    if (!order.latestLocation || !order.pickUpAtGeo || !order.deliverToGeo) return 0;
    
    const gpsHistory = orderDetails?.gpsHistory || [];
    if (gpsHistory.length === 0) return 0;
    
    // Simple progress based on current position relative to total route
    const totalPoints = gpsHistory.length;
    const currentIndex = gpsHistory.findIndex((loc: any) => 
      loc.lat === order.latestLocation!.lat && loc.lng === order.latestLocation!.lng
    );
    
    return currentIndex >= 0 ? (currentIndex / totalPoints) * 100 : 0;
  };


  // Sorted orders for list view
  const sortedOrders = useMemo(() => {
    if (!orders) return [];
    
    const sorted = [...orders].sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      
      // Handle null values
      if (aVal === null) return 1;
      if (bVal === null) return -1;
      
      // Compare values
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    
    return sorted;
  }, [orders, sortField, sortDirection]);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'row', gap: 2 }}>
      {/* Main Map/List Area */}
      <Box sx={{ flex: selectedOrder ? 0.5 : 1, display: 'flex', flexDirection: 'column', transition: 'all 0.3s' }}>
        <Sheet
          variant="outlined"
          sx={{
            flex: 1,
            borderRadius: 'md',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* Toggle Button - Inside Map Frame */}
          <Box
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              zIndex: 1000,
              display: 'flex',
              gap: 1,
              bgcolor: 'background.surface',
              borderRadius: 'md',
              boxShadow: 'md',
              p: 0.5,
            }}
          >
            <Tooltip title="Map View" placement="bottom">
              <IconButton
                size="sm"
                variant={viewMode === 'map' ? 'solid' : 'plain'}
                color={viewMode === 'map' ? 'primary' : 'neutral'}
                onClick={() => setViewMode('map')}
                data-testid="button-map-view"
              >
                <MapIcon size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="List View" placement="bottom">
              <IconButton
                size="sm"
                variant={viewMode === 'list' ? 'solid' : 'plain'}
                color={viewMode === 'list' ? 'primary' : 'neutral'}
                onClick={() => setViewMode('list')}
                data-testid="button-list-view"
              >
                <ListIcon size={18} />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Map View */}
          {viewMode === 'map' && (
            <>
              {!apiKey ? (
                <Box
                  sx={{
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    p: 4,
                  }}
                >
                  <Typography level="body-md" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                    Google Maps API key not configured
                    <br />
                    <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
                      Add VITE_GOOGLE_MAPS_API_KEY to environment variables
                    </Typography>
                  </Typography>
                </Box>
              ) : (
                <APIProvider apiKey={apiKey}>
                  <Map
                    defaultCenter={mapCenter}
                    defaultZoom={selectedOrder ? 8 : 4}
                    mapId="tracking-map"
                    style={{ width: '100%', height: '100%' }}
                    gestureHandling="greedy"
                    disableDefaultUI={false}
                  >
                    {/* Auto-zoom component */}
                    <MapAutozoom selectedOrder={selectedOrder} />
                    {/* Show all active orders with truck icon markers (AdvancedMarker with rotation) */}
                    {orders.map((order) => {
                      if (!order.latestLocation || !order.deliverToGeo) return null;

                      // Calculate heading from current position to delivery location
                      const rotation = calculateHeading(
                        order.latestLocation.lat,
                        order.latestLocation.lng,
                        order.deliverToGeo[0], // delivery latitude
                        order.deliverToGeo[1]  // delivery longitude
                      );

                      return (
                        <AdvancedMarker
                          key={order.id}
                          position={{
                            lat: order.latestLocation.lat,
                            lng: order.latestLocation.lng,
                          }}
                          title={order.shippingId}
                          onClick={() => handleMarkerClick(order)}
                          style={{
                            transform: `rotate(${rotation}deg)`,
                            transformOrigin: 'center',
                          }}
                        >
                          <img
                            src={truckIcon}
                            alt="Truck"
                            style={{
                              width: '48px',
                              height: '32px',
                              objectFit: 'contain',
                              pointerEvents: 'none',
                            }}
                            data-testid={`truck-marker-${order.id}`}
                          />
                        </AdvancedMarker>
                      );
                    })}

                    {/* Show pickup point for selected order - Green P */}
                    {selectedOrder && selectedOrder.pickUpAtGeo && (
                      <Marker
                        position={{
                          lat: selectedOrder.pickUpAtGeo[0],
                          lng: selectedOrder.pickUpAtGeo[1],
                        }}
                        title="Pickup Location"
                        icon={{
                          path: google.maps.SymbolPath.CIRCLE,
                          scale: 12,
                          fillColor: '#4CAF50',
                          fillOpacity: 1,
                          strokeColor: '#ffffff',
                          strokeWeight: 2,
                        }}
                        label={{
                          text: 'P',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                        }}
                      />
                    )}

                    {/* Show delivery point for selected order - Red D */}
                    {selectedOrder && selectedOrder.deliverToGeo && (
                      <Marker
                        position={{
                          lat: selectedOrder.deliverToGeo[0],
                          lng: selectedOrder.deliverToGeo[1],
                        }}
                        title="Delivery Location"
                        icon={{
                          path: google.maps.SymbolPath.CIRCLE,
                          scale: 12,
                          fillColor: '#F44336',
                          fillOpacity: 1,
                          strokeColor: '#ffffff',
                          strokeWeight: 2,
                        }}
                        label={{
                          text: 'D',
                          color: '#ffffff',
                          fontSize: '14px',
                          fontWeight: 'bold',
                        }}
                      />
                    )}

                    {/* Realistic route visualization using Google Directions API */}
                    {selectedOrder && selectedOrder.latestLocation && selectedOrder.pickUpAtGeo && selectedOrder.deliverToGeo && (
                      <RealisticRoute
                        pickup={{ lat: selectedOrder.pickUpAtGeo[0], lng: selectedOrder.pickUpAtGeo[1] }}
                        currentLocation={{ lat: selectedOrder.latestLocation.lat, lng: selectedOrder.latestLocation.lng }}
                        delivery={{ lat: selectedOrder.deliverToGeo[0], lng: selectedOrder.deliverToGeo[1] }}
                      />
                    )}

                    {/* GPS History - Actual traveled path (blue line) */}
                    {selectedOrder && (
                      <GPSHistoryPolyline orderId={selectedOrder.id} />
                    )}
                  </Map>
                </APIProvider>
              )}
            </>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <Box sx={{ height: '100%', overflow: 'auto', p: 3 }}>
              {isLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : orders.length === 0 ? (
                <Box sx={{ p: 4, textAlign: 'center' }}>
                  <Typography level="body-md" sx={{ color: 'text.secondary' }}>
                    No active deliveries
                  </Typography>
                </Box>
              ) : (
                <Sheet variant="outlined" sx={{ borderRadius: 'md', overflow: 'hidden' }}>
                  <Table
                    stickyHeader
                    hoverRow
                    sx={{
                      '& thead th': {
                        bgcolor: 'background.surface',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        userSelect: 'none',
                        '&:hover': {
                          bgcolor: 'background.level1',
                        },
                      },
                    }}
                  >
                    <thead>
                      <tr>
                        <th style={{ width: '15%' }} onClick={() => handleSort('shippingId')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            Order ID
                            {sortField === 'shippingId' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                        <th style={{ width: '12%' }} onClick={() => handleSort('status')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            Status
                            {sortField === 'status' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                        <th style={{ width: '20%' }} onClick={() => handleSort('pickUpAt')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            From
                            {sortField === 'pickUpAt' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                        <th style={{ width: '20%' }} onClick={() => handleSort('deliverTo')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            To
                            {sortField === 'deliverTo' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                        <th style={{ width: '15%' }}>Current Location</th>
                        <th style={{ width: '10%' }} onClick={() => handleSort('eta')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            ETA
                            {sortField === 'eta' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                        <th style={{ width: '8%' }} onClick={() => handleSort('left')}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            Distance
                            {sortField === 'left' && <ArrowUpDown size={14} />}
                          </Box>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedOrders.map((order) => (
                        <tr
                          key={order.id}
                          onClick={() => {
                            setSelectedOrder(order);
                            setViewMode('map');
                          }}
                          style={{ cursor: 'pointer' }}
                          data-testid={`row-tracking-order-${order.id}`}
                        >
                          <td>
                            <Typography level="body-sm" fontWeight="lg" data-testid={`text-shipping-id-${order.id}`}>
                              {order.shippingId}
                            </Typography>
                          </td>
                          <td>
                            <Chip
                              size="sm"
                              color={statusColors[order.status]}
                              data-testid={`chip-status-${order.id}`}
                            >
                              {order.statusName}
                            </Chip>
                          </td>
                          <td>
                            <Typography level="body-xs">{order.pickUpAt}</Typography>
                          </td>
                          <td>
                            <Typography level="body-xs">{order.deliverTo}</Typography>
                          </td>
                          <td>
                            {order.latestLocation ? (
                              <Typography level="body-xs">
                                {order.latestLocation.city}, {order.latestLocation.state}
                                {order.latestLocation.speed > 0 && (
                                  <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                    {Math.round(order.latestLocation.speed)} mph
                                  </Typography>
                                )}
                              </Typography>
                            ) : (
                              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                -
                              </Typography>
                            )}
                          </td>
                          <td>
                            {order.eta ? (
                              <Typography level="body-xs">
                                {Math.floor(order.eta / 60)}h {order.eta % 60}m
                              </Typography>
                            ) : (
                              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                -
                              </Typography>
                            )}
                          </td>
                          <td>
                            {order.left ? (
                              <Typography level="body-xs">{order.left.toFixed(0)} mi</Typography>
                            ) : (
                              <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                                -
                              </Typography>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Sheet>
              )}
            </Box>
          )}
        </Sheet>
      </Box>

      {/* Route Detail Card - Opens to the right of map */}
      {selectedOrder && (
        <Box sx={{ flex: 0.5, display: 'flex', flexDirection: 'column' }}>
          <Card
            variant="outlined"
            sx={{
              flex: 1,
              borderRadius: 'md',
              overflow: 'auto',
            }}
          >
            <CardContent>
              {/* Header with close button */}
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                <Typography level="title-lg" fontWeight="bold">
                  Route Details
                </Typography>
                <IconButton
                  size="sm"
                  variant="plain"
                  color="neutral"
                  onClick={() => setSelectedOrder(null)}
                  data-testid="button-close-route-detail"
                >
                  <X size={18} />
                </IconButton>
              </Stack>

              {/* Truck GIF */}
              <Box sx={{ mb: 2, borderRadius: 'md', overflow: 'hidden', bgcolor: 'background.level1' }}>
                <img
                  src={truckGif}
                  alt="Truck"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>

              {/* Shipping ID */}
              <Typography level="title-md" fontWeight="bold" sx={{ mb: 1 }}>
                {selectedOrder.shippingId}
              </Typography>

              {/* Status Badge */}
              <Chip
                size="sm"
                color={statusColors[selectedOrder.status]}
                sx={{ mb: 2 }}
              >
                {selectedOrder.statusName}
              </Chip>

              <Divider sx={{ my: 2 }} />

              {/* Route Information */}
              <Typography level="title-sm" fontWeight="bold" sx={{ mb: 1.5 }}>
                Route Information
              </Typography>

              <Stack spacing={1.5}>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <MapPin size={16} style={{ marginTop: 2, color: '#4CAF50' }} />
                    <Box>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Pickup
                      </Typography>
                      <Typography level="body-sm" fontWeight="lg">
                        {selectedOrder.pickUpAt}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>

                <Box>
                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <MapPin size={16} style={{ marginTop: 2, color: '#F44336' }} />
                    <Box>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Delivery
                      </Typography>
                      <Typography level="body-sm" fontWeight="lg">
                        {selectedOrder.deliverTo}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>

                {selectedOrder.latestLocation && (
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <Navigation size={16} style={{ marginTop: 2, color: '#2196F3' }} />
                      <Box>
                        <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                          Current Location
                        </Typography>
                        <Typography level="body-sm" fontWeight="lg">
                          {selectedOrder.latestLocation.city}, {selectedOrder.latestLocation.state}
                        </Typography>
                        {selectedOrder.latestLocation.speed > 0 && (
                          <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                            Speed: {Math.round(selectedOrder.latestLocation.speed)} mph
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </Box>
                )}
              </Stack>

              <Divider sx={{ my: 2 }} />

              {/* Delivery Status */}
              <Typography level="title-sm" fontWeight="bold" sx={{ mb: 1.5 }}>
                Delivery Status
              </Typography>

              <Grid container spacing={2}>
                {selectedOrder.eta && (
                  <Grid xs={6}>
                    <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'background.level1', borderRadius: 'md' }}>
                      <Clock size={20} style={{ marginBottom: 4, color: '#2196F3' }} />
                      <Typography level="title-lg" fontWeight="bold" sx={{ color: 'primary.500' }}>
                        {Math.floor(selectedOrder.eta / 60)}h {selectedOrder.eta % 60}m
                      </Typography>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        ETA Remaining
                      </Typography>
                    </Box>
                  </Grid>
                )}

                {selectedOrder.left !== null && (
                  <Grid xs={6}>
                    <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'background.level1', borderRadius: 'md' }}>
                      <Navigation size={20} style={{ marginBottom: 4, color: '#FF9800' }} />
                      <Typography level="title-lg" fontWeight="bold" sx={{ color: 'warning.500' }}>
                        {selectedOrder.left.toFixed(0)} mi
                      </Typography>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Distance Left
                      </Typography>
                    </Box>
                  </Grid>
                )}
              </Grid>

              {orderDetails?.gpsHistory && (
                <Box sx={{ mt: 2 }}>
                  <Box sx={{ p: 1.5, bgcolor: 'background.level1', borderRadius: 'md' }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                      Route Progress
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ flex: 1, height: 8, bgcolor: 'background.level2', borderRadius: 'sm', overflow: 'hidden' }}>
                        <Box sx={{ 
                          width: `${calculateProgress(selectedOrder)}%`, 
                          height: '100%', 
                          bgcolor: 'primary.500',
                          transition: 'width 0.3s'
                        }} />
                      </Box>
                      <Typography level="body-sm" fontWeight="bold">
                        {calculateProgress(selectedOrder).toFixed(0)}%
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              {/* Vehicle & Company Info */}
              <Typography level="title-sm" fontWeight="bold" sx={{ mb: 1.5 }}>
                Vehicle & Company
              </Typography>

              <Stack spacing={1.5}>
                {selectedOrder.vehicle && (
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="flex-start">
                      <Truck size={16} style={{ marginTop: 2 }} />
                      <Box>
                        <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                          Vehicle
                        </Typography>
                        <Typography level="body-sm" fontWeight="lg">
                          {selectedOrder.vehicle.makeModel}
                        </Typography>
                        <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                          VIN: {selectedOrder.vehicle.vin}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                )}

                <Box>
                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <Package size={16} style={{ marginTop: 2 }} />
                    <Box>
                      <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                        Carrier
                      </Typography>
                      <Typography level="body-sm" fontWeight="lg">
                        {selectedOrder.companyName}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
}
