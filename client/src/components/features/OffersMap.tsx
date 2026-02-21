import { useState, useEffect, useCallback } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow } from '@vis.gl/react-google-maps';
import { Box, Typography, Stack, Button, Chip } from '@mui/joy';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import { Offer } from '@shared/schema';
import { useLocation } from 'wouter';

interface OffersMapProps {
  offers: Offer[];
  newOfferIds?: number[];
}

interface RippleMarkerProps {
  offer: Offer;
  isNew: boolean;
  onClick: () => void;
  tick: number;
}

function RippleMarker({ offer, isNew, onClick, tick }: RippleMarkerProps) {
  const [showRipple, setShowRipple] = useState(isNew);

  useEffect(() => {
    if (isNew) {
      setShowRipple(true);
      const timer = setTimeout(() => setShowRipple(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [isNew]);

  const getTimeFadeColor = () => {
    if (!offer.createdAt) return '#6b7280'; // Default gray

    // tick dependency ensures re-calculation on shared timer update
    const now = Date.now();
    const created = new Date(offer.createdAt).getTime();
    const ageMinutes = (now - created) / (1000 * 60);

    // Fade from green to gray over 60 minutes
    const fadeFactor = Math.min(ageMinutes / 60, 1);

    // Green: rgb(16, 185, 129)
    const greenRGB = { r: 16, g: 185, b: 129 };
    // Gray: rgb(107, 114, 128)
    const grayRGB = { r: 107, g: 114, b: 128 };

    // Linear interpolation
    const r = Math.round(greenRGB.r + (grayRGB.r - greenRGB.r) * fadeFactor);
    const g = Math.round(greenRGB.g + (grayRGB.g - greenRGB.g) * fadeFactor);
    const b = Math.round(greenRGB.b + (grayRGB.b - greenRGB.b) * fadeFactor);

    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <Box
      onClick={onClick}
      sx={{
        position: 'relative',
        cursor: 'pointer',
        width: 40,
        height: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {showRipple && (
        <>
          <Box
            sx={{
              position: 'absolute',
              width: 20,
              height: 20,
              borderRadius: '50%',
              border: `2px solid ${getTimeFadeColor()}`,
              animation: 'ripple 1s ease-out',
              animationDelay: '0ms',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              width: 20,
              height: 20,
              borderRadius: '50%',
              border: `2px solid ${getTimeFadeColor()}`,
              animation: 'ripple 1s ease-out',
              animationDelay: '200ms',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              width: 20,
              height: 20,
              borderRadius: '50%',
              border: `2px solid ${getTimeFadeColor()}`,
              animation: 'ripple 1s ease-out',
              animationDelay: '400ms',
              pointerEvents: 'none',
            }}
          />
        </>
      )}
      <Box
        sx={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          backgroundColor: getTimeFadeColor(),
          border: '3px solid white',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          zIndex: 1,
          transition: 'transform 0.2s, background-color 30s linear',
          '&:hover': {
            transform: 'scale(1.2)',
          },
        }}
      >
        <LocationOnRoundedIcon sx={{ fontSize: 16, color: 'white' }} />
      </Box>
    </Box>
  );
}

export default function OffersMap({ offers, newOfferIds = [] }: OffersMapProps) {
  const [, setLocation] = useLocation();
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [mapCenter] = useState({ lat: 39.8283, lng: -98.5795 }); // Center of USA
  const [mapZoom] = useState(4);
  const [tick, setTick] = useState(0);

  // Single shared timer for all markers - updates every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(prev => prev + 1);
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // Filter offers: only show those with coordinates from the last hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  const validOffers = offers.filter(offer => {
    // Must have coordinates
    if (offer.pickupLat === null || offer.pickupLng === null) {
      return false;
    }
    
    // Must be from the last hour
    if (!offer.createdAt) {
      return false;
    }
    
    const offerDate = new Date(offer.createdAt);
    return offerDate >= oneHourAgo;
  });

  const handleMarkerClick = useCallback((offer: Offer) => {
    setSelectedOffer(offer);
  }, []);

  const handleInfoWindowClose = useCallback(() => {
    setSelectedOffer(null);
  }, []);

  const handleViewOffer = useCallback(() => {
    setLocation('/offers');
  }, [setLocation]);

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      <style>
        {`
          @keyframes ripple {
            0% {
              width: 20px;
              height: 20px;
              opacity: 0.8;
            }
            100% {
              width: 100px;
              height: 100px;
              opacity: 0;
            }
          }
        `}
      </style>
      <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}>
        <Map
          mapId="offers-map"
          defaultCenter={mapCenter}
          defaultZoom={mapZoom}
          gestureHandling="greedy"
          disableDefaultUI={false}
          style={{ width: '100%', height: '100%' }}
        >
          {validOffers.map((offer) => (
            <AdvancedMarker
              key={offer.id}
              position={{ lat: offer.pickupLat!, lng: offer.pickupLng! }}
              onClick={() => handleMarkerClick(offer)}
            >
              <RippleMarker
                offer={offer}
                isNew={newOfferIds.includes(offer.id)}
                onClick={() => handleMarkerClick(offer)}
                tick={tick}
              />
            </AdvancedMarker>
          ))}

          {selectedOffer && selectedOffer.pickupLat && selectedOffer.pickupLng && (
            <InfoWindow
              position={{ lat: selectedOffer.pickupLat, lng: selectedOffer.pickupLng }}
              onCloseClick={handleInfoWindowClose}
            >
              <Box sx={{ p: 1, minWidth: 250 }}>
                <Stack spacing={1}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography level="title-md">
                      Offer #{selectedOffer.id}
                    </Typography>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={
                        selectedOffer.status === 'open' ? 'success' :
                        selectedOffer.status === 'bidding' ? 'warning' :
                        selectedOffer.status === 'awarded' ? 'primary' : 'neutral'
                      }
                    >
                      {selectedOffer.status}
                    </Chip>
                  </Stack>

                  <Stack spacing={0.5}>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <LocationOnRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
                        {selectedOffer.pickupCity}, {selectedOffer.pickupState}
                      </Typography>
                    </Stack>
                    <Typography level="body-sm" sx={{ pl: 2.5, color: 'text.secondary' }}>
                      → {selectedOffer.deliveryCity}, {selectedOffer.deliveryState}
                    </Typography>
                  </Stack>

                  {selectedOffer.price && (
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <AttachMoneyRoundedIcon sx={{ fontSize: 16, color: 'success.500' }} />
                      <Typography level="title-sm" sx={{ color: 'success.500' }}>
                        ${selectedOffer.price.toLocaleString()}
                      </Typography>
                    </Stack>
                  )}

                  <Button
                    size="sm"
                    fullWidth
                    onClick={handleViewOffer}
                    data-testid={`button-view-offer-map-${selectedOffer.id}`}
                  >
                    View Offer
                  </Button>
                </Stack>
              </Box>
            </InfoWindow>
          )}
        </Map>
      </APIProvider>
    </Box>
  );
}
