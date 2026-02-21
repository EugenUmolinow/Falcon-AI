/**
 * Calculate distance between two points using Haversine formula
 * Returns distance in miles
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3958.8; // Earth's radius in miles
  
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
  
  return Math.round(distance); // Round to nearest mile
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Find the nearest vehicle to a given location
 */
export function findNearestVehicle(
  targetLat: number,
  targetLng: number,
  vehicles: Array<{ lat: number; lng: number; id: number }>
): { vehicleId: number; distance: number } | null {
  if (!vehicles || vehicles.length === 0) {
    return null;
  }
  
  let minDistance = Infinity;
  let nearestVehicle: { vehicleId: number; distance: number } | null = null;
  
  for (const vehicle of vehicles) {
    const distance = calculateDistance(
      targetLat,
      targetLng,
      vehicle.lat,
      vehicle.lng
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearestVehicle = {
        vehicleId: vehicle.id,
        distance: distance,
      };
    }
  }
  
  return nearestVehicle;
}
