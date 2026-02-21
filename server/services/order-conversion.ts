import { storage } from "../storage";
import { getDirectionsRoute } from "../utils/directions";
import { broadcastEvent } from "../websocket-utils";

/**
 * Converts an offer to an order when both driver and broker have confirmed.
 * This function is idempotent - it checks if an order was already created
 * and returns the existing order instead of creating a duplicate.
 * This ensures order creation works regardless of confirmation order
 * and prevents duplicate orders from retry attempts.
 */
export async function convertOfferToOrder(bidId: number) {
  const bid = await storage.getBid(bidId);
  if (!bid) {
    throw new Error("Bid not found");
  }

  // Check if order was already created for this bid (idempotency)
  if (bid.orderId) {
    const existingOrder = await storage.getOrder(bid.orderId);
    if (existingOrder) {
      return existingOrder; // Return existing order
    }
  }

  // Verify bid is approved (required for semi-auto mode)
  // AND both parties have confirmed
  const isApproved = bid.approvalStatus === 'approved';
  const bothConfirmed = 
    bid.driverStatus === 'accepted' && 
    bid.brokerStatus === 'confirmed';

  if (!isApproved) {
    console.log(`[Order Conversion] Bid #${bidId} not approved (status: ${bid.approvalStatus}), skipping order creation`);
    return null; // Bid must be approved first
  }

  if (!bothConfirmed) {
    return null; // Not ready for conversion yet
  }

  const offer = await storage.getOffer(bid.offerId);
  if (!offer) {
    throw new Error("Offer not found");
  }

  // Check if offer already has an order (idempotency guard #2)
  if (offer.orderId) {
    const existingOrder = await storage.getOrder(offer.orderId);
    if (existingOrder) {
      // Update bid with orderId for consistency
      if (!bid.orderId) {
        await storage.updateBid(bid.id, { orderId: existingOrder.id });
      }
      return existingOrder;
    }
  }

  // Generate unique order number
  const timestamp = Date.now();
  const orderNumber = `ORD-${bid.offerId}-${timestamp}`;

  // Get assigned vehicle for carrier company info
  let assignedVehicleId = bid.assignedVehicleId;
  let carrierCompany = null;
  
  if (assignedVehicleId) {
    const vehicle = await storage.getVehicle(assignedVehicleId);
    if (vehicle) {
      carrierCompany = vehicle.company;
    }
  }

  // Get accurate road-based route from Google Directions API
  let routePolyline = null;
  let accurateDistanceMiles = offer.distanceMiles || null;
  
  if (offer.pickupLat && offer.pickupLng && offer.deliveryLat && offer.deliveryLng) {
    const directionsResult = await getDirectionsRoute(
      offer.pickupLat,
      offer.pickupLng,
      offer.deliveryLat,
      offer.deliveryLng
    );
    
    if (directionsResult) {
      routePolyline = directionsResult.routePolyline;
      accurateDistanceMiles = directionsResult.distanceMiles;
    }
  }

  // Create order from offer - copy ALL detailed fields
  const order = await storage.createOrder({
    userId: bid.userId,
    organizationId: bid.organizationId,
    orderNumber,
    status: 'new',
    
    // Assignment
    assignedDriverId: bid.assignedDriverId || null,
    assignedVehicleId: assignedVehicleId || null,
    carrierCompany: carrierCompany,
    brokerCompany: null, // Can be set later by tracker
    
    // Pickup details - copy from offer
    pickupAddress: offer.pickupAddress,
    pickupCity: offer.pickupCity || null,
    pickupState: offer.pickupState || null,
    pickupLat: offer.pickupLat || null,
    pickupLng: offer.pickupLng || null,
    pickupCompany: null, // Can be set later by tracker
    pickupContactName: offer.pickupContactName || null,
    pickupContactPhone: offer.pickupContactPhone || null,
    pickupContactEmail: offer.pickupContactEmail || null,
    pickupZipCode: offer.pickupZipCode || null,
    pickupDate: offer.pickupDate || new Date(),
    pickupActualDate: null,
    pickupNotes: null,
    
    // Delivery details - copy from offer
    deliveryAddress: offer.deliveryAddress,
    deliveryCity: offer.deliveryCity || null,
    deliveryState: offer.deliveryState || null,
    deliveryLat: offer.deliveryLat || null,
    deliveryLng: offer.deliveryLng || null,
    deliveryCompany: null, // Can be set later by tracker
    deliveryContactName: offer.deliveryContactName || null,
    deliveryContactPhone: offer.deliveryContactPhone || null,
    deliveryContactEmail: offer.deliveryContactEmail || null,
    deliveryZipCode: offer.deliveryZipCode || null,
    deliveryDate: offer.deliveryDate || null,
    deliveryActualDate: null,
    deliveryNotes: null,
    
    // Cargo details - copy from offer
    cargoDescription: offer.cargoDescription || null,
    cargoWeight: offer.cargoWeight || null,
    cargoValue: offer.cargoValue || null,
    piecesCount: offer.piecesCount || 1,
    
    // Pricing - use approved_price first (dispatcher adjusted), then broker_price, then original
    totalPrice: bid.approvedPrice || bid.brokerPrice || bid.price,
    
    // Tracking fields - initialize empty
    currentLat: null,
    currentLng: null,
    currentHeading: null,
    currentSpeed: null,
    routePolyline: routePolyline,
    eta: null,
    distanceMiles: accurateDistanceMiles,
    distanceLeftMiles: accurateDistanceMiles, // Initially equals total distance
    lastLocationUpdate: null,
    
    // Special instructions
    specialInstructions: null,
  });

  // CRITICAL: Atomic compare-and-set to link order to offer
  // Only succeeds if offer.orderId is still NULL (prevents concurrent order creation)
  const wasLinked = await storage.atomicSetOfferOrder(bid.offerId, order.id);
  
  if (!wasLinked) {
    // Another request already linked an order to this offer
    // Delete our newly created order and return the existing one
    await storage.deleteOrder(order.id);
    
    // Fetch the existing order
    const refreshedOffer = await storage.getOffer(bid.offerId);
    if (refreshedOffer?.orderId) {
      const existingOrder = await storage.getOrder(refreshedOffer.orderId);
      if (existingOrder) {
        // Update bid with existing orderId for consistency
        await storage.updateBid(bidId, { orderId: existingOrder.id });
        return existingOrder;
      }
    }
    throw new Error('Concurrent order creation detected, but existing order not found');
  }

  // Successfully linked order to offer, now update bid with orderId and mark as completed
  await storage.updateBid(bidId, {
    orderId: order.id,
    status: 'completed', // Bid lifecycle complete - order created
  });

  // Link all broker messages from this bid to the order
  const messagesLinked = await storage.linkMessagesToOrder(bidId, order.id);
  if (messagesLinked > 0) {
    console.log(`[Order Conversion] Linked ${messagesLinked} broker messages to order #${order.id}`);
  }

  // Link all documents from this bid to the order
  const documentsLinked = await storage.linkDocumentsToOrder(bidId, order.id);
  if (documentsLinked > 0) {
    console.log(`[Order Conversion] Linked ${documentsLinked} documents to order #${order.id}`);
  }

  // Send WebSocket event to driver about bid conversion to order
  if (bid.assignedDriverId) {
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'bid_converted_to_order',
      entityType: 'order',
      entityId: order.id,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId: bid.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        driverId: bid.assignedDriverId,
        status: order.status,
        pickupAddress: order.pickupAddress,
        deliveryAddress: order.deliveryAddress,
        totalPrice: order.totalPrice,
        distanceMiles: order.distanceMiles,
        message: 'Your bid has been confirmed and converted to an active order!',
      },
    });
  }

  return order;
}
