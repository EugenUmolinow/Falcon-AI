import type { Vehicle, Offer } from "@shared/schema";

/**
 * Haversine formula to calculate distance between two GPS coordinates
 * Returns distance in miles
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

export interface VehicleWithDistance extends Vehicle {
  distanceToPickup: number;
}

/**
 * Proximity Analyzer Service
 * Calculates distances from offer pickup location to all vehicles
 * and filters by maximum distance radius
 */
export class ProximityAnalyzer {
  /**
   * Analyze vehicles proximity to offer pickup location
   * @param offer - The freight offer with pickup coordinates
   * @param vehicles - All available vehicles
   * @param maxDistanceMiles - Maximum distance filter (default: 200 miles)
   * @returns Vehicles within radius, sorted by distance (closest first)
   */
  static analyzeProximity(
    offer: Offer,
    vehicles: Vehicle[],
    maxDistanceMiles: number = 200
  ): VehicleWithDistance[] {
    // Validate offer has pickup coordinates
    if (!offer.pickupLat || !offer.pickupLng) {
      console.warn(`[Proximity Analyzer] Offer #${offer.id} missing pickup coordinates`);
      return [];
    }

    // Calculate distance for each vehicle
    const vehiclesWithDistance: VehicleWithDistance[] = vehicles.map(vehicle => ({
      ...vehicle,
      distanceToPickup: calculateDistance(
        offer.pickupLat!,
        offer.pickupLng!,
        vehicle.lat,
        vehicle.lng
      ),
    }));

    // Filter by max distance and sort by distance (closest first)
    const filtered = vehiclesWithDistance
      .filter(v => v.distanceToPickup <= maxDistanceMiles)
      .sort((a, b) => a.distanceToPickup - b.distanceToPickup);

    console.log(
      `[Proximity Analyzer] Offer #${offer.id}: Found ${filtered.length}/${vehicles.length} vehicles within ${maxDistanceMiles} miles`
    );

    return filtered;
  }

  /**
   * Find the nearest vehicle to an offer pickup location
   * @param offer - The freight offer with pickup coordinates
   * @param vehicles - All available vehicles
   * @returns Nearest vehicle with distance, or null if no vehicles available
   */
  static findNearestVehicle(
    offer: Offer,
    vehicles: Vehicle[]
  ): VehicleWithDistance | null {
    if (!offer.pickupLat || !offer.pickupLng || vehicles.length === 0) {
      return null;
    }

    const vehiclesWithDistance = vehicles.map(vehicle => ({
      ...vehicle,
      distanceToPickup: calculateDistance(
        offer.pickupLat!,
        offer.pickupLng!,
        vehicle.lat,
        vehicle.lng
      ),
    }));

    // Find minimum distance
    const nearest = vehiclesWithDistance.reduce((min, current) =>
      current.distanceToPickup < min.distanceToPickup ? current : min
    );

    return nearest;
  }

  /**
   * Calculate distance between two coordinates (helper function)
   * @param lat1 - Latitude of first point
   * @param lng1 - Longitude of first point
   * @param lat2 - Latitude of second point
   * @param lng2 - Longitude of second point
   * @returns Distance in miles
   */
  static calculateDistance = calculateDistance;
}
