import { Box, Typography } from '@mui/joy';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import MainCard from '@/components/common/MainCard';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import FleetMap from '@/components/features/FleetMap';
import VehicleDetailPanel from '@/components/features/VehicleDetailPanel';
import { Vehicle } from '@shared/schema';

export default function Carriers() {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  
  const { 
    data: vehiclesData, 
    isLoading: vehiclesLoading,
    isError: vehiclesError 
  } = useQuery<{ vehicles: Vehicle[] }>({
    queryKey: ['/api/vehicles'],
  });

  const vehicles = vehiclesData?.vehicles || [];

  return (
    <Box>
      <MainCard title="Live Vehicle Locations" border boxShadow>
        {vehiclesLoading ? (
          <Box data-testid="loading-vehicles">
            <LoadingSpinner variant="skeleton" />
          </Box>
        ) : vehiclesError ? (
          <Box sx={{ textAlign: 'center', py: 4 }} data-testid="error-vehicles">
            <Typography level="body-sm" sx={{ color: 'danger.500' }}>
              Failed to load vehicles. Please try again.
            </Typography>
          </Box>
        ) : vehicles.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }} data-testid="empty-vehicles">
            <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
              No vehicles found
            </Typography>
          </Box>
        ) : (
          <Box 
            sx={{ 
              display: 'flex', 
              gap: 0,
              height: 600,
              position: 'relative',
            }}
          >
            <Box 
              sx={{ 
                flex: selectedVehicle ? '0 0 50%' : '1',
                transition: 'flex 0.3s ease-in-out',
                minWidth: 0,
              }}
            >
              <FleetMap 
                vehicles={vehicles}
                selectedVehicle={selectedVehicle}
                onVehicleClick={setSelectedVehicle}
              />
            </Box>
            
            {selectedVehicle && (
              <Box
                sx={{
                  flex: '0 0 50%',
                  borderLeft: '1px solid',
                  borderColor: 'divider',
                  overflow: 'hidden',
                  animation: 'slideIn 0.3s ease-out',
                  '@keyframes slideIn': {
                    from: {
                      transform: 'translateX(100%)',
                      opacity: 0,
                    },
                    to: {
                      transform: 'translateX(0)',
                      opacity: 1,
                    },
                  },
                }}
              >
                <VehicleDetailPanel
                  vehicle={selectedVehicle}
                  onClose={() => setSelectedVehicle(null)}
                />
              </Box>
            )}
          </Box>
        )}
      </MainCard>
    </Box>
  );
}
