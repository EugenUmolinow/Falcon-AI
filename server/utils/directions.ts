import axios from 'axios';

interface DirectionsResult {
  routePolyline: string;
  distanceMiles: number;
  durationMinutes: number;
}

export async function getDirectionsRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<DirectionsResult | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.error('GOOGLE_MAPS_API_KEY not found');
    return null;
  }

  try {
    const url = 'https://maps.googleapis.com/maps/api/directions/json';
    const response = await axios.get(url, {
      params: {
        origin: `${originLat},${originLng}`,
        destination: `${destLat},${destLng}`,
        key: apiKey,
        mode: 'driving',
      },
    });

    if (response.data.status !== 'OK' || !response.data.routes?.length) {
      console.error('Google Directions API error:', response.data.status);
      return null;
    }

    const route = response.data.routes[0];
    const leg = route.legs[0];

    return {
      routePolyline: route.overview_polyline.points,
      distanceMiles: Math.round((leg.distance.value / 1609.34) * 10) / 10, // meters to miles
      durationMinutes: Math.round(leg.duration.value / 60), // seconds to minutes
    };
  } catch (error) {
    console.error('Error calling Google Directions API:', error);
    return null;
  }
}
