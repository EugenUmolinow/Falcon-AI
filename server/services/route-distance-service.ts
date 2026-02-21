import axios from 'axios';

interface RouteDistanceResult {
  distanceMiles: number;
  distanceMeters: number;
  durationSeconds: number;
  durationText: string;
}

interface RouteCache {
  [key: string]: RouteDistanceResult | null;
}

// In-memory cache for route calculations to save API quota
const routeCache: RouteCache = {};

/**
 * Calculate route distance and duration using Google Maps Directions API
 * @param origin Origin address (e.g., "Chicago, IL")
 * @param destination Destination address (e.g., "New York, NY")
 * @returns RouteDistanceResult with distance and duration or null if calculation fails
 */
export async function calculateRouteDistance(
  origin: string,
  destination: string
): Promise<RouteDistanceResult | null> {
  if (!origin || !destination) {
    return null;
  }

  // Normalize inputs for cache key
  const normalizedOrigin = origin.trim();
  const normalizedDestination = destination.trim();
  const cacheKey = `${normalizedOrigin}::${normalizedDestination}`;

  // Check cache first
  if (cacheKey in routeCache) {
    console.log(`[Route Distance] Cache hit for: ${cacheKey}`);
    return routeCache[cacheKey];
  }

  // Get API key (server-side only - NEVER use VITE_ prefixed vars for security)
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.error('[Route Distance] GOOGLE_MAPS_API_KEY not found in environment variables');
    routeCache[cacheKey] = null;
    return null;
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/directions/json`;
    
    console.log(`[Route Distance] Calculating route: ${normalizedOrigin} → ${normalizedDestination}`);
    
    const response = await axios.get(url, {
      params: {
        origin: normalizedOrigin,
        destination: normalizedDestination,
        key: apiKey,
        units: 'imperial', // Use miles
      },
      timeout: 10000,
    });

    if (response.data.status === 'OK' && response.data.routes.length > 0) {
      const route = response.data.routes[0];
      const leg = route.legs[0]; // First leg of the route
      
      const distanceMeters = leg.distance.value; // Distance in meters
      const distanceMiles = distanceMeters / 1609.34; // Convert meters to miles
      const durationSeconds = leg.duration.value; // Duration in seconds
      const durationText = leg.duration.text; // Human-readable duration (e.g., "3 hours 45 mins")

      const result: RouteDistanceResult = {
        distanceMiles,
        distanceMeters,
        durationSeconds,
        durationText,
      };

      console.log(`[Route Distance] ✓ Success: ${normalizedOrigin} → ${normalizedDestination}`);
      console.log(`[Route Distance]   Distance: ${distanceMiles.toFixed(1)} miles`);
      console.log(`[Route Distance]   Duration: ${durationText}`);
      
      // Cache the result
      routeCache[cacheKey] = result;
      
      return result;
    } else if (response.data.status === 'ZERO_RESULTS') {
      console.warn(`[Route Distance] No route found between ${normalizedOrigin} and ${normalizedDestination}`);
      routeCache[cacheKey] = null;
      return null;
    } else {
      console.warn(`[Route Distance] Failed to calculate route: ${response.data.status}`);
      if (response.data.error_message) {
        console.warn(`[Route Distance] Error: ${response.data.error_message}`);
      }
      routeCache[cacheKey] = null;
      return null;
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`[Route Distance] API Error:`, error.response?.data || error.message);
    } else {
      console.error(`[Route Distance] Error calculating route ${cacheKey}:`, error);
    }
    routeCache[cacheKey] = null;
    return null;
  }
}

/**
 * Get cache statistics
 */
export function getRouteCacheStats() {
  const total = Object.keys(routeCache).length;
  const successful = Object.values(routeCache).filter(v => v !== null).length;
  const failed = total - successful;
  
  return {
    total,
    successful,
    failed,
    cacheSize: total,
  };
}
