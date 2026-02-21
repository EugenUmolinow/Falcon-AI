import { useRef, useEffect } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

interface AddressData {
  address: string;
  city: string | null;
  state: string | null;
  lat: number | null;
  lng: number | null;
}

interface SimpleAddressInputProps {
  label: string;
  value: string;
  onAddressSelect: (data: AddressData) => void;
  placeholder?: string;
  required?: boolean;
}

export default function SimpleAddressInput({
  label,
  value,
  onAddressSelect,
  placeholder = 'Start typing address...',
  required = false,
}: SimpleAddressInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (!places || !inputRef.current) return;

    console.log('[SimpleAddressInput] Initializing autocomplete for', label);

    const autocompleteInstance = new places.Autocomplete(inputRef.current, {
      fields: ['address_components', 'formatted_address', 'geometry', 'name'],
      componentRestrictions: { country: 'us' },
      // No types restriction - allows full addresses with house numbers
    });

    autocompleteInstance.addListener('place_changed', () => {
      const place = autocompleteInstance.getPlace();
      console.log('[SimpleAddressInput] Place selected:', place);
      
      if (!place || !place.formatted_address) {
        console.log('[SimpleAddressInput] No place or formatted_address');
        return;
      }

      // Replace "США" with "USA" to fix Google's localization
      const cleanedAddress = place.formatted_address.replace(/, США$/, ', USA');

      let city: string | null = null;
      let state: string | null = null;
      let sublocality: string | null = null;
      let neighborhood: string | null = null;

      if (place.address_components) {
        for (const component of place.address_components) {
          if (component.types.includes('locality')) {
            city = component.long_name;
          } else if (component.types.includes('sublocality') || component.types.includes('sublocality_level_1')) {
            sublocality = component.long_name;
          } else if (component.types.includes('neighborhood')) {
            neighborhood = component.long_name;
          } else if (component.types.includes('administrative_area_level_1')) {
            state = component.short_name;
          }
        }
        // Fallback: use sublocality or neighborhood if no locality (common for NYC boroughs)
        if (!city) {
          city = sublocality || neighborhood;
        }
      }

      const lat = place.geometry?.location?.lat() ?? null;
      const lng = place.geometry?.location?.lng() ?? null;

      console.log('[SimpleAddressInput] Extracted data:', {
        address: cleanedAddress,
        city,
        state,
        lat,
        lng,
      });

      // Validate that we have coordinates
      if (lat === null || lng === null) {
        console.error('[SimpleAddressInput] Map coordinates not available for:', place.formatted_address);
      }

      // Update the input field with cleaned address
      if (inputRef.current) {
        inputRef.current.value = cleanedAddress;
      }

      onAddressSelect({
        address: cleanedAddress,
        city,
        state,
        lat,
        lng,
      });
    });

    return () => {
      google.maps.event.clearInstanceListeners(autocompleteInstance);
    };
  }, [places, onAddressSelect, label]);

  return (
    <div style={{ marginBottom: '8px' }}>
      <label 
        style={{ 
          display: 'block',
          fontSize: '0.875rem',
          color: '#636B74',
          marginBottom: '4px'
        }}
      >
        {label}
      </label>
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        defaultValue={value}
        required={required}
        autoComplete="off"
        style={{
          width: '100%',
          padding: '8px 12px',
          fontSize: '14px',
          border: '1px solid #CDD7E1',
          borderRadius: '8px',
          fontFamily: 'Inter, system-ui, sans-serif',
          outline: 'none',
          transition: 'all 0.2s',
        }}
        onFocus={(e) => {
          e.target.style.borderColor = '#0B6BCB';
          e.target.style.boxShadow = '0 0 0 2px rgba(11, 107, 203, 0.2)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = '#CDD7E1';
          e.target.style.boxShadow = 'none';
        }}
      />
    </div>
  );
}
