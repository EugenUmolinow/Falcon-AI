import { useState, useRef, useEffect } from 'react';
import { Box, Typography, Input, IconButton, Stack, CircularProgress } from '@mui/joy';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

interface AddressData {
  address: string;
  city: string | null;
  state: string | null;
  lat: number | null;
  lng: number | null;
}

interface AddressAutocompleteFieldProps {
  label: string;
  currentAddress: string | null | undefined;
  currentCity: string | null | undefined;
  currentState: string | null | undefined;
  onSave: (data: AddressData) => Promise<void>;
  placeholder?: string;
  disabled?: boolean;
}

export default function AddressAutocompleteField({
  label,
  currentAddress,
  currentCity,
  currentState,
  onSave,
  placeholder = 'Enter address...',
  disabled = false,
}: AddressAutocompleteFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');

  // Initialize Google Places Autocomplete when editing starts
  useEffect(() => {
    if (!places || !inputRef.current || !isEditing) {
      return;
    }

    // Create autocomplete instance
    const autocompleteInstance = new places.Autocomplete(inputRef.current, {
      fields: ['address_components', 'formatted_address', 'geometry', 'name'],
      componentRestrictions: { country: 'us' }, // Restrict to US addresses
      // No types restriction - allows full addresses with house numbers
    });

    // Listen for place selection
    autocompleteInstance.addListener('place_changed', () => {
      const place = autocompleteInstance.getPlace();
      handlePlaceSelect(place);
    });

    setAutocomplete(autocompleteInstance);

    return () => {
      if (autocompleteInstance) {
        google.maps.event.clearInstanceListeners(autocompleteInstance);
      }
    };
  }, [places, isEditing]);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const parseAddressComponents = (place: google.maps.places.PlaceResult): AddressData => {
    let city: string | null = null;
    let state: string | null = null;
    let sublocality: string | null = null;
    let neighborhood: string | null = null;

    // Parse address components
    if (place.address_components) {
      for (const component of place.address_components) {
        const types = component.types;

        if (types.includes('locality')) {
          city = component.long_name;
        } else if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
          sublocality = component.long_name;
        } else if (types.includes('neighborhood')) {
          neighborhood = component.long_name;
        } else if (types.includes('administrative_area_level_1')) {
          state = component.short_name; // Use short name for state (e.g., "CA" instead of "California")
        }
      }
      // Fallback: use sublocality or neighborhood if no locality (common for NYC boroughs)
      if (!city) {
        city = sublocality || neighborhood;
      }
    }

    // Extract coordinates
    const lat = place.geometry?.location?.lat() ?? null;
    const lng = place.geometry?.location?.lng() ?? null;

    return {
      address: place.formatted_address || '',
      city,
      state,
      lat,
      lng,
    };
  };

  const handlePlaceSelect = async (place: google.maps.places.PlaceResult) => {
    if (!place || !place.formatted_address) {
      console.error('Invalid place selected');
      return;
    }

    const addressData = parseAddressComponents(place);
    
    setIsSaving(true);
    try {
      await onSave(addressData);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save address:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (autocomplete) {
      google.maps.event.clearInstanceListeners(autocomplete);
      setAutocomplete(null);
    }
  };

  const displayValue = currentAddress || (
    <span style={{ color: 'var(--joy-palette-text-tertiary)' }}>
      Not set
    </span>
  );

  const displayLocation = currentCity && currentState 
    ? `${currentCity}, ${currentState}` 
    : currentCity || currentState || '';

  if (disabled) {
    return (
      <Box>
        <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
          {label}
        </Typography>
        <Typography level="body-md">{displayValue}</Typography>
        {displayLocation && (
          <Typography level="body-sm" sx={{ color: 'text.tertiary', mt: 0.5 }}>
            {displayLocation}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{ position: 'relative' }}
    >
      <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
        {label}
      </Typography>

      {isEditing ? (
        <Stack direction="row" spacing={1} alignItems="center">
          <Input
            slotProps={{ input: { ref: inputRef } }}
            placeholder={placeholder}
            disabled={isSaving || !places}
            size="sm"
            sx={{ flex: 1 }}
            data-testid={`input-autocomplete-${label.toLowerCase().replace(/\s+/g, '-')}`}
            defaultValue={currentAddress || ''}
          />
          {isSaving && <CircularProgress size="sm" />}
          <IconButton
            size="sm"
            color="neutral"
            onClick={handleCancel}
            disabled={isSaving}
            data-testid="button-cancel-autocomplete"
          >
            <CloseIcon />
          </IconButton>
        </Stack>
      ) : (
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ flex: 1 }}>
            <Typography level="body-md">{displayValue}</Typography>
            {displayLocation && (
              <Typography level="body-sm" sx={{ color: 'text.tertiary', mt: 0.5 }}>
                {displayLocation}
              </Typography>
            )}
          </Box>
          {isHovered && (
            <IconButton
              size="sm"
              variant="plain"
              color="neutral"
              onClick={handleEdit}
              data-testid="button-edit-autocomplete"
            >
              <EditIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Stack>
      )}
    </Box>
  );
}
