import axios from 'axios';
import { db } from '../db';
import { geocodeCache as geocodeCacheTable } from '@shared/schema';
import { and, sql } from 'drizzle-orm';

// In-memory cache for geocoding results to avoid repeated API calls
const geocodeMemoryCache = new Map<string, string>();

// Extended cache for detailed location info (with ZIP)
const detailedGeocodeCache = new Map<string, ReverseGeocodeDetailedResult>();

export interface ReverseGeocodeDetailedResult {
  city: string;
  state: string;
  zip: string;
  formatted: string; // "City, ST ZIP" format
}

// Round coordinates to 2 decimal places for cache lookups (~1.1km accuracy)
function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

interface GoogleGeocodingResult {
  results: Array<{
    formatted_address: string;
    address_components: Array<{
      long_name: string;
      short_name: string;
      types: string[];
    }>;
  }>;
  status: string;
}

/**
 * Convert GPS coordinates to city/state format using Google Maps Geocoding API
 * Example: (40.7128, -74.0060) -> "New York, NY"
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  
  // Check cache first
  if (geocodeMemoryCache.has(cacheKey)) {
    return geocodeMemoryCache.get(cacheKey)!;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('[Geocoding] Google Maps API key not found, returning default location');
    return 'Unknown Location';
  }

  try {
    const response = await axios.get<GoogleGeocodingResult>(
      'https://maps.googleapis.com/maps/api/geocode/json',
      {
        params: {
          latlng: `${lat},${lng}`,
          key: apiKey,
          result_type: 'locality|administrative_area_level_1', // Prioritize city/state
        },
        timeout: 5000,
      }
    );

    if (response.data.status === 'OK' && response.data.results.length > 0) {
      const result = response.data.results[0];
      
      // Extract city and state
      let city = '';
      let state = '';
      
      for (const component of result.address_components) {
        if (component.types.includes('locality')) {
          city = component.long_name;
        }
        if (component.types.includes('administrative_area_level_1')) {
          state = component.short_name; // Use short name for state abbreviation
        }
      }

      // Format as "City, State" or fallback to formatted_address
      let location: string;
      if (city && state) {
        location = `${city}, ${state}`;
      } else if (city) {
        location = city;
      } else if (state) {
        location = state;
      } else {
        // Fallback to first part of formatted address
        const parts = result.formatted_address.split(',');
        location = parts[0]?.trim() || 'Unknown Location';
      }

      // Cache the result
      geocodeMemoryCache.set(cacheKey, location);
      
      return location;
    } else {
      console.warn(`[Geocoding] Failed to geocode (${lat}, ${lng}): ${response.data.status}`);
      return 'Unknown Location';
    }
  } catch (error) {
    console.error('[Geocoding] Error during reverse geocoding:', error);
    return 'Unknown Location';
  }
}

/**
 * Batch reverse geocode multiple coordinates
 */
export async function batchReverseGeocode(
  coordinates: Array<{ lat: number; lng: number }>
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  
  // Process in parallel with limit to avoid rate limiting
  const BATCH_SIZE = 5;
  for (let i = 0; i < coordinates.length; i += BATCH_SIZE) {
    const batch = coordinates.slice(i, i + BATCH_SIZE);
    const promises = batch.map(async ({ lat, lng }) => {
      const location = await reverseGeocode(lat, lng);
      const key = `${lat},${lng}`;
      return { key, location };
    });
    
    const batchResults = await Promise.all(promises);
    batchResults.forEach(({ key, location }) => {
      results.set(key, location);
    });
  }
  
  return results;
}

/**
 * Clear the geocoding cache (useful for testing)
 */
export function clearGeocodeCache(): void {
  geocodeMemoryCache.clear();
  detailedGeocodeCache.clear();
}

/**
 * Convert GPS coordinates to detailed location info including ZIP code
 * Uses dual-cache system: in-memory + database (geocode_cache table)
 * Coordinates are rounded to 2 decimal places (~1.1km accuracy) for efficient cache lookups
 * Example: (40.7128, -74.0060) -> { city: "New York", state: "NY", zip: "10007", formatted: "New York, NY 10007" }
 */
export async function reverseGeocodeDetailed(lat: number, lng: number): Promise<ReverseGeocodeDetailedResult> {
  // Round coordinates to 2 decimals for cache key (~1.1km accuracy)
  const roundedLat = roundCoord(lat);
  const roundedLng = roundCoord(lng);
  const cacheKey = `${roundedLat},${roundedLng}`;
  
  // 1. Check in-memory cache first
  if (detailedGeocodeCache.has(cacheKey)) {
    return detailedGeocodeCache.get(cacheKey)!;
  }

  const defaultResult: ReverseGeocodeDetailedResult = {
    city: 'Unknown',
    state: '',
    zip: '',
    formatted: 'Unknown Location',
  };

  // 2. Check database cache (using rounded coordinates for better hit rate)
  try {
    const dbCache = await db
      .select()
      .from(geocodeCacheTable)
      .where(
        and(
          sql`ROUND(${geocodeCacheTable.lat}::numeric, 2) = ${roundedLat}`,
          sql`ROUND(${geocodeCacheTable.lng}::numeric, 2) = ${roundedLng}`
        )
      )
      .limit(1);

    if (dbCache.length > 0) {
      const cached = dbCache[0];
      const result: ReverseGeocodeDetailedResult = {
        city: cached.city,
        state: cached.state,
        zip: cached.zip || '',
        formatted: cached.zip 
          ? `${cached.city}, ${cached.state} ${cached.zip}` 
          : `${cached.city}, ${cached.state}`,
      };
      
      // Store in memory cache for faster subsequent lookups
      detailedGeocodeCache.set(cacheKey, result);
      console.log(`[Geocoding] DB cache hit: (${lat}, ${lng}) rounded to (${roundedLat}, ${roundedLng}) -> ${result.formatted}`);
      return result;
    }
  } catch (dbError) {
    console.warn('[Geocoding] DB cache lookup failed:', dbError);
    // Continue to API call
  }

  // 3. Call Google API
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('[Geocoding] Google Maps API key not found, returning default location');
    return defaultResult;
  }

  try {
    const response = await axios.get<GoogleGeocodingResult>(
      'https://maps.googleapis.com/maps/api/geocode/json',
      {
        params: {
          latlng: `${lat},${lng}`,
          key: apiKey,
        },
        timeout: 5000,
      }
    );

    if (response.data.status === 'OK' && response.data.results.length > 0) {
      const result = response.data.results[0];
      
      // Extract city, state, and ZIP
      let city = '';
      let state = '';
      let zip = '';
      
      for (const component of result.address_components) {
        if (component.types.includes('locality')) {
          city = component.long_name;
        }
        if (component.types.includes('administrative_area_level_1')) {
          state = component.short_name;
        }
        if (component.types.includes('postal_code')) {
          zip = component.short_name;
        }
      }

      // Format location string
      let formatted: string;
      if (city && state && zip) {
        formatted = `${city}, ${state} ${zip}`;
      } else if (city && state) {
        formatted = `${city}, ${state}`;
      } else if (city) {
        formatted = city;
      } else {
        formatted = result.formatted_address.split(',')[0] || 'Unknown Location';
      }

      const detailedResult: ReverseGeocodeDetailedResult = {
        city,
        state,
        zip,
        formatted,
      };

      // 4. Cache in memory
      detailedGeocodeCache.set(cacheKey, detailedResult);
      
      // 5. Save to database cache (only if we got valid city/state)
      if (city && state) {
        try {
          await db.insert(geocodeCacheTable).values({
            city,
            state,
            zip: zip || null,
            lat: roundedLat,
            lng: roundedLng,
            formattedAddress: result.formatted_address,
          }).onConflictDoNothing();
          console.log(`[Geocoding] API call + DB save: (${lat}, ${lng}) -> ${formatted}`);
        } catch (insertError) {
          console.warn('[Geocoding] Failed to save to DB cache:', insertError);
        }
      } else {
        console.log(`[Geocoding] API call (no DB save - incomplete data): (${lat}, ${lng}) -> ${formatted}`);
      }
      
      return detailedResult;
    } else {
      console.warn(`[Geocoding] Failed to detailed geocode (${lat}, ${lng}): ${response.data.status}`);
      return defaultResult;
    }
  } catch (error) {
    console.error('[Geocoding] Error during detailed reverse geocoding:', error);
    return defaultResult;
  }
}
