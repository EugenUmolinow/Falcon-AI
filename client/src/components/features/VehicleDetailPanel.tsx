import { Box, Typography, Chip, Stack, IconButton, Divider } from '@mui/joy';
import { X, Truck, MapPin, Gauge, Calendar, Package, Ruler } from 'lucide-react';
import { Vehicle } from '@shared/schema';
import truckImage from '@assets/A_white_truck_202510241318_1761294343330.gif';

interface VehicleDetailPanelProps {
  vehicle: Vehicle | null;
  onClose: () => void;
}

export default function VehicleDetailPanel({ vehicle, onClose }: VehicleDetailPanelProps) {
  if (!vehicle) return null;

  const getStatusColor = (status: string | null) => {
    if (!status) return 'neutral';
    const s = status.toLowerCase();
    switch (s) {
      case 'available':
        return 'success';
      case 'in_service':
        return 'primary';
      case 'busy':
        return 'warning';
      case 'out_of_service':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  const getStatusLabel = (status: string | null) => {
    if (!status) return 'Unknown';
    const s = status.toLowerCase();
    switch (s) {
      case 'in_service':
        return 'In Service';
      case 'out_of_service':
        return 'Out of Service';
      case 'busy':
        return 'Busy';
      case 'available':
        return 'Available';
      default:
        return status;
    }
  };

  const formatVehicleType = (type: string) => {
    return type.toUpperCase().replace(/_/g, ' ');
  };

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        bgcolor: 'background.surface',
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}
      data-testid="vehicle-detail-panel"
    >
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography level="h4" sx={{ fontWeight: 600 }}>
            Vehicle Details
          </Typography>
          <IconButton
            variant="plain"
            color="neutral"
            onClick={onClose}
            data-testid="button-close-panel"
          >
            <X size={20} />
          </IconButton>
        </Stack>
      </Box>

      <Box sx={{ p: 3, flex: 1 }}>
        <Stack spacing={3}>
          <Box
            sx={{
              width: '100%',
              aspectRatio: '16/9',
              borderRadius: 'md',
              overflow: 'hidden',
              bgcolor: 'background.level1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            data-testid="vehicle-image"
          >
            <img
              src={truckImage}
              alt="Truck"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </Box>

          <Box>
            <Typography level="h3" sx={{ fontWeight: 700, mb: 1 }}>
              {vehicle.makeModel || 'Unknown Model'}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Chip size="sm" color={getStatusColor(vehicle.status)}>
                {getStatusLabel(vehicle.status)}
              </Chip>
              {vehicle.year && (
                <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                  {vehicle.year}
                </Typography>
              )}
            </Stack>
            <Typography level="body-sm" sx={{ color: 'text.tertiary' }}>
              {vehicle.company}
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography level="title-md" sx={{ fontWeight: 600, mb: 2 }}>
              Technical Specifications
            </Typography>
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} alignItems="flex-start">
                <Box
                  sx={{
                    minWidth: 40,
                    height: 40,
                    borderRadius: 'sm',
                    bgcolor: 'primary.softBg',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Truck size={20} color="var(--joy-palette-primary-500)" />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Vehicle Type
                  </Typography>
                  <Typography level="body-md" sx={{ fontWeight: 500 }} data-testid="text-vehicle-type">
                    {formatVehicleType(vehicle.vehicleType)}
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={2} alignItems="flex-start">
                <Box
                  sx={{
                    minWidth: 40,
                    height: 40,
                    borderRadius: 'sm',
                    bgcolor: 'success.softBg',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Package size={20} color="var(--joy-palette-success-500)" />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Payload Capacity
                  </Typography>
                  <Typography level="body-md" sx={{ fontWeight: 500 }} data-testid="text-payload">
                    {vehicle.payloadLbs ? `${vehicle.payloadLbs.toLocaleString()} lbs` : 'N/A'}
                  </Typography>
                </Box>
              </Stack>

              {vehicle.size && (
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <Box
                    sx={{
                      minWidth: 40,
                      height: 40,
                      borderRadius: 'sm',
                      bgcolor: 'warning.softBg',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ruler size={20} color="var(--joy-palette-warning-500)" />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                      Dimensions
                    </Typography>
                    <Typography level="body-md" sx={{ fontWeight: 500 }} data-testid="text-size">
                      {vehicle.size} inches
                    </Typography>
                  </Box>
                </Stack>
              )}

              <Stack direction="row" spacing={2} alignItems="flex-start">
                <Box
                  sx={{
                    minWidth: 40,
                    height: 40,
                    borderRadius: 'sm',
                    bgcolor: 'danger.softBg',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MapPin size={20} color="var(--joy-palette-danger-500)" />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                    Current Location
                  </Typography>
                  <Typography level="body-md" sx={{ fontWeight: 500 }} data-testid="text-location">
                    {vehicle.location || 'Unknown'}
                  </Typography>
                  <Typography level="body-xs" sx={{ color: 'text.tertiary', mt: 0.5 }}>
                    GPS: {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}
                  </Typography>
                </Box>
              </Stack>

              {vehicle.speedMph !== null && vehicle.speedMph > 0 && (
                <Stack direction="row" spacing={2} alignItems="flex-start">
                  <Box
                    sx={{
                      minWidth: 40,
                      height: 40,
                      borderRadius: 'sm',
                      bgcolor: 'neutral.softBg',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Gauge size={20} color="var(--joy-palette-neutral-500)" />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography level="body-xs" sx={{ color: 'text.tertiary', mb: 0.5 }}>
                      Current Speed
                    </Typography>
                    <Typography level="body-md" sx={{ fontWeight: 500 }} data-testid="text-speed">
                      {Math.round(vehicle.speedMph)} mph
                    </Typography>
                  </Box>
                </Stack>
              )}
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography level="title-md" sx={{ fontWeight: 600, mb: 2 }}>
              Additional Information
            </Typography>
            <Stack spacing={1.5}>
              <Box>
                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                  VIN Number
                </Typography>
                <Typography level="body-sm" sx={{ fontFamily: 'monospace' }} data-testid="text-vin">
                  {vehicle.vin}
                </Typography>
              </Box>
              {vehicle.availableDate && (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Calendar size={16} color="var(--joy-palette-text-tertiary)" />
                    <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                      Available Date
                    </Typography>
                  </Stack>
                  <Typography level="body-sm" data-testid="text-available-date">
                    {new Date(vehicle.availableDate).toLocaleDateString()}
                  </Typography>
                </Box>
              )}
              <Box>
                <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                  Last Update
                </Typography>
                <Typography level="body-sm" data-testid="text-last-update">
                  {new Date(vehicle.lastUpdate).toLocaleString()}
                </Typography>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}
