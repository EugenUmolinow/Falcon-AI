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
  Input,
  Checkbox,
  IconButton,
} from '@mui/joy';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import ChatRoundedIcon from '@mui/icons-material/ChatRounded';
import StickyNote2RoundedIcon from '@mui/icons-material/StickyNote2Rounded';
import { useQuery } from '@tanstack/react-query';
import type { Offer } from '@shared/schema';

// Import vehicle type images
import vanImage from '@assets/VAN_1764331130580.png';
import boxImage from '@assets/Box_1764331130579.png';
import pickupImage from '@assets/Pickup_1764331130580.png';
import straightImage from '@assets/Small Straight_1764331130580.png';

interface VehicleSelectorProps {
  offer: Offer;
  selectedVehicleIds: number[];
  onVehicleChange: (vehicleIds: number[]) => void;
  finalSelectedVehicleId: number | null;
  onFinalSelectedVehicleChange: (vehicleId: number | null) => void;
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
  distance?: number;
  driver?: {
    id: number;
    firstName: string;
    lastName: string;
  } | null;
  unitId?: number; // Unit ID for display
  unitNumber?: string; // Unit# associated with this vehicle
  unitNotes?: string; // Notes from Units table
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

/**
 * Get vehicle image based on vehicle type
 */
function getVehicleImage(vehicleType: string): string {
  const type = vehicleType.toLowerCase();
  if (type.includes('cargo_van') || type.includes('van')) return vanImage;
  if (type.includes('box')) return boxImage;
  if (type.includes('pickup')) return pickupImage;
  if (type.includes('straight')) return straightImage;
  return vanImage; // Default to van image
}

export default function VehicleSelector({
  offer,
  selectedVehicleIds,
  onVehicleChange,
  finalSelectedVehicleId,
  onFinalSelectedVehicleChange,
}: VehicleSelectorProps) {
  // Smart filtering based on offer requirements
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('available');
  const [distanceFilter, setDistanceFilter] = useState<number>(200); // Default 200 miles
  const [searchQuery, setSearchQuery] = useState<string>(''); // Search query for filtering

  // Reset filters when offer changes (CRITICAL: ensure filters match current offer)
  useEffect(() => {
    // Auto-match vehicle type from offer
    if (offer.vehicleRequired) {
      const normalized = offer.vehicleRequired.toLowerCase().replace(/\s+/g, '_');
      setVehicleTypeFilter(normalized);
    } else {
      setVehicleTypeFilter('all');
    }
    
    // Reset other filters to defaults
    setStatusFilter('available');
    setDistanceFilter(200);
  }, [offer.id, offer.vehicleRequired]);

  // Fetch available vehicles
  const { data: vehiclesData, isLoading: vehiclesLoading } = useQuery<{ vehicles: Vehicle[] }>({
    queryKey: ['/api/vehicles'],
  });

  const vehicles: Vehicle[] = vehiclesData?.vehicles || [];

  // Calculate distances, filter, and sort vehicles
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
      // If search query is active, prioritize search and ignore strict filters
      const hasSearchQuery = searchQuery.trim() !== '';
      
      // Filter by search query first
      if (hasSearchQuery) {
        const query = searchQuery.toLowerCase();
        const searchableText = [
          vehicle.makeModel,
          vehicle.vin,
          vehicle.company,
          vehicle.vehicleType,
          vehicle.location,
          vehicle.unitNumber, // ✅ Added Unit# to search
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        
        if (!searchableText.includes(query)) {
          return false;
        }
        // When searching, ignore status and distance filters
        // Only apply vehicle type filter if it's not 'all'
        if (vehicleTypeFilter !== 'all' && vehicle.vehicleType !== vehicleTypeFilter) {
          return false;
        }
        return true;
      }
      
      // Normal filtering when no search query
      // Filter by status
      if (statusFilter !== 'all' && vehicle.status !== statusFilter) {
        return false;
      }
      // Filter by vehicle type
      if (vehicleTypeFilter !== 'all' && vehicle.vehicleType !== vehicleTypeFilter) {
        return false;
      }
      // Filter by distance
      if (vehicle.distance > distanceFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.distance - b.distance); // Sort by distance (nearest first)

  // Auto-select nearest vehicles when list updates (select top 3 by default as candidates)
  useEffect(() => {
    if (selectedVehicleIds.length === 0 && processedVehicles.length > 0) {
      // Auto-select top 3 nearest vehicles as candidates
      const topVehicles = processedVehicles.slice(0, Math.min(3, processedVehicles.length));
      const topVehicleIds = topVehicles.map(v => v.id);
      onVehicleChange(topVehicleIds);
      // Auto-select first vehicle as final selected
      if (topVehicleIds.length > 0) {
        onFinalSelectedVehicleChange(topVehicleIds[0]);
      }
    }
  }, [processedVehicles.length, selectedVehicleIds.length, onVehicleChange, onFinalSelectedVehicleChange]);

  return (
    <Box>
      <Typography level="title-sm" sx={{ mb: 1.5 }}>
        Assign Vehicle
      </Typography>

      <Stack spacing={2}>
        {/* Distance Filter */}
        <FormControl>
          <FormLabel>
            <Typography level="body-xs">Max Distance from Pickup</Typography>
          </FormLabel>
          <Select
            value={distanceFilter}
            onChange={(_, value) => setDistanceFilter(value || 200)}
            data-testid="select-distance-filter"
          >
            <Option value={50}>50 miles</Option>
            <Option value={100}>100 miles</Option>
            <Option value={200}>200 miles</Option>
            <Option value={500}>500 miles</Option>
            <Option value={1000}>1000 miles</Option>
          </Select>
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

        {/* Search Input */}
        <FormControl>
          <FormLabel>
            <Typography level="body-xs">Search Vehicles</Typography>
          </FormLabel>
          <Input
            placeholder="Search by VIN, make/model, company..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            startDecorator={<SearchRoundedIcon />}
            endDecorator={
              searchQuery && (
                <CloseRoundedIcon
                  sx={{ cursor: 'pointer', fontSize: 16 }}
                  onClick={() => setSearchQuery('')}
                />
              )
            }
            data-testid="input-search-vehicles"
          />
        </FormControl>

        {/* Vehicle Selection - Multi-Select */}
        <FormControl>
          <FormLabel>
            <Stack direction="row" spacing={1} alignItems="center">
              <LocalShippingRoundedIcon sx={{ fontSize: 16 }} />
              <Typography level="body-xs">
                Available Vehicles ({processedVehicles.length} {searchQuery ? 'found' : 'available'})
              </Typography>
            </Stack>
          </FormLabel>
          {vehiclesLoading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
              <CircularProgress size="sm" />
              <Typography level="body-xs">Loading vehicles...</Typography>
            </Box>
          ) : processedVehicles.length === 0 ? (
            <Box sx={{ p: 1, bgcolor: 'background.level1', borderRadius: 'sm' }}>
              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                {searchQuery 
                  ? `No vehicles found matching "${searchQuery}"`
                  : `No vehicles found within ${distanceFilter} miles`}
              </Typography>
            </Box>
          ) : (
            <Select
              multiple
              placeholder="Select vehicles to assign"
              value={selectedVehicleIds}
              onChange={(_, value) => onVehicleChange(value as number[])}
              data-testid="select-vehicles-multi"
              slotProps={{
                listbox: {
                  sx: {
                    maxHeight: '300px',
                  },
                },
              }}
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
          
          {/* Candidate Vehicles - Detailed Cards with Checkbox Selection */}
          {selectedVehicleIds.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                Candidate Vehicles ({selectedVehicleIds.length}) - Select one for bid:
              </Typography>
              <Stack spacing={1}>
                {selectedVehicleIds.map((vehicleId) => {
                  const vehicle = processedVehicles.find((v) => v.id === vehicleId);
                  if (!vehicle) return null;
                  
                  const isSelected = finalSelectedVehicleId === vehicle.id;
                  
                  return (
                    <Box 
                      key={vehicle.id} 
                      onClick={() => onFinalSelectedVehicleChange(vehicle.id)}
                      sx={{ 
                        p: 1.5, 
                        bgcolor: isSelected ? 'primary.softBg' : '#FFFFFF', 
                        borderRadius: 'sm',
                        border: '2px solid',
                        borderColor: isSelected ? 'primary.solidBg' : 'divider',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        position: 'relative',
                        '&:hover': {
                          borderColor: isSelected ? 'primary.solidBg' : 'neutral.outlinedBorder',
                          bgcolor: isSelected ? 'primary.softBg' : 'background.level1',
                        }
                      }}
                      data-testid={`card-candidate-vehicle-${vehicle.id}`}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="flex-start">
                        {/* Checkbox for final selection */}
                        <Checkbox
                          checked={isSelected}
                          onChange={() => onFinalSelectedVehicleChange(vehicle.id)}
                          onClick={(e) => e.stopPropagation()} // Prevent double-triggering
                          sx={{ mt: 0.5 }}
                          data-testid={`checkbox-select-vehicle-${vehicle.id}`}
                        />
                        
                        {/* Vehicle Image */}
                        <Box
                          component="img"
                          src={getVehicleImage(vehicle.vehicleType)}
                          alt={vehicle.vehicleType}
                          sx={{ 
                            width: 40, 
                            height: 40, 
                            objectFit: 'contain',
                            flexShrink: 0
                          }}
                        />
                        
                        {/* Vehicle Details */}
                        <Stack spacing={0.5} sx={{ flex: 1 }}>
                          {/* Unit Number + Vehicle Name */}
                          <Typography level="body-xs" sx={{ fontWeight: 600 }}>
                            {vehicle.unitNumber && <span style={{ color: '#1976d2' }}>({vehicle.unitNumber}) </span>}
                            {vehicle.makeModel || vehicle.vehicleType} - {vehicle.vehicleType}
                          </Typography>
                          
                          {/* Driver Name */}
                          {vehicle.driver ? (
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <PersonRoundedIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                              <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                                {vehicle.driver.firstName} {vehicle.driver.lastName}
                              </Typography>
                            </Stack>
                          ) : (
                            <Typography level="body-xs" sx={{ color: 'text.tertiary', fontStyle: 'italic' }}>
                              No driver assigned
                            </Typography>
                          )}
                          
                          {/* Unit Notes */}
                          {vehicle.unitNotes && (
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <StickyNote2RoundedIcon sx={{ fontSize: 12, color: 'warning.500' }} />
                              <Typography level="body-xs" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                                {vehicle.unitNotes}
                              </Typography>
                            </Stack>
                          )}
                          
                          {/* Shortened distance */}
                          {vehicle.distance !== undefined && vehicle.distance > 0 && (
                            <Typography level="body-xs" sx={{ color: 'text.secondary' }}>
                              From Pickup - {vehicle.distance.toFixed(1)}
                            </Typography>
                          )}
                        </Stack>
                        
                        {/* Action buttons */}
                        <Stack spacing={0.5}>
                          {/* Message driver button */}
                          {vehicle.driver && (
                            <IconButton
                              size="sm"
                              variant="soft"
                              color="primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(`/drivers/${vehicle.driver!.id}?tab=messages`, '_blank');
                              }}
                              data-testid={`button-message-driver-${vehicle.id}`}
                              title={`Message ${vehicle.driver.firstName}`}
                            >
                              <ChatRoundedIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          )}
                          
                          {/* Remove candidate button */}
                          <IconButton
                            size="sm"
                            variant="plain"
                            color="neutral"
                            onClick={(e) => {
                              e.stopPropagation();
                              const newSelectedIds = selectedVehicleIds.filter(id => id !== vehicleId);
                              onVehicleChange(newSelectedIds);
                              if (finalSelectedVehicleId === vehicleId) {
                                onFinalSelectedVehicleChange(newSelectedIds.length > 0 ? newSelectedIds[0] : null);
                              }
                            }}
                            data-testid={`button-remove-candidate-${vehicle.id}`}
                          >
                            <CloseRoundedIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          )}
        </FormControl>
      </Stack>
    </Box>
  );
}
