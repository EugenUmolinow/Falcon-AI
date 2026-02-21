import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { db } from "../db";
import { brokerMessages, bids, notificationReads } from "@shared/schema";
import { eq, and, isNull, notInArray, sql } from "drizzle-orm";

const router = Router();

// GET /api/notifications - Get notifications for current user
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId ?? null;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { isRead, limit, offset } = req.query;

    const filters = {
      userId,
      organizationId,
      isRead: isRead === 'true' ? true : isRead === 'false' ? false : undefined,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
    };

    const result = await storage.getNotifications(filters);
    res.json(result);
  } catch (error) {
    console.error("Get notifications error:", error);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

// GET /api/notifications/unread-count - Get unread notification count
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId ?? null;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const count = await storage.getUnreadNotificationCount(userId, organizationId);
    res.json({ count });
  } catch (error) {
    console.error("Get unread count error:", error);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
});

// POST /api/notifications/:id/read - Mark notification as read
router.post("/:id/read", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId ?? null;
    const notificationId = parseInt(req.params.id);

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (isNaN(notificationId)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const success = await storage.markNotificationAsRead(notificationId, userId, organizationId);
    
    if (!success) {
      return res.status(404).json({ error: "Notification not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Mark notification as read error:", error);
    res.status(500).json({ error: "Failed to mark notification as read" });
  }
});

// POST /api/notifications/read-all - Mark all notifications as read
router.post("/read-all", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId ?? null;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const count = await storage.markAllNotificationsAsRead(userId, organizationId);
    res.json({ count });
  } catch (error) {
    console.error("Mark all as read error:", error);
    res.status(500).json({ error: "Failed to mark all as read" });
  }
});

// DELETE /api/notifications/:id - Delete notification
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId ?? null;
    const notificationId = parseInt(req.params.id);

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (isNaN(notificationId)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const success = await storage.deleteNotification(notificationId, userId, organizationId);
    
    if (!success) {
      return res.status(404).json({ error: "Notification not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Delete notification error:", error);
    res.status(500).json({ error: "Failed to delete notification" });
  }
});

// ============================================
// BROKER MESSAGE READ STATUS API (for auto-bids)
// ============================================

// GET /api/notifications/broker-messages/unread - Get unread broker messages for auto-bids
// Returns incoming broker messages for auto-bids that current user hasn't marked as read
router.get("/broker-messages/unread", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId;

    if (!userId || !organizationId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get unread incoming broker messages for auto-bids
    // These are messages where:
    // 1. direction = 'incoming' (broker replied)
    // 2. linked to a bid with isAutoBid = true
    // 3. current user hasn't marked as read (no entry in notification_reads)
    const unreadMessages = await db
      .select({
        id: brokerMessages.id,
        bidId: brokerMessages.bidId,
        fromEmail: brokerMessages.fromEmail,
        subject: brokerMessages.subject,
        createdAt: brokerMessages.createdAt,
        isAutoBid: bids.isAutoBid,
      })
      .from(brokerMessages)
      .innerJoin(bids, eq(brokerMessages.bidId, bids.id))
      .leftJoin(
        notificationReads,
        and(
          eq(notificationReads.brokerMessageId, brokerMessages.id),
          eq(notificationReads.userId, userId)
        )
      )
      .where(
        and(
          eq(brokerMessages.organizationId, organizationId),
          eq(brokerMessages.direction, 'incoming'),
          eq(bids.isAutoBid, true),
          isNull(notificationReads.id) // Not yet read by this user
        )
      )
      .orderBy(sql`${brokerMessages.createdAt} DESC`)
      .limit(50);

    res.json({
      count: unreadMessages.length,
      messages: unreadMessages,
    });
  } catch (error) {
    console.error("Get unread broker messages error:", error);
    res.status(500).json({ error: "Failed to fetch unread broker messages" });
  }
});

// POST /api/notifications/broker-messages/:id/read - Mark broker message as read for current user
router.post("/broker-messages/:id/read", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId;
    const brokerMessageId = parseInt(req.params.id);

    if (!userId || !organizationId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (isNaN(brokerMessageId)) {
      return res.status(400).json({ error: "Invalid broker message ID" });
    }

    // Verify the broker message exists and belongs to user's organization
    const [message] = await db
      .select({ id: brokerMessages.id })
      .from(brokerMessages)
      .where(
        and(
          eq(brokerMessages.id, brokerMessageId),
          eq(brokerMessages.organizationId, organizationId)
        )
      )
      .limit(1);

    if (!message) {
      return res.status(404).json({ error: "Broker message not found" });
    }

    // Insert read status (ignore if already exists due to unique constraint)
    await db
      .insert(notificationReads)
      .values({
        userId,
        brokerMessageId,
      })
      .onConflictDoNothing();

    res.json({ success: true });
  } catch (error) {
    console.error("Mark broker message as read error:", error);
    res.status(500).json({ error: "Failed to mark broker message as read" });
  }
});

// POST /api/notifications/broker-messages/read-by-bid/:bidId - Mark all broker messages for a bid as read
router.post("/broker-messages/read-by-bid/:bidId", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const organizationId = req.user?.organizationId;
    const bidId = parseInt(req.params.bidId);

    if (!userId || !organizationId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    // Get all incoming broker messages for this bid
    const messages = await db
      .select({ id: brokerMessages.id })
      .from(brokerMessages)
      .where(
        and(
          eq(brokerMessages.bidId, bidId),
          eq(brokerMessages.organizationId, organizationId),
          eq(brokerMessages.direction, 'incoming')
        )
      );

    if (messages.length === 0) {
      return res.json({ count: 0 });
    }

    // Insert read status for all messages (ignore duplicates)
    let insertedCount = 0;
    for (const msg of messages) {
      try {
        await db
          .insert(notificationReads)
          .values({
            userId,
            brokerMessageId: msg.id,
          })
          .onConflictDoNothing();
        insertedCount++;
      } catch {
        // Ignore individual insert errors
      }
    }

    res.json({ count: insertedCount });
  } catch (error) {
    console.error("Mark bid messages as read error:", error);
    res.status(500).json({ error: "Failed to mark bid messages as read" });
  }
});

export default router;
