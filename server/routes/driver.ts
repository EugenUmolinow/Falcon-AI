import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { db } from "../db";
import { bids, offers, drivers } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { convertOfferToOrder } from "../services/order-conversion";
import { broadcastEvent } from "../websocket-utils";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/driver/assigned-offers - Get offers assigned to the current driver
router.get("/assigned-offers", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get all bids where the driver is assigned to the current user
    const assignedBids = await db
      .select({
        bid: bids,
        offer: offers,
      })
      .from(bids)
      .leftJoin(offers, eq(bids.offerId, offers.id))
      .where(eq(bids.assignedDriverId, req.user.id));

    // Transform the results to include offer details with bid info
    const assignedOffers = assignedBids.map((row) => ({
      ...row.offer,
      bid: row.bid,
    }));

    res.json({ offers: assignedOffers });
  } catch (error) {
    console.error("Get assigned offers error:", error);
    res.status(500).json({ error: "Failed to fetch assigned offers" });
  }
});

// POST /api/driver/offers/:id/accept - Driver accepts an assigned offer
router.post("/offers/:id/accept", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Find the bid
    const bid = await storage.getBid(bidId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Verify that the current user is the assigned driver
    if (bid.assignedDriverId !== req.user.id) {
      return res.status(403).json({ 
        error: "You are not authorized to accept this offer" 
      });
    }

    // Check if already accepted or rejected
    if (bid.driverStatus === 'accepted') {
      return res.status(400).json({ error: "Offer already accepted" });
    }
    if (bid.driverStatus === 'rejected') {
      return res.status(400).json({ error: "Cannot accept a rejected offer" });
    }

    // Update driver status to accepted
    const updatedBid = await storage.updateBid(bidId, {
      driverStatus: 'accepted',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Check if both driver and broker have confirmed
    // If both confirmed, convert offer to order
    const order = await convertOfferToOrder(bidId);
    
    if (order) {
      // Both parties confirmed - order created
      return res.json({ 
        message: "Offer accepted successfully and order created",
        bid: updatedBid,
        order,
        bothConfirmed: true,
      });
    }

    // Driver accepted but broker hasn't confirmed yet
    res.json({ 
      message: "Offer accepted successfully",
      bid: updatedBid,
      bothConfirmed: false,
    });
  } catch (error) {
    console.error("Accept offer error:", error);
    res.status(500).json({ error: "Failed to accept offer" });
  }
});

// POST /api/driver/offers/:id/reject - Driver rejects an assigned offer
router.post("/offers/:id/reject", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const bidId = parseInt(req.params.id);
    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Find the bid
    const bid = await storage.getBid(bidId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Verify that the current user is the assigned driver
    if (bid.assignedDriverId !== req.user.id) {
      return res.status(403).json({ 
        error: "You are not authorized to reject this offer" 
      });
    }

    // Check if already accepted
    if (bid.driverStatus === 'accepted') {
      return res.status(400).json({ 
        error: "Cannot reject an already accepted offer" 
      });
    }

    // Update driver status to rejected
    const updatedBid = await storage.updateBid(bidId, {
      driverStatus: 'rejected',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    res.json({ 
      message: "Offer rejected successfully",
      bid: updatedBid,
    });
  } catch (error) {
    console.error("Reject offer error:", error);
    res.status(500).json({ error: "Failed to reject offer" });
  }
});

// ============== Driver Messages API ==============

// GET /api/driver/messages - Get messages for the current driver
router.get("/messages", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Find driver record linked to this user
    const [driver] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.userId, req.user.id))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver profile not found" });
    }

    const messages = await storage.getDriverMessages(driver.id, req.user.organizationId);
    
    res.json({ messages });
  } catch (error) {
    console.error("Get driver messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/driver/messages - Driver sends a message to dispatcher
router.post("/messages", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { message, orderId, bidId } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Find driver record linked to this user
    const [driver] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.userId, req.user.id))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver profile not found" });
    }

    const newMessage = await storage.createDriverMessage({
      organizationId: req.user.organizationId,
      driverId: driver.id,
      dispatcherId: null, // Will be set when dispatcher responds
      senderType: 'driver',
      senderId: req.user.id,
      message: message.trim(),
      orderId: orderId || null,
      bidId: bidId || null,
      isRead: false,
    });

    // Broadcast to dispatchers in the organization
    broadcastEvent({
      type: 'driver_message_received',
      organizationId: req.user.organizationId,
      data: {
        message: newMessage,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
      }
    });

    res.status(201).json({ message: newMessage });
  } catch (error) {
    console.error("Send driver message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// GET /api/driver/messages/unread-count - Get unread messages count
router.get("/messages/unread-count", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Find driver record linked to this user
    const [driver] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.userId, req.user.id))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver profile not found" });
    }

    const count = await storage.getUnreadDriverMessagesCount(driver.id, req.user.organizationId);
    
    res.json({ unreadCount: count });
  } catch (error) {
    console.error("Get unread count error:", error);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
});

// PUT /api/driver/messages/:id/read - Mark message as read
router.put("/messages/:id/read", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const messageId = parseInt(req.params.id);
    if (isNaN(messageId)) {
      return res.status(400).json({ error: "Invalid message ID" });
    }

    const success = await storage.markDriverMessageAsRead(messageId);
    
    if (!success) {
      return res.status(404).json({ error: "Message not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Mark message read error:", error);
    res.status(500).json({ error: "Failed to mark message as read" });
  }
});

export default router;
