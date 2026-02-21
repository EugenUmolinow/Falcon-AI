import { db } from './db';
import { orders, orderLocations, vehicles } from '../shared/schema';

// Calculate heading (bearing) between two GPS coordinates
// Returns angle in degrees (0-360) where 0 is North, 90 is East, 180 is South, 270 is West
function calculateHeading(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => deg * (Math.PI / 180);
  const toDeg = (rad: number) => rad * (180 / Math.PI);

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  
  let heading = toDeg(Math.atan2(y, x));
  
  // Normalize to 0-360
  heading = (heading + 360) % 360;
  
  return heading;
}

// Virtual US delivery routes with real coordinates
const seedDeliveries = [
  {
    orderNumber: 'TRK-CHI-NYC-001',
    status: 'in_transit',
    pickupAddress: 'Chicago, IL',
    deliveryAddress: 'New York, NY',
    pickupLat: 41.8781,
    pickupLng: -87.6298,
    deliveryLat: 40.7128,
    deliveryLng: -74.0060,
    eta: 420, // 7 hours
    distanceLeftMiles: 350,
    assignedVehicleId: 1,
    carrierCompany: 'Swift Logistics LLC',
    route: [
      { lat: 41.8781, lng: -87.6298, city: 'Chicago', state: 'IL', speed: 0 },
      { lat: 41.6005, lng: -87.0656, city: 'Valparaiso', state: 'IN', speed: 65 },
      { lat: 41.5868, lng: -85.1394, city: 'Fort Wayne', state: 'IN', speed: 68 },
      { lat: 41.0814, lng: -81.5190, city: 'Cleveland', state: 'OH', speed: 67 },
      { lat: 40.4406, lng: -79.9959, city: 'Pittsburgh', state: 'PA', speed: 64 },
      { lat: 40.7128, lng: -74.0060, city: 'New York', state: 'NY', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-LA-SF-002',
    status: 'delivered',
    pickupAddress: 'Los Angeles, CA',
    deliveryAddress: 'San Francisco, CA',
    pickupLat: 34.0522,
    pickupLng: -118.2437,
    deliveryLat: 37.7749,
    deliveryLng: -122.4194,
    eta: null,
    distanceLeftMiles: 0,
    assignedVehicleId: 2,
    carrierCompany: 'Pacific Freight Co.',
    route: [
      { lat: 34.0522, lng: -118.2437, city: 'Los Angeles', state: 'CA', speed: 0 },
      { lat: 34.4208, lng: -119.6982, city: 'Santa Barbara', state: 'CA', speed: 70 },
      { lat: 35.3738, lng: -120.8510, city: 'San Luis Obispo', state: 'CA', speed: 68 },
      { lat: 36.7783, lng: -119.4179, city: 'Fresno', state: 'CA', speed: 66 },
      { lat: 37.3382, lng: -121.8863, city: 'San Jose', state: 'CA', speed: 62 },
      { lat: 37.7749, lng: -122.4194, city: 'San Francisco', state: 'CA', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-DAL-HOU-003',
    status: 'in_progress',
    pickupAddress: 'Dallas, TX',
    deliveryAddress: 'Houston, TX',
    pickupLat: 32.7767,
    pickupLng: -96.7970,
    deliveryLat: 29.7604,
    deliveryLng: -95.3698,
    eta: 240, // 4 hours
    distanceLeftMiles: 240,
    assignedVehicleId: 3,
    carrierCompany: 'Lone Star Shipping',
    route: [
      { lat: 32.7767, lng: -96.7970, city: 'Dallas', state: 'TX', speed: 0 },
      { lat: 32.3513, lng: -96.8271, city: 'Waxahachie', state: 'TX', speed: 72 },
      { lat: 31.5488, lng: -97.1131, city: 'Waco', state: 'TX', speed: 70 },
      { lat: 29.7604, lng: -95.3698, city: 'Houston', state: 'TX', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-MIA-ATL-004',
    status: 'in_progress',
    pickupAddress: 'Miami, FL',
    deliveryAddress: 'Atlanta, GA',
    pickupLat: 25.7617,
    pickupLng: -80.1918,
    deliveryLat: 33.7490,
    deliveryLng: -84.3880,
    eta: 600, // 10 hours
    distanceLeftMiles: 650,
    assignedVehicleId: 4,
    carrierCompany: 'Southeast Express',
    route: [
      { lat: 25.7617, lng: -80.1918, city: 'Miami', state: 'FL', speed: 0 },
      { lat: 26.1224, lng: -80.1373, city: 'Fort Lauderdale', state: 'FL', speed: 60 },
      { lat: 28.5383, lng: -81.3792, city: 'Orlando', state: 'FL', speed: 68 },
      { lat: 30.3322, lng: -81.6557, city: 'Jacksonville', state: 'FL', speed: 70 },
      { lat: 33.7490, lng: -84.3880, city: 'Atlanta', state: 'GA', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-SEA-PDX-005',
    status: 'new',
    pickupAddress: 'Seattle, WA',
    deliveryAddress: 'Portland, OR',
    pickupLat: 47.6062,
    pickupLng: -122.3321,
    deliveryLat: 45.5051,
    deliveryLng: -122.6750,
    eta: null,
    distanceLeftMiles: null,
    assignedVehicleId: 5,
    carrierCompany: 'Northwest Carriers',
    route: [
      { lat: 47.6062, lng: -122.3321, city: 'Seattle', state: 'WA', speed: 0 },
      { lat: 47.0379, lng: -122.9007, city: 'Olympia', state: 'WA', speed: 0 },
      { lat: 45.5051, lng: -122.6750, city: 'Portland', state: 'OR', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-DEN-PHX-006',
    status: 'in_transit',
    pickupAddress: 'Denver, CO',
    deliveryAddress: 'Phoenix, AZ',
    pickupLat: 39.7392,
    pickupLng: -104.9903,
    deliveryLat: 33.4484,
    deliveryLng: -112.0740,
    eta: 480, // 8 hours
    distanceLeftMiles: 550,
    assignedVehicleId: 6,
    carrierCompany: 'Mountain West Transport',
    route: [
      { lat: 39.7392, lng: -104.9903, city: 'Denver', state: 'CO', speed: 0 },
      { lat: 38.8339, lng: -104.8214, city: 'Colorado Springs', state: 'CO', speed: 70 },
      { lat: 37.2296, lng: -107.8761, city: 'Durango', state: 'CO', speed: 66 },
      { lat: 35.1983, lng: -111.6513, city: 'Flagstaff', state: 'AZ', speed: 68 },
      { lat: 33.4484, lng: -112.0740, city: 'Phoenix', state: 'AZ', speed: 0 },
    ],
  },
  {
    orderNumber: 'TRK-BOS-DC-007',
    status: 'cancelled',
    pickupAddress: 'Boston, MA',
    deliveryAddress: 'Washington, DC',
    pickupLat: 42.3601,
    pickupLng: -71.0589,
    deliveryLat: 38.9072,
    deliveryLng: -77.0369,
    eta: null,
    distanceLeftMiles: null,
    assignedVehicleId: 7,
    carrierCompany: 'East Coast Express',
    route: [
      { lat: 42.3601, lng: -71.0589, city: 'Boston', state: 'MA', speed: 0 },
      { lat: 41.7658, lng: -72.6734, city: 'Hartford', state: 'CT', speed: 0 },
      { lat: 40.7128, lng: -74.0060, city: 'New York', state: 'NY', speed: 0 },
    ],
  },
];

export async function seedTrackingData() {
  try {
    console.log('Seeding tracking data...');

    // Clear existing data
    await db.delete(orderLocations);
    await db.delete(orders);

    // Create tracking orders and locations
    for (const delivery of seedDeliveries) {
      const { route, ...orderData } = delivery;

      // Insert tracking order
      const [order] = await db
        .insert(orders)
        .values({
          ...orderData,
          userId: 1, // Default user for seeded data
        })
        .returning();

      console.log(`Created tracking order: ${order.orderNumber}`);

      // Determine how much of the route to insert based on status
      let routeToInsert = route;
      
      if (order.status === 'delivered') {
        // Delivered - insert full route
        routeToInsert = route;
      } else if (order.status === 'cancelled') {
        // Cancelled - insert partial route (30-50%)
        const endIndex = Math.floor(route.length * (0.3 + Math.random() * 0.2));
        routeToInsert = route.slice(0, Math.max(2, endIndex));
      } else if (order.status === 'in_progress' || order.status === 'in_transit') {
        // Active deliveries - insert partial route (60-85%) to show truck in transit
        const endIndex = Math.floor(route.length * (0.6 + Math.random() * 0.25));
        routeToInsert = route.slice(0, Math.max(2, endIndex));
      } else if (order.status === 'new') {
        // Pending - insert only first point (at pickup location)
        routeToInsert = route.slice(0, 1);
      }

      // Insert GPS location history with calculated heading
      let timestamp = new Date(Date.now() - routeToInsert.length * 30 * 60 * 1000); // Start from hours ago

      for (let i = 0; i < routeToInsert.length; i++) {
        const point = routeToInsert[i];
        
        // For heading calculation, use next point from truncated route if available,
        // otherwise use next point from full route (for last point in truncated route)
        let nextPoint = routeToInsert[i + 1];
        if (!nextPoint && i + 1 < route.length) {
          // Last point in truncated route - use next point from full route for heading
          nextPoint = route[i + 1];
        }
        
        // Calculate heading to next point (if exists and not stationary)
        let heading = null;
        if (nextPoint && point.speed > 0) {
          heading = calculateHeading(point.lat, point.lng, nextPoint.lat, nextPoint.lng);
        }

        await db.insert(orderLocations).values({
          orderId: order.id,
          lat: point.lat,
          lng: point.lng,
          accuracy: 10,
          speed: point.speed,
          heading: heading,
          city: point.city,
          state: point.state,
        });

        timestamp = new Date(timestamp.getTime() + 30 * 60 * 1000); // Add 30 minutes
      }

      console.log(`  Added ${routeToInsert.length} GPS locations (${Math.round((routeToInsert.length / route.length) * 100)}% of route)`);
    }

    console.log('Tracking data seeded successfully!');
  } catch (error) {
    console.error('Error seeding tracking data:', error);
    throw error;
  }
}
