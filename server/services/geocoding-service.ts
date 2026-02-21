import axios from 'axios';
import { db } from '../db';
import { geocodeCache as geocodeCacheTable } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

interface MemoryCache {
  [key: string]: GeocodeResult | null;
}

// In-memory cache for fast lookups (first-level cache)
const memoryCache: MemoryCache = {};

/**
 * Check the database cache for geocoding results
 */
async function checkDbCache(city: string, state: string): Promise<GeocodeResult | null> {
  try {
    const cached = await db.select()
      .from(geocodeCacheTable)
      .where(and(
        eq(geocodeCacheTable.city, city),
        eq(geocodeCacheTable.state, state)
      ))
      .limit(1);
    
    if (cached.length > 0) {
      const result: GeocodeResult = {
        lat: cached[0].lat,
        lng: cached[0].lng,
        formattedAddress: cached[0].formattedAddress || `${city}, ${state}, USA`,
      };
      console.log(`[Geocoding] DB cache hit: ${city}, ${state}`);
      return result;
    }
    return null;
  } catch (error) {
    console.error(`[Geocoding] DB cache check failed:`, error);
    return null;
  }
}

/**
 * Save geocoding result to database cache
 */
async function saveToDbCache(city: string, state: string, result: GeocodeResult): Promise<void> {
  try {
    await db.insert(geocodeCacheTable)
      .values({
        city,
        state,
        lat: result.lat,
        lng: result.lng,
        formattedAddress: result.formattedAddress,
      })
      .onConflictDoNothing();
    console.log(`[Geocoding] Saved to DB cache: ${city}, ${state}`);
  } catch (error) {
    console.error(`[Geocoding] Failed to save to DB cache:`, error);
  }
}

/**
 * Geocode a city and state to lat/lng coordinates using Google Geocoding API
 * Uses two-level cache: in-memory (fast) and database (persistent)
 * @param city City name (e.g., "Chicago")
 * @param state State code (e.g., "IL")
 * @returns GeocodeResult with lat/lng or null if geocoding fails
 */
export async function geocodeCityState(city: string | null, state: string | null): Promise<GeocodeResult | null> {
  if (!city || !state) {
    return null;
  }

  // Normalize input for cache key
  const normalizedCity = city.trim();
  const normalizedState = state.trim().toUpperCase();
  const cacheKey = `${normalizedCity}, ${normalizedState}`;

  // Level 1: Check in-memory cache first (fastest)
  if (cacheKey in memoryCache) {
    return memoryCache[cacheKey];
  }

  // Level 2: Check database cache (persistent across restarts)
  const dbCached = await checkDbCache(normalizedCity, normalizedState);
  if (dbCached) {
    memoryCache[cacheKey] = dbCached;
    return dbCached;
  }

  // Level 3: Call Google Geocoding API
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.error('[Geocoding] GOOGLE_MAPS_API_KEY not found in environment variables');
    memoryCache[cacheKey] = null;
    return null;
  }

  try {
    const address = `${normalizedCity}, ${normalizedState}, USA`;
    const url = `https://maps.googleapis.com/maps/api/geocode/json`;
    
    console.log(`[Geocoding] API call: ${address}`);
    
    const response = await axios.get(url, {
      params: {
        address,
        key: apiKey,
      },
      timeout: 5000,
    });

    if (response.data.status === 'OK' && response.data.results.length > 0) {
      const result = response.data.results[0];
      const location = result.geometry.location;
      
      const geocodeResult: GeocodeResult = {
        lat: location.lat,
        lng: location.lng,
        formattedAddress: result.formatted_address,
      };

      console.log(`[Geocoding] API success: ${address} → (${location.lat}, ${location.lng})`);
      
      // Save to both caches
      memoryCache[cacheKey] = geocodeResult;
      await saveToDbCache(normalizedCity, normalizedState, geocodeResult);
      
      return geocodeResult;
    } else {
      console.warn(`[Geocoding] API failed for ${address}: ${response.data.status}`);
      memoryCache[cacheKey] = null;
      return null;
    }
  } catch (error) {
    console.error(`[Geocoding] API error for ${cacheKey}:`, error);
    memoryCache[cacheKey] = null;
    return null;
  }
}

/**
 * Batch geocode multiple city/state pairs
 * @param locations Array of {city, state} objects
 * @returns Array of GeocodeResult or null for each location
 */
export async function batchGeocode(locations: Array<{ city: string | null; state: string | null }>): Promise<Array<GeocodeResult | null>> {
  const results: Array<GeocodeResult | null> = [];
  
  for (const location of locations) {
    const result = await geocodeCityState(location.city, location.state);
    results.push(result);
    
    // Add small delay between API requests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return results;
}

/**
 * Get cache statistics (in-memory only)
 */
export function getGeocodeStats() {
  const total = Object.keys(memoryCache).length;
  const successful = Object.values(memoryCache).filter(v => v !== null).length;
  const failed = total - successful;
  
  return {
    total,
    successful,
    failed,
    cacheSize: total,
  };
}

/**
 * Get database cache statistics
 */
export async function getDbCacheStats() {
  try {
    const count = await db.select()
      .from(geocodeCacheTable);
    return {
      dbCacheSize: count.length,
      memoryCacheSize: Object.keys(memoryCache).length,
    };
  } catch (error) {
    console.error('[Geocoding] Failed to get DB cache stats:', error);
    return {
      dbCacheSize: 0,
      memoryCacheSize: Object.keys(memoryCache).length,
    };
  }
}
