import { Box, Typography, Chip, Stack } from '@mui/joy';
import { APIProvider, Map, useMap } from '@vis.gl/react-google-maps';
import { useEffect, useRef } from 'react';
import { Vehicle } from '@shared/schema';

interface FleetMapProps {
  vehicles: Vehicle[];
  selectedVehicle?: Vehicle | null;
  onVehicleClick?: (vehicle: Vehicle) => void;
}

function VehicleCircles({ vehicles, onVehicleClick, selectedVehicleId }: { 
  vehicles: Vehicle[], 
  onVehicleClick?: (vehicle: Vehicle) => void,
  selectedVehicleId?: number | null
}) {
  const map = useMap();
  const circlesRef = useRef<google.maps.Circle[]>([]);

  useEffect(() => {
    if (!map) return;

    circlesRef.current.forEach(circle => circle.setMap(null));
    circlesRef.current = [];

    vehicles.forEach((vehicle) => {
      const isSelected = selectedVehicleId === vehicle.id;
      const circle = new google.maps.Circle({
        strokeColor: getCircleColor(vehicle.status ?? 'available'),
        strokeOpacity: isSelected ? 1 : 0.8,
        strokeWeight: isSelected ? 4 : 2,
        fillColor: getCircleColor(vehicle.status ?? 'available'),
        fillOpacity: isSelected ? 0.8 : 0.6,
        map,
        center: { lat: vehicle.lat, lng: vehicle.lng },
        radius: isSelected ? 10000 : 8000,
        clickable: true,
      });

      circle.addListener('click', () => {
        if (onVehicleClick) {
          onVehicleClick(vehicle);
        }
      });

      circlesRef.current.push(circle);
    });

    return () => {
      circlesRef.current.forEach(circle => circle.setMap(null));
      circlesRef.current = [];
    };
  }, [map, vehicles, onVehicleClick, selectedVehicleId]);

  return null;
}

function getCircleColor(status: string): string {
  const s = status.toLowerCase();
  switch (s) {
    case 'available':
      return '#22c55e';
    case 'in_service':
      return '#2196f3';
    case 'busy':
      return '#fbbf24';
    case 'out_of_service':
      return '#ef4444';
    default:
      return '#9e9e9e';
  }
}

export default function FleetMap({ vehicles, selectedVehicle, onVehicleClick }: FleetMapProps) {
  const defaultCenter = { lat: 39.8283, lng: -98.5795 };
  const defaultZoom = 4;

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }} data-testid="error-no-api-key">
        <Typography level="body-sm" sx={{ color: 'danger.500' }}>
          Google Maps API key not configured. Please add VITE_GOOGLE_MAPS_API_KEY to your environment.
        </Typography>
      </Box>
    );
  }

  const statusCounts = {
    available: vehicles.filter(v => (v.status ?? 'available').toLowerCase() === 'available').length,
    in_service: vehicles.filter(v => (v.status ?? 'available').toLowerCase() === 'in_service').length,
    busy: vehicles.filter(v => (v.status ?? 'available').toLowerCase() === 'busy').length,
    out_of_service: vehicles.filter(v => (v.status ?? 'available').toLowerCase() === 'out_of_service').length,
  };

  return (
    <APIProvider apiKey={apiKey}>
      <Box sx={{ height: '100%', width: '100%', borderRadius: 'sm', overflow: 'hidden' }}>
        <Map
          defaultCenter={defaultCenter}
          defaultZoom={defaultZoom}
          mapId="fleet-map"
          data-testid="map-fleet"
        >
          <VehicleCircles 
            vehicles={vehicles} 
            onVehicleClick={onVehicleClick}
            selectedVehicleId={selectedVehicle?.id}
          />
        </Map>
      </Box>

      <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }} data-testid="legend-status">
        <Typography level="body-sm" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          Legend:
        </Typography>
        <Chip 
          size="sm" 
          color="success" 
          data-testid="legend-available"
          sx={{ 
            bgcolor: '#22c55e',
            color: 'white',
            '&:hover': { bgcolor: '#16a34a' }
          }}
        >
          Available ({statusCounts.available})
        </Chip>
        <Chip 
          size="sm" 
          color="primary" 
          data-testid="legend-in-service"
          sx={{ 
            bgcolor: '#2196f3',
            color: 'white',
            '&:hover': { bgcolor: '#1976d2' }
          }}
        >
          In Service ({statusCounts.in_service})
        </Chip>
        <Chip 
          size="sm" 
          color="warning" 
          data-testid="legend-busy"
          sx={{ 
            bgcolor: '#fbbf24',
            color: '#000',
            '&:hover': { bgcolor: '#f59e0b' }
          }}
        >
          Busy ({statusCounts.busy})
        </Chip>
        <Chip 
          size="sm" 
          color="danger" 
          data-testid="legend-out-of-service"
          sx={{ 
            bgcolor: '#ef4444',
            color: 'white',
            '&:hover': { bgcolor: '#dc2626' }
          }}
        >
          Out of Service ({statusCounts.out_of_service})
        </Chip>
      </Stack>
    </APIProvider>
  );
}
