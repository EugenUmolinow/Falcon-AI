import { Router } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import { z } from "zod";
import { storage } from "../storage";
import { insertBidSchema, orderDocuments, brokerMessages } from "@shared/schema";
import { validateRequest } from "../middleware/validation";
import { authMiddleware } from "../middleware/auth";
import { convertOfferToOrder } from "../services/order-conversion";
import { broadcastEvent } from "../websocket-utils";
import { EmailService } from "../services/email-service";
import { sendEmailViaBroker, sendBidEmailToBroker } from "../services/gmail-send-service";
import { notifyBidStatusChange, notifyDriverBidAssigned } from "../services/notification-service";
import { db } from "../db";
import { brokers, organizations, dispatchSettings, users } from "@shared/schema";
import { replaceTemplateVariables } from "../utils/template-variables";
import { eq, and, sql } from "drizzle-orm";
import { uploadToObjectStorage, buildOrgPath, getObjectUrl, deleteObject } from "../services/object-storage-service";
import { canManageDocuments } from "../middleware/license";
import { calculateRouteDistance } from "../services/route-distance-service";

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();
router.use(authMiddleware);

// GET /api/bids/unread-messages - Get unread broker message counts per bid
router.get("/unread-messages", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    
    // Get unread incoming message counts grouped by bidId
    const result = await db
      .select({
        bidId: brokerMessages.bidId,
        count: sql<number>`count(*)::int`,
      })
      .from(brokerMessages)
      .where(
        and(
          organizationId ? eq(brokerMessages.organizationId, organizationId) : sql`true`,
          eq(brokerMessages.direction, 'incoming'),
          eq(brokerMessages.isRead, false),
          sql`${brokerMessages.bidId} IS NOT NULL`
        )
      )
      .groupBy(brokerMessages.bidId);
    
    // Convert to object { bidId: count }
    const unreadCounts: Record<number, number> = {};
    for (const row of result) {
      if (row.bidId) {
        unreadCounts[row.bidId] = row.count;
      }
    }
    
    res.json(unreadCounts);
  } catch (error) {
    console.error("Get unread messages error:", error);
    res.status(500).json({ error: "Failed to fetch unread message counts" });
  }
});

// POST /api/bids/:id/mark-messages-read - Mark all broker messages for a bid as read
router.post("/:id/mark-messages-read", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    // Mark all incoming messages for this bid as read
    const result = await db
      .update(brokerMessages)
      .set({ isRead: true })
      .where(
        and(
          eq(brokerMessages.bidId, bidId),
          eq(brokerMessages.direction, 'incoming'),
          eq(brokerMessages.isRead, false),
          organizationId ? eq(brokerMessages.organizationId, organizationId) : sql`true`
        )
      );
    
    res.json({ success: true });
  } catch (error) {
    console.error("Mark messages read error:", error);
    res.status(500).json({ error: "Failed to mark messages as read" });
  }
});

// GET /api/bids
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userRole = req.user?.role;
    const currentUserId = req.user?.id;
    const { offerId, carrierId, page, limit, dispatcherId } = req.query;
    
    // Determine userId filter:
    // - For non-admins: always filter by their own userId (they see only their bids)
    // - For admins: use dispatcherId from query if provided, otherwise show all
    let userIdFilter: number | undefined;
    if (userRole !== 'admin') {
      // Non-admin sees only their own bids
      userIdFilter = currentUserId;
    } else if (dispatcherId && dispatcherId !== 'all') {
      // Admin with dispatcher filter selected
      userIdFilter = parseInt(dispatcherId as string);
    }
    // If admin without filter - userIdFilter stays undefined (show all)
    
    console.log(`[Bids API] GET /api/bids - user: ${currentUserId || 'NOT_AUTH'}, role: ${userRole}, orgId: ${organizationId}, page: ${page}, limit: ${limit}, userIdFilter: ${userIdFilter}`);
    
    const result = await storage.getBids(
      offerId ? parseInt(offerId as string) : undefined,
      carrierId ? parseInt(carrierId as string) : undefined,
      organizationId,
      page ? parseInt(page as string) : undefined,
      limit ? parseInt(limit as string) : undefined,
      userIdFilter
    );
    
    res.json(result);
  } catch (error) {
    console.error("Get bids error:", error);
    res.status(500).json({ error: "Failed to fetch bids" });
  }
});

// GET /api/bids/:id
router.get("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const bid = await storage.getBid(id, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    res.json({ bid });
  } catch (error) {
    console.error("Get bid error:", error);
    res.status(500).json({ error: "Failed to fetch bid" });
  }
});

// GET /api/bids/:id/distance - Calculate route distance using Google Maps API
router.get("/:id/distance", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const bid = await storage.getBid(id, organizationId);
    if (!bid || !bid.offer) {
      return res.status(404).json({ error: "Bid or offer not found" });
    }
    
    const { pickupCity, pickupState, deliveryCity, deliveryState } = bid.offer;
    
    if (!pickupCity || !pickupState || !deliveryCity || !deliveryState) {
      return res.status(400).json({ error: "Incomplete route information" });
    }
    
    const origin = `${pickupCity}, ${pickupState}`;
    const destination = `${deliveryCity}, ${deliveryState}`;
    
    const distanceResult = await calculateRouteDistance(origin, destination);
    
    if (!distanceResult) {
      return res.status(500).json({ error: "Failed to calculate route distance" });
    }
    
    res.json({
      distanceMiles: distanceResult.distanceMiles,
      distanceMeters: distanceResult.distanceMeters,
      durationSeconds: distanceResult.durationSeconds,
      durationText: distanceResult.durationText,
    });
  } catch (error) {
    console.error("Calculate bid distance error:", error);
    res.status(500).json({ error: "Failed to calculate distance" });
  }
});

// POST /api/bids - Enhanced with broker/driver pricing
const createBidSchema = insertBidSchema.pick({
  offerId: true,
  price: true,
  brokerPrice: true,
  driverPrice: true,
  margin: true,
  marginPercent: true,
  assignedDriverId: true,
  assignedVehicleId: true,
  equipmentType: true,
  notes: true,
}).extend({
  customBodyText: z.string().optional(), // Editable content for styled email template (not stored in DB)
});

router.post("/", validateRequest(createBidSchema), async (req, res) => {
  console.log('[Bid Creation] ========== POST /api/bids endpoint hit ==========');
  console.log('[Bid Creation] Request body:', JSON.stringify(req.body, null, 2));
  console.log('[Bid Creation] User ID:', req.user?.id);
  console.log('[Bid Creation] Organization ID:', req.user?.organizationId);
  
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      console.log('[Bid Creation] ✗ Unauthorized - no user');
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get any carrier from the organization (all users in org can use org's carriers)
    const carriers = await storage.getCarriersByOrganization(organizationId);
    if (!carriers || carriers.length === 0) {
      return res.status(400).json({ error: "No carrier profile found for this organization" });
    }

    // Use the first carrier of the organization
    const carrier = carriers[0];

    const bid = await storage.createBid({
      ...req.body,
      userId: req.user.id,
      carrierId: carrier.id,
      organizationId: req.user?.organizationId ?? null,
    });

    // Get offer details for email and notes generation
    const offer = await storage.getOffer(bid.offerId, organizationId);
    
    // Auto-generate notes if not provided by user
    if (!bid.notes && offer) {
      // Get broker info
      const broker = await db.query.brokers.findFirst({
        where: eq(brokers.email, offer.brokerEmail || '')
      });
      
      // Get vehicle info if assigned
      let vehicleInfo = 'N/A';
      let truckDistanceMiles: number | undefined;
      if (bid.assignedVehicleId) {
        const vehicle = await storage.getVehicle(bid.assignedVehicleId, organizationId);
        if (vehicle) {
          const make = vehicle.make || '';
          const model = vehicle.model || '';
          vehicleInfo = `${make} ${model}`.trim() || 'Vehicle';
          
          // Calculate distance if GPS available
          if (vehicle.lat && vehicle.lng && offer.pickupLat && offer.pickupLng) {
            const R = 3959; // Earth radius in miles
            const dLat = (offer.pickupLat - vehicle.lat) * Math.PI / 180;
            const dLng = (offer.pickupLng - vehicle.lng) * Math.PI / 180;
            const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                      Math.cos(vehicle.lat * Math.PI / 180) * Math.cos(offer.pickupLat * Math.PI / 180) *
                      Math.sin(dLng/2) * Math.sin(dLng/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            truckDistanceMiles = R * c;
          }
        }
      }
      
      // Calculate ETA
      let eta = 'N/A';
      if (offer.distanceMiles) {
        const hours = offer.distanceMiles / 50;
        if (hours < 1) {
          eta = `${Math.ceil(hours * 60)} minutes`;
        } else if (hours < 24) {
          eta = `${Math.ceil(hours)} hours`;
        } else {
          const days = Math.ceil(hours / 24);
          eta = `${days} ${days === 1 ? 'day' : 'days'}`;
        }
      }
      
      // Format truck distance
      const truckDistance = truckDistanceMiles !== undefined 
        ? `${Math.round(truckDistanceMiles)} mi` 
        : 'N/A mi';
      
      // Generate auto notes
      const autoNotes = `Dear ${broker?.name || 'Broker'},

We can cover your load from ${offer.pickupCity}, ${offer.pickupState} to ${offer.deliveryCity}, ${offer.deliveryState}.

Route: ${offer.pickupCity}, ${offer.pickupState} → ${offer.deliveryCity}, ${offer.deliveryState}

RATE: $${(bid.brokerPrice || bid.price || 0).toFixed(2)}
Route: ${offer.distanceMiles ? Math.round(offer.distanceMiles) : 'N/A'} miles
Truck: ${vehicleInfo} is ${truckDistance} away
ETA: ${eta}`;
      
      // Update bid with auto-generated notes
      await storage.updateBid(bid.id, { notes: autoNotes });
      bid.notes = autoNotes;
    }
    
    console.log(`[Bid Creation] Offer ID: ${bid.offerId}`);
    console.log(`[Bid Creation] Offer found: ${!!offer}`);
    console.log(`[Bid Creation] Broker email: ${offer?.brokerEmail || 'MISSING'}`);
    
    // Broadcast WebSocket event if bid is assigned to a driver
    if (bid.assignedDriverId && offer) {
      const driver = await storage.getDriver(bid.assignedDriverId, organizationId);
      
      broadcastEvent({
        id: 0,
        organizationId: bid.organizationId ?? 1,
        type: 'driver_bid_assigned',
        entityType: 'bid',
        entityId: bid.id,
        userId: req.user.id,
        createdAt: new Date(),
        isArchived: false,
        data: {
          bidId: bid.id,
          offerId: bid.offerId,
          driverId: bid.assignedDriverId,
          driverName: driver ? `${driver.firstName} ${driver.lastName}` : 'Unknown',
          driverPrice: bid.driverPrice,
          brokerPrice: bid.brokerPrice,
          pickup: `${offer.pickupCity}, ${offer.pickupState}`,
          delivery: `${offer.deliveryCity}, ${offer.deliveryState}`,
        },
      });
    }

    // Send email to broker with bid details
    // FALLBACK: If offer.brokerEmail is empty but brokerId exists, get email from brokers table
    let brokerEmailToUse = offer?.brokerEmail || null;
    let broker = null;
    
    if (offer) {
      if (offer.brokerEmail) {
        // Primary: Get broker by email from offer
        console.log(`[Bid Creation] Looking for broker with email: ${offer.brokerEmail}`);
        broker = await db.query.brokers.findFirst({
          where: eq(brokers.email, offer.brokerEmail)
        });
      } else if (offer.brokerId) {
        // Fallback: Get broker by brokerId when offer.brokerEmail is empty
        console.log(`[Bid Creation] offer.brokerEmail is empty, falling back to brokerId: ${offer.brokerId}`);
        broker = await db.query.brokers.findFirst({
          where: eq(brokers.id, offer.brokerId)
        });
        if (broker?.email) {
          brokerEmailToUse = broker.email;
          console.log(`[Bid Creation] Found broker email via brokerId: ${brokerEmailToUse}`);
        }
      }
    }
    
    if (offer && brokerEmailToUse && broker) {
      try {
        console.log(`[Bid Creation] Broker ID: ${broker.id}, Name: ${broker.name}`);
        console.log(`[Bid Creation] Sending email to broker: ${broker.email}`);
        
        // Build pricing object for email
        const pricing = {
          brokerPrice: bid.brokerPrice || bid.price || 0,
          driverPrice: bid.driverPrice || 0,
          distanceMiles: offer.distanceMiles || 0,
        };
        
        // Send email via Gmail with full vehicle info
        const result = await sendBidEmailToBroker({
          userId: req.user.id,
          organizationId,
          bidId: bid.id,
          brokerId: broker.id,
          brokerEmail: broker.email,
          brokerReplyToEmail: offer.brokerReplyToEmail || broker.replyToEmail || null, // Priority: offer → broker → null
          brokerName: broker.name || undefined,
          offerDetails: {
            pickupCity: offer.pickupCity || "Unknown",
            pickupState: offer.pickupState || "",
            deliveryCity: offer.deliveryCity || "Unknown",
            deliveryState: offer.deliveryState || "",
            cargoDescription: offer.cargoDescription || undefined,
            distanceMiles: offer.distanceMiles || pricing.distanceMiles,
            pickupLat: offer.pickupLat || undefined,
            pickupLng: offer.pickupLng || undefined,
            originalSubject: offer.originalSubject || null, // For Gmail threading
            orderNumber: offer.orderNumber || null, // Broker's load ID for email text
            weight: offer.cargoWeight || null, // Cargo weight in lbs
            equipment: offer.vehicleRequired || offer.loadType || null, // Equipment type
            dims: offer.cargoDimensions || null, // Cargo dimensions
          },
          bidDetails: {
            brokerPrice: pricing.brokerPrice,
            vehicleType: offer.vehicleRequired || undefined,
            notes: bid.notes || undefined,
            assignedVehicleId: bid.assignedVehicleId || undefined,
            customBodyText: req.body.customBodyText || undefined, // Editable content for styled email
          },
          inReplyTo: offer.gmailMessageId || null,
          useStyledTemplate: true, // Use auto-dispatch style template for manual bids
        });
        
        const emailSent = result.success;
        
        if (emailSent) {
          console.log(`[Bid Creation] ✓ Email sent successfully to ${broker.email}`);
          
          // Save sentFromEmail for consistent future replies
          if (result.sentFromEmail) {
            await storage.updateBid(bid.id, { sentFromEmail: result.sentFromEmail });
            bid.sentFromEmail = result.sentFromEmail;
            console.log(`[Bid Creation] ✓ Saved sentFromEmail: ${result.sentFromEmail}`);
          }
        } else {
          console.error(`[Bid Creation] ✗ Failed to send email to ${broker.email}`);
        }
      } catch (emailError) {
        console.error('[Bid Creation] ✗ Email send error:', emailError);
        // Don't fail the bid creation if email fails
      }
    } else {
      console.log(`[Bid Creation] Skipping email - offer: ${!!offer}, brokerEmail: ${brokerEmailToUse || 'NONE'}, broker: ${!!broker}`);
    }

    res.status(201).json({ bid });
  } catch (error) {
    console.error("Create bid error:", error);
    res.status(500).json({ error: "Failed to create bid" });
  }
});

// PATCH /api/bids/:id/status - Update bid status with validation
router.patch("/:id/status", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const { status } = req.body;

    // Validate status value
    const allowedStatuses = ['pending', 'accepted', 'rejected'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ 
        error: "Invalid status. Allowed values: pending, accepted, rejected" 
      });
    }

    // Get current bid to verify ownership
    const currentBid = await storage.getBid(id, organizationId);
    if (!currentBid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Update bid status
    const bid = await storage.updateBid(id, { status });
    if (!bid) {
      return res.status(500).json({ error: "Failed to update bid status" });
    }

    // Broadcast WebSocket event for real-time updates
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'bid_status_changed',
      entityType: 'bid',
      entityId: bid.id,
      userId: req.user.id,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId: bid.id,
        oldStatus: currentBid.status,
        newStatus: status,
        userId: req.user.id,
      },
    });

    // Send notification for bid status change
    if (currentBid.status !== status) {
      await notifyBidStatusChange(bid, currentBid.status, status);
    }

    console.log(`[Bid Status Update] Bid #${id} status changed from "${currentBid.status}" to "${status}" by user #${req.user.id}`);

    res.json({ bid });
  } catch (error) {
    console.error("Update bid status error:", error);
    res.status(500).json({ error: "Failed to update bid status" });
  }
});

// PATCH /api/bids/:id
router.patch("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const bid = await storage.updateBid(id, req.body);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    res.json({ bid });
  } catch (error) {
    console.error("Update bid error:", error);
    res.status(500).json({ error: "Failed to update bid" });
  }
});

// DELETE /api/bids/:id
router.delete("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const deleted = await storage.deleteBid(id);
    if (!deleted) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    res.json({ message: "Bid deleted successfully" });
  } catch (error) {
    console.error("Delete bid error:", error);
    res.status(500).json({ error: "Failed to delete bid" });
  }
});

// POST /api/bids/:id/broker-confirm - Broker confirms a bid
router.post("/:id/broker-confirm", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Check if already confirmed or rejected
    if (bid.brokerStatus === 'confirmed') {
      return res.status(400).json({ error: "Bid already confirmed by broker" });
    }
    if (bid.brokerStatus === 'rejected') {
      return res.status(400).json({ error: "Cannot confirm a rejected bid" });
    }

    // Update broker status to confirmed
    const updatedBid = await storage.updateBid(bidId, {
      brokerStatus: 'confirmed',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Broadcast broker confirmation event
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'bid_broker_confirmed',
      entityType: 'bid',
      entityId: bidId,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId,
        brokerStatus: 'confirmed',
        driverStatus: updatedBid.driverStatus,
      },
    });

    // Send notification for broker confirmation
    await notifyBidStatusChange(updatedBid, bid.brokerStatus || 'pending', 'confirmed');

    // Check if both driver and broker have confirmed
    // If both confirmed, convert offer to order
    const order = await convertOfferToOrder(bidId);
    
    if (order) {
      // Both parties confirmed - order created
      // Broadcast order creation event
      broadcastEvent({
        id: 0,
        organizationId: order.organizationId ?? bid.organizationId ?? 1,
        type: 'order_created',
        entityType: 'order',
        entityId: order.id,
        userId: bid.userId,
        createdAt: new Date(),
        isArchived: false,
        data: {
          orderId: order.id,
          bidId,
          offerId: bid.offerId,
          assignedDriverId: bid.assignedDriverId,
          orderNumber: order.orderNumber,
        },
      });

      return res.json({
        message: "Bid confirmed successfully and order created",
        bid: updatedBid,
        order,
        bothConfirmed: true,
      });
    }

    // Broker confirmed but driver hasn't accepted yet
    res.json({
      message: "Bid confirmed successfully",
      bid: updatedBid,
      bothConfirmed: false,
    });
  } catch (error) {
    console.error("Broker confirm error:", error);
    res.status(500).json({ error: "Failed to confirm bid" });
  }
});

// POST /api/bids/:id/broker-reject - Broker rejects a bid
router.post("/:id/broker-reject", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Check if already confirmed
    if (bid.brokerStatus === 'confirmed') {
      return res.status(400).json({ 
        error: "Cannot reject an already confirmed bid" 
      });
    }

    // Update broker status to rejected
    const updatedBid = await storage.updateBid(bidId, {
      brokerStatus: 'rejected',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Broadcast broker rejection event
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'bid_broker_rejected',
      entityType: 'bid',
      entityId: bidId,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId,
        brokerStatus: 'rejected',
        driverStatus: updatedBid.driverStatus,
      },
    });

    // Send notification for broker rejection
    await notifyBidStatusChange(updatedBid, bid.brokerStatus || 'pending', 'rejected');

    res.json({
      message: "Bid rejected successfully",
      bid: updatedBid,
    });
  } catch (error) {
    console.error("Broker reject error:", error);
    res.status(500).json({ error: "Failed to reject bid" });
  }
});

// POST /api/bids/:id/driver-confirm - Dispatcher confirms a bid on behalf of driver
router.post("/:id/driver-confirm", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Check if already accepted or rejected
    if (bid.driverStatus === 'accepted') {
      return res.status(400).json({ error: "Bid already accepted by driver" });
    }
    if (bid.driverStatus === 'rejected') {
      return res.status(400).json({ error: "Cannot confirm a rejected bid" });
    }

    // Update driver status to accepted
    const updatedBid = await storage.updateBid(bidId, {
      driverStatus: 'accepted',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Broadcast driver confirmation event
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'driver_accepted_bid',
      entityType: 'bid',
      entityId: bidId,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId,
        driverStatus: 'accepted',
        brokerStatus: updatedBid.brokerStatus,
      },
    });

    // Send notification for driver confirmation
    await notifyBidStatusChange(updatedBid, bid.driverStatus || 'pending', 'driver_confirmed');

    // Check if both driver and broker have confirmed
    // If both confirmed, convert offer to order
    const order = await convertOfferToOrder(bidId);
    
    if (order) {
      // Both parties confirmed - order created
      // Broadcast order creation event
      broadcastEvent({
        id: 0,
        organizationId: order.organizationId ?? bid.organizationId ?? 1,
        type: 'order_created',
        entityType: 'order',
        entityId: order.id,
        userId: bid.userId,
        createdAt: new Date(),
        isArchived: false,
        data: {
          orderId: order.id,
          bidId,
          offerId: bid.offerId,
          assignedDriverId: bid.assignedDriverId,
          orderNumber: order.orderNumber,
        },
      });

      return res.json({
        message: "Bid confirmed on behalf of driver successfully and order created",
        bid: updatedBid,
        order,
        bothConfirmed: true,
      });
    }

    // Driver accepted but broker hasn't confirmed yet
    res.json({
      message: "Bid confirmed on behalf of driver successfully",
      bid: updatedBid,
      bothConfirmed: false,
    });
  } catch (error) {
    console.error("Driver confirm error:", error);
    res.status(500).json({ error: "Failed to confirm bid on behalf of driver" });
  }
});

// GET /api/bids/:id/documents - Get all documents for a bid
router.get("/:id/documents", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Validate that bid belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    const documents = await db.select()
      .from(orderDocuments)
      .where(eq(orderDocuments.bidId, bidId));

    res.json({ documents });
  } catch (error) {
    console.error("Get bid documents error:", error);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

// POST /api/bids/:id/documents - Upload a document to a bid
router.post("/:id/documents", upload.single("file"), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Validate that bid belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { notes } = req.body;
    const user = (req as any).user;
    const userType = user.licenseType === 'tracker' || user.licenseType === 'tracker_full' ? 'tracker' : 'dispatcher';

    // Generate storage key with organization isolation
    const filename = `${Date.now()}_${nanoid(8)}_${req.file.originalname}`;
    const storageKey = buildOrgPath(organizationId, `bids/${bidId}`, filename);

    // Upload to Object Storage with organization metadata
    await uploadToObjectStorage(storageKey, req.file.buffer, req.file.mimetype, organizationId, user.id);

    // Create document record (no type categorization for bids, just generic "file")
    const [document] = await db.insert(orderDocuments).values({
      bidId,
      orderId: null,
      documentType: 'file', // Generic type for bid documents
      fileName: req.file.originalname,
      fileUrl: storageKey,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: user.id,
      uploadedByType: userType,
      notes,
      status: 'pending',
    }).returning();

    console.log(`[Bid Document Upload] User #${user.id} (${userType}) uploaded file for bid #${bidId}: ${req.file.originalname}`);

    res.status(201).json({ document });
  } catch (error) {
    console.error("Upload bid document error:", error);
    res.status(500).json({ error: "Failed to upload document" });
  }
});

// GET /api/bids/:id/documents/:docId/download - Download a bid document
router.get("/:id/documents/:docId/download", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);
    
    if (isNaN(bidId) || isNaN(docId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }

    // Validate that bid belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Get document record
    const [document] = await db.select()
      .from(orderDocuments)
      .where(and(
        eq(orderDocuments.id, docId),
        eq(orderDocuments.bidId, bidId)
      ));

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Download file from Object Storage with organization validation
    const fileBuffer = await getObjectUrl(document.fileUrl, organizationId);

    // Set response headers
    res.set({
      'Content-Type': document.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${document.fileName}"`,
      'Content-Length': fileBuffer.length.toString(),
    });

    res.send(fileBuffer);
    console.log(`[Bid Document Download] User #${req.user?.id} downloaded ${document.fileName} from bid #${bidId}`);
  } catch (error) {
    console.error("Download bid document error:", error);
    res.status(500).json({ error: "Failed to download document" });
  }
});

// DELETE /api/bids/:id/documents/:docId - Delete a bid document
router.delete("/:id/documents/:docId", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);
    
    if (isNaN(bidId) || isNaN(docId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }

    const user = (req as any).user;

    // Check permissions
    if (!canManageDocuments(user.licenseType)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    // Validate that bid belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Get document first to retrieve storageKey
    const [document] = await db.select()
      .from(orderDocuments)
      .where(and(
        eq(orderDocuments.id, docId),
        eq(orderDocuments.bidId, bidId)
      ));

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Delete from Object Storage first (with organization validation)
    try {
      await deleteObject(document.fileUrl, organizationId);
      console.log(`[Bid Document Delete] Deleted file from Object Storage: ${document.fileUrl}`);
    } catch (error) {
      console.error(`[Bid Document Delete] Failed to delete from Object Storage:`, error);
      // Continue with database deletion even if Object Storage deletion fails
    }

    // Delete from database
    await db.delete(orderDocuments)
      .where(eq(orderDocuments.id, docId));

    console.log(`[Bid Document Delete] User #${user.id} deleted ${document.fileName} from bid #${bidId}`);
    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Delete bid document error:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

// GET /api/bids/:id/messages - Get all broker messages for a bid
router.get("/:id/messages", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);

    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Verify bid exists and belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Get all broker messages for this bid with organization isolation
    const messages = await storage.getBrokerMessages({ 
      bidId,
      organizationId 
    });

    res.json({ messages });
  } catch (error) {
    console.error("Get bid messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/bids/:id/messages - Send a message to broker with attachments
router.post("/:id/messages", upload.array('attachments', 10), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const { body } = req.body;
    const files = req.files as Express.Multer.File[];

    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Require either body or attachments
    if (!body?.trim() && (!files || files.length === 0)) {
      return res.status(400).json({ error: "Message body or attachments required" });
    }

    // Verify bid exists and belongs to organization
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Get offer details for broker email
    const offer = await storage.getOffer(bid.offerId);
    if (!offer || !offer.brokerEmail) {
      return res.status(400).json({ error: "Broker email not found for this bid" });
    }

    // Get fromEmail - PRIORITY: bid.sentFromEmail > organization.emailAddress > fallback
    // This ensures replies are sent from the same email that sent the original bid
    let fromEmail = 'dispatcher@example.com'; // Fallback
    if (bid.sentFromEmail) {
      fromEmail = bid.sentFromEmail;
      console.log(`[Bid Message] Using bid.sentFromEmail for consistency: ${fromEmail}`);
    } else if (organizationId) {
      const org = await db.query.organizations.findFirst({
        where: eq(organizations.id, organizationId)
      });
      if (org?.emailAddress) {
        fromEmail = org.emailAddress;
        console.log(`[Bid Message] Using organization email: ${fromEmail}`);
      }
    }

    // Process attachments if any
    const attachments: Array<{
      fileName: string;
      fileUrl: string;
      fileSize: number;
      mimeType: string;
      uploadedAt: string;
    }> = [];

    const attachmentsForEmail: Array<{
      fileName: string;
      fileUrl: string;
      fileSize: number;
      mimeType: string;
      uploadedAt: string;
      buffer: Buffer;
    }> = [];

    if (files && files.length > 0) {
      for (const file of files) {
        // Generate storage key with organization isolation
        const filename = `${Date.now()}_${nanoid(8)}_${file.originalname}`;
        const storageKey = buildOrgPath(organizationId, `broker-messages/bid-${bidId}`, filename);

        // Upload to Object Storage with organization metadata
        await uploadToObjectStorage(storageKey, file.buffer, file.mimetype, organizationId, undefined);

        // For database - store metadata only
        attachments.push({
          fileName: file.originalname,
          fileUrl: storageKey,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploadedAt: new Date().toISOString(),
        });

        // For email - include buffer from uploaded file
        attachmentsForEmail.push({
          fileName: file.originalname,
          fileUrl: storageKey,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploadedAt: new Date().toISOString(),
          buffer: file.buffer,
        });
      }
    }

    // Load organization email signature from dispatch settings
    let emailSignature = "";
    if (organizationId) {
      const settings = await db.query.dispatchSettings.findFirst({
        where: eq(dispatchSettings.organizationId, organizationId)
      });
      if (settings?.emailSignature) {
        emailSignature = replaceTemplateVariables(settings.emailSignature, {
          organizationId,
          offerId: offer.id,
          bidId,
        });
      }
    }
    
    // Build email body with signature
    const emailBody = emailSignature 
      ? `${body}<br><br>---<br>${emailSignature}`
      : body;
    
    // Find last message (incoming OR outgoing) to properly thread the email
    // Priority: last message with gmailMessageId > offer.gmailMessageId
    let inReplyToMessageId: string | null = offer.gmailMessageId || null;
    
    const existingMessages = await storage.getBrokerMessages({ bidId, organizationId });
    // Find last message with gmailMessageId (any direction) for proper threading within bid conversation
    const lastMessageWithId = existingMessages
      .filter(m => m.gmailMessageId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    
    if (lastMessageWithId?.gmailMessageId) {
      inReplyToMessageId = lastMessageWithId.gmailMessageId;
      console.log(`[Bid Message] Using last bid message gmailMessageId: ${inReplyToMessageId} (${lastMessageWithId.direction})`);
    } else {
      console.log(`[Bid Message] No bid messages found, using offer gmailMessageId: ${inReplyToMessageId}`);
    }
    
    // Subject logic:
    // - If continuing conversation (lastMessageWithId exists) → preserve subject for Gmail threading
    // - If first message → use short clean format like auto-dispatch: "Bid $X: City → City"
    let emailSubject: string;
    if (lastMessageWithId?.subject) {
      // Continue existing conversation - preserve subject for proper Gmail threading
      const lastSubject = lastMessageWithId.subject;
      emailSubject = lastSubject.toLowerCase().startsWith('re:') 
        ? lastSubject 
        : `Re: ${lastSubject}`;
      console.log(`[Bid Message] Reply in thread: "${emailSubject}"`);
    } else {
      // First message - use clean short format (same as auto-dispatch)
      const bidPrice = bid.price ? Math.round(bid.price) : 0;
      emailSubject = `Bid $${bidPrice}: ${offer.pickupCity || 'Unknown'}, ${offer.pickupState || ''} → ${offer.deliveryCity || 'Unknown'}, ${offer.deliveryState || ''}`;
      console.log(`[Bid Message] New conversation: "${emailSubject}"`);
    }
    
    // Determine userId to use for sending - prefer original sender's userId for Gmail token consistency
    let sendingUserId = req.user?.id || 0;
    if (bid.sentFromEmail) {
      // Find user by email to use their Gmail token for consistent threading
      const senderUser = await db.query.users.findFirst({
        where: eq(users.email, bid.sentFromEmail)
      });
      if (senderUser) {
        sendingUserId = senderUser.id;
        console.log(`[Bid Message] Using original sender userId: ${sendingUserId} (${bid.sentFromEmail})`);
      }
    }
    
    const result = await sendEmailViaBroker({
      userId: sendingUserId,
      organizationId: organizationId,
      toEmail: offer.brokerEmail,
      subject: emailSubject,
      body: emailBody,
      inReplyTo: inReplyToMessageId,
      bidId: bidId,
      offerId: offer.id,
      brokerId: offer.brokerId,
      attachments: attachmentsForEmail.length > 0 ? attachmentsForEmail : undefined,
    });

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to send email" });
    }

    // Broadcast WebSocket event
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? 1,
      type: 'broker_message_sent',
      entityType: 'bid',
      entityId: bidId,
      userId: req.user?.id || null,
      data: {
        bidId: bidId,
        messageId: result.brokerMessageId,
        from: fromEmail,
        to: offer.brokerEmail,
      },
      isArchived: false,
      createdAt: new Date(),
    });

    res.json({
      message: "Message sent successfully",
      messageId: result.messageId,
      brokerMessageId: result.brokerMessageId,
      attachmentCount: attachments.length
    });
  } catch (error) {
    console.error("Send bid message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// POST /api/bids/:id/approve - Approve a pending bid and send email to broker
router.post("/:id/approve", async (req, res) => {
  console.log(`[Bid Approve] Request received for bid ID: ${req.params.id}`);
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const userId = req.user?.id;
    
    console.log(`[Bid Approve] Parsed bidId: ${bidId}, userId: ${userId}, orgId: ${organizationId}`);
    
    if (isNaN(bidId)) {
      console.log(`[Bid Approve] Invalid bid ID: ${req.params.id}`);
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    if (!userId) {
      console.log(`[Bid Approve] Unauthorized - no userId`);
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    // Get bid with offer details
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    // Check if bid is pending approval
    if (bid.approvalStatus !== 'pending_approval') {
      return res.status(400).json({ error: `Bid is not pending approval (current: ${bid.approvalStatus})` });
    }
    
    // Get adjusted price if provided
    const { adjustedPrice, notes } = req.body;
    const finalPrice = adjustedPrice || bid.price;
    const originalPrice = bid.price || 0;
    
    // Build notes entry with timestamp and price delta for knowledge base
    let newNotesEntry = '';
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const priceDelta = finalPrice - originalPrice;
    const deltaStr = priceDelta >= 0 ? `+$${priceDelta.toFixed(0)}` : `-$${Math.abs(priceDelta).toFixed(0)}`;
    
    if (priceDelta !== 0 || notes) {
      const priceInfo = priceDelta !== 0 ? `$${originalPrice.toFixed(0)}→$${finalPrice.toFixed(0)} (${deltaStr})` : `$${finalPrice.toFixed(0)}`;
      const comment = notes ? `: "${notes}"` : '';
      newNotesEntry = `[${timestamp}] APPROVED ${priceInfo}${comment}`;
    }
    
    // Append to existing notes
    const existingNotes = bid.notes || '';
    const updatedNotes = existingNotes 
      ? (newNotesEntry ? `${existingNotes}\n${newNotesEntry}` : existingNotes)
      : newNotesEntry;
    
    // Update bid approval status and structured price history for AI training
    await db.execute(sql`
      UPDATE bids SET 
        status = 'approved',
        approval_status = 'approved',
        approved_at = NOW(),
        approved_by_user_id = ${userId},
        price = ${finalPrice},
        broker_price = ${finalPrice},
        original_price = ${originalPrice},
        approved_price = ${finalPrice},
        price_delta = ${priceDelta},
        notes = ${updatedNotes || null},
        updated_at = NOW()
      WHERE id = ${bidId}
    `);
    
    // Get offer for email
    const offer = await storage.getOffer(bid.offerId, organizationId);
    if (!offer) {
      return res.status(400).json({ error: "Offer not found" });
    }
    
    // Send email to broker if broker email exists
    let emailSent = false;
    if (offer.brokerEmail) {
      try {
        const carrier = await storage.getCarrier(bid.carrierId, organizationId);
        const subject = `Bid $${Math.round(finalPrice)}: ${offer.pickupCity}, ${offer.pickupState} → ${offer.deliveryCity}, ${offer.deliveryState}`;
        const body = `
          <div style="font-family: Arial, sans-serif; max-width: 600px;">
            <h2>Load Bid Submission</h2>
            <p>Dear Broker,</p>
            <p>We would like to submit a bid for the following load:</p>
            
            <h3>Load Details:</h3>
            <ul>
              <li><strong>Pickup:</strong> ${offer.pickupCity}, ${offer.pickupState}</li>
              <li><strong>Delivery:</strong> ${offer.deliveryCity}, ${offer.deliveryState}</li>
              <li><strong>Distance:</strong> ${offer.distanceMiles || 0} miles</li>
              <li><strong>Equipment:</strong> ${offer.equipmentType || 'N/A'}</li>
            </ul>
            
            <h3>Our Bid:</h3>
            <p style="font-size: 24px; color: #1976d2; font-weight: bold;">$${finalPrice.toFixed(2)}</p>
            
            ${notes ? `<h3>Notes:</h3><p>${notes}</p>` : ''}
            
            <p>Best regards,<br>${carrier?.companyName || 'Carrier'}</p>
          </div>
        `;
        
        const emailResult = await sendEmailViaBroker({
          userId,
          organizationId,
          toEmail: offer.brokerEmail,
          subject,
          body,
          offerId: offer.id,
          bidId,
          brokerId: offer.brokerId,
        });
        
        emailSent = emailResult.success;
        if (emailSent) {
          // Save sentFromEmail for consistent future replies
          if (emailResult.sentFromEmail) {
            await storage.updateBid(bidId, { sentFromEmail: emailResult.sentFromEmail });
            console.log(`[Bid Approve] ✓ Saved sentFromEmail: ${emailResult.sentFromEmail}`);
          }
        } else {
          console.error('[Bid Approve] Email sending failed:', emailResult.error);
        }
      } catch (emailError) {
        console.error('[Bid Approve] Email error:', emailError);
      }
    }
    
    // Broadcast WebSocket event
    broadcastEvent({
      id: 0,
      organizationId: organizationId ?? 1,
      type: 'bid_approved',
      entityType: 'bid',
      entityId: bidId,
      userId,
      data: { bidId, price: finalPrice, emailSent },
      isArchived: false,
      createdAt: new Date(),
    });
    
    console.log(`[Bid Approve] Bid #${bidId} approved by user #${userId}, email sent: ${emailSent}`);
    
    res.json({ 
      success: true, 
      message: 'Bid approved successfully',
      emailSent,
      finalPrice
    });
  } catch (error) {
    console.error("Approve bid error:", error);
    res.status(500).json({ error: "Failed to approve bid" });
  }
});

// POST /api/bids/:id/reject-approval - Reject a pending approval bid (not send to broker)
router.post("/:id/reject-approval", async (req, res) => {
  console.log(`[Bid Reject] Request received for bid ID: ${req.params.id}`);
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const userId = req.user?.id;
    
    console.log(`[Bid Reject] Parsed bidId: ${bidId}, userId: ${userId}, orgId: ${organizationId}`);
    
    if (isNaN(bidId)) {
      console.log(`[Bid Reject] Invalid bid ID: ${req.params.id}`);
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    if (bid.approvalStatus !== 'pending_approval') {
      return res.status(400).json({ error: `Bid is not pending approval (current: ${bid.approvalStatus})` });
    }
    
    const { reason } = req.body;
    
    // Build notes entry with timestamp for knowledge base
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const rejectComment = reason || 'No reason provided';
    const newNotesEntry = `[${timestamp}] REJECTED: "${rejectComment}"`;
    
    // Append to existing notes
    const existingNotes = bid.notes || '';
    const updatedNotes = existingNotes 
      ? `${existingNotes}\n${newNotesEntry}` 
      : newNotesEntry;
    
    // Update bid status to rejected
    await db.execute(sql`
      UPDATE bids SET 
        approval_status = 'rejected',
        status = 'rejected',
        notes = ${updatedNotes},
        updated_at = NOW()
      WHERE id = ${bidId}
    `);
    
    // Broadcast WebSocket event
    broadcastEvent({
      id: 0,
      organizationId: organizationId ?? 1,
      type: 'bid_approval_rejected',
      entityType: 'bid',
      entityId: bidId,
      userId,
      data: { bidId, reason },
      isArchived: false,
      createdAt: new Date(),
    });
    
    console.log(`[Bid Reject] Bid #${bidId} approval rejected by user #${userId}`);
    
    res.json({ success: true, message: 'Bid rejected' });
  } catch (error) {
    console.error("Reject bid approval error:", error);
    res.status(500).json({ error: "Failed to reject bid" });
  }
});

// POST /api/bids/:id/feedback - Save outcome feedback for AI training
router.post("/:id/feedback", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const bidId = parseInt(req.params.id);
    const userId = req.user?.id;
    
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }
    
    const bid = await storage.getBid(bidId, organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }
    
    const {
      outcome,           // won, lost, no_response, withdrawn
      finalPrice,        // Actual agreed price
      lossReason,        // price_too_high, slow_response, equipment_mismatch, other
      competitorPrice,   // Competitor's price if known
      loadQuality,       // 1-5 rating
      brokerTags,        // Array of tags
      dispatcherFeedback // Free text notes
    } = req.body;
    
    // Validate outcome
    const validOutcomes = ['won', 'lost', 'no_response', 'withdrawn'];
    if (outcome && !validOutcomes.includes(outcome)) {
      return res.status(400).json({ error: `Invalid outcome. Must be one of: ${validOutcomes.join(', ')}` });
    }
    
    // Update bid with feedback
    const brokerTagsJson = brokerTags ? JSON.stringify(brokerTags) : null;
    await db.execute(sql`
      UPDATE bids SET 
        outcome = COALESCE(${outcome}, outcome),
        final_price = COALESCE(${finalPrice}, final_price),
        loss_reason = COALESCE(${lossReason}, loss_reason),
        competitor_price = COALESCE(${competitorPrice}, competitor_price),
        load_quality = COALESCE(${loadQuality}, load_quality),
        broker_tags = COALESCE(${brokerTagsJson}, broker_tags),
        dispatcher_feedback = COALESCE(${dispatcherFeedback}, dispatcher_feedback),
        feedback_at = NOW(),
        updated_at = NOW()
      WHERE id = ${bidId}
    `);
    
    // If won, update bid status
    if (outcome === 'won') {
      await db.execute(sql`
        UPDATE bids SET status = 'accepted', broker_status = 'confirmed' WHERE id = ${bidId}
      `);
    } else if (outcome === 'lost' || outcome === 'withdrawn') {
      await db.execute(sql`
        UPDATE bids SET status = 'rejected' WHERE id = ${bidId}
      `);
    }
    
    console.log(`[Bid Feedback] Feedback saved for bid #${bidId}: outcome=${outcome}`);
    
    res.json({ 
      success: true, 
      message: 'Feedback saved successfully',
      bidId,
      outcome
    });
  } catch (error) {
    console.error("Save bid feedback error:", error);
    res.status(500).json({ error: "Failed to save feedback" });
  }
});

// GET /api/bids/pending-approval - Get all bids pending approval
router.get("/pending-approval/list", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    
    const result = await db.execute(sql`
      SELECT b.*, 
        o.pickup_city, o.pickup_state, o.delivery_city, o.delivery_state,
        o.distance_miles as offer_distance, o.cargo_weight, o.equipment_type as offer_equipment,
        v.vehicle_number, v.vehicle_type,
        d.first_name as driver_first_name, d.last_name as driver_last_name
      FROM bids b
      LEFT JOIN offers o ON b.offer_id = o.id
      LEFT JOIN vehicles v ON b.assigned_vehicle_id = v.id
      LEFT JOIN drivers d ON b.assigned_driver_id = d.id
      WHERE b.approval_status = 'pending_approval'
        AND (${organizationId}::int IS NULL OR b.organization_id = ${organizationId})
      ORDER BY b.created_at DESC
    `);
    
    res.json({ bids: result.rows || [], total: result.rowCount || 0 });
  } catch (error) {
    console.error("Get pending approval bids error:", error);
    res.status(500).json({ error: "Failed to fetch pending approval bids" });
  }
});

export default router;
