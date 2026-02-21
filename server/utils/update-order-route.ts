import { storage } from '../storage';
import { getDirectionsRoute } from './directions';

/**
 * Updates an order's route information using Google Directions API
 * This fetches the real road-based route and updates routePolyline and distanceMiles
 */
export async function updateOrderRoute(orderId: number): Promise<boolean> {
  const order = await storage.getOrder(orderId);
  
  if (!order) {
    console.error(`[Update Route] Order ${orderId} not found`);
    return false;
  }

  if (!order.pickupLat || !order.pickupLng || !order.deliveryLat || !order.deliveryLng) {
    console.error(`[Update Route] Order ${orderId} missing coordinates`);
    return false;
  }

  console.log(`[Update Route] Fetching route for Order ${order.orderNumber}...`);
  
  const directionsResult = await getDirectionsRoute(
    order.pickupLat,
    order.pickupLng,
    order.deliveryLat,
    order.deliveryLng
  );

  if (!directionsResult) {
    console.error(`[Update Route] Failed to get directions for Order ${orderId}`);
    return false;
  }

  await storage.updateOrder(orderId, {
    routePolyline: directionsResult.routePolyline,
    distanceMiles: directionsResult.distanceMiles,
    distanceLeftMiles: directionsResult.distanceMiles, // Reset to full distance
  });

  console.log(`[Update Route] ✓ Updated Order ${order.orderNumber}: ${directionsResult.distanceMiles} mi`);
  return true;
}

/**
 * Updates routes for all orders that are missing routePolyline
 */
export async function updateAllOrderRoutes(): Promise<void> {
  const allOrders = await storage.getOrders();
  const ordersNeedingRoutes = allOrders.filter(
    (order) => !order.routePolyline && 
    order.pickupLat && order.pickupLng && 
    order.deliveryLat && order.deliveryLng
  );

  console.log(`[Update Route] Found ${ordersNeedingRoutes.length} orders needing route updates`);

  for (const order of ordersNeedingRoutes) {
    await updateOrderRoute(order.id);
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log(`[Update Route] ✓ Completed updating ${ordersNeedingRoutes.length} orders`);
}
