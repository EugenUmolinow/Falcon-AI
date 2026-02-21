import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { insertDriverSchema, type InsertDriver, driverOnboardingSessions, driverDocuments, drivers } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";
import { db } from "../db";
import { eq, and } from "drizzle-orm";
import { broadcastEvent } from "../websocket-utils";

const router = Router();

router.use(authMiddleware);

// GET /api/drivers - Get all drivers with optional filters
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { carrierId, status, search, assignedDispatcherId } = req.query;
    
    const filters: { carrierId?: number; status?: string; search?: string; organizationId?: number | null; assignedDispatcherId?: number } = {};
    
    if (carrierId) {
      const parsed = parseInt(carrierId as string);
      if (!isNaN(parsed)) {
        filters.carrierId = parsed;
      }
    }
    
    if (status && typeof status === 'string') {
      filters.status = status;
    }
    
    if (search && typeof search === 'string') {
      filters.search = search;
    }
    
    if (assignedDispatcherId) {
      const parsed = parseInt(assignedDispatcherId as string);
      if (!isNaN(parsed)) {
        filters.assignedDispatcherId = parsed;
      }
    }
    
    filters.organizationId = organizationId;
    
    const drivers = await storage.getDrivers(filters);
    res.json({ drivers });
  } catch (error) {
    console.error("Get drivers error:", error);
    res.status(500).json({ error: "Failed to fetch drivers" });
  }
});

// GET /api/drivers/search/:query - Search drivers by name or ID
router.get("/search/:query", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const query = req.params.query.trim();
    
    if (!query) {
      return res.status(400).json({ error: "Search query required" });
    }

    const numericId = parseInt(query);
    const isNumeric = !isNaN(numericId);

    let drivers = await storage.getDrivers({ search: query, organizationId });

    if (isNumeric) {
      const exactDriver = await storage.getDriver(numericId, organizationId);
      if (exactDriver && !drivers.find(d => d.id === exactDriver.id)) {
        drivers = [exactDriver, ...drivers];
      }
    }

    const results = drivers.slice(0, 5).map(driver => {
      const { password, authToken, ...safeDriver } = driver;
      return {
        id: safeDriver.id,
        name: `${safeDriver.firstName} ${safeDriver.lastName}`,
        email: safeDriver.email,
        phone: safeDriver.phone,
        status: safeDriver.status,
      };
    });

    res.json({ results });
  } catch (error) {
    console.error("Search drivers error:", error);
    res.status(500).json({ error: "Failed to search drivers" });
  }
});

// GET /api/drivers/:id - Get a single driver by ID
router.get("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }
    
    const driver = await storage.getDriver(id, organizationId);
    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }
    
    // Don't send password in response
    const { password, ...driverWithoutPassword } = driver;
    res.json({ driver: driverWithoutPassword });
  } catch (error) {
    console.error("Get driver error:", error);
    res.status(500).json({ error: "Failed to fetch driver" });
  }
});

// POST /api/drivers - Create a new driver
router.post("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    // Validate request body
    const validationSchema = insertDriverSchema.omit({ 
      id: true, 
      createdAt: true, 
      updatedAt: true,
      authToken: true,
      lastLoginAt: true
    });
    
    const validatedData = validationSchema.parse(req.body);
    
    // Check if driver with email already exists
    const existingDriver = await storage.getDriverByEmail(validatedData.email, organizationId);
    if (existingDriver) {
      return res.status(400).json({ error: "Driver with this email already exists" });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 10);
    
    const driverData: InsertDriver = {
      ...validatedData,
      password: hashedPassword,
      status: validatedData.status || 'out_of_service',
      totalTrips: 0,
      completedTrips: 0,
      rating: 5.0,
      organizationId: req.user?.organizationId ?? null,
    };
    
    const driver = await storage.createDriver(driverData);
    
    // Don't send password in response
    const { password, ...driverWithoutPassword } = driver;
    res.status(201).json({ driver: driverWithoutPassword });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error", 
        details: error.errors 
      });
    }
    
    console.error("Create driver error:", error);
    res.status(500).json({ error: "Failed to create driver" });
  }
});

// PUT /api/drivers/:id - Update a driver
router.put("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }
    
    // Check if driver exists
    const existingDriver = await storage.getDriver(id, organizationId);
    if (!existingDriver) {
      return res.status(404).json({ error: "Driver not found" });
    }
    
    // Prepare update data (exclude fields that shouldn't be updated directly)
    const updateData = { ...req.body };
    delete updateData.id;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    
    console.log('[Driver Update] ID:', id, 'assignedDispatcherId:', updateData.assignedDispatcherId);
    
    // If password is being updated, hash it
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }
    
    // If email is being changed, check for conflicts
    if (updateData.email && updateData.email !== existingDriver.email) {
      const emailExists = await storage.getDriverByEmail(updateData.email, organizationId);
      if (emailExists) {
        return res.status(400).json({ error: "Email already in use" });
      }
    }
    
    const driver = await storage.updateDriver(id, updateData, organizationId);
    console.log('[Driver Update] Result:', driver ? 'Success' : 'Failed', 'assignedDispatcherId:', driver?.assignedDispatcherId);
    if (!driver) {
      return res.status(500).json({ error: "Failed to update driver" });
    }
    
    // Don't send password in response
    const { password, ...driverWithoutPassword } = driver;
    res.json({ driver: driverWithoutPassword });
  } catch (error) {
    console.error("Update driver error:", error);
    res.status(500).json({ error: "Failed to update driver" });
  }
});

// DELETE /api/drivers/:id - Delete a driver
router.delete("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }
    
    const success = await storage.deleteDriver(id, organizationId);
    if (!success) {
      return res.status(404).json({ error: "Driver not found" });
    }
    
    res.json({ message: "Driver deleted successfully" });
  } catch (error) {
    console.error("Delete driver error:", error);
    res.status(500).json({ error: "Failed to delete driver" });
  }
});

/**
 * POST /api/drivers/:driverId/supplement/session
 * Create a supplementation session for an existing driver
 */
router.post("/:driverId/supplement/session", async (req, res) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }

    const [driver] = await db.select()
      .from(drivers)
      .where(eq(drivers.id, driverId))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const sessionId = nanoid(16);
    
    const [session] = await db.insert(driverOnboardingSessions).values({
      sessionId,
      dispatcherId: req.session.userId,
      carrierId: driver.carrierId,
      driverId: driver.id,
      status: "uploading",
      structuredDraft: {},
      conversationHistory: [],
    }).returning();

    console.log(`[Drivers] Created supplementation session ${sessionId} for driver #${driverId}`);

    return res.status(201).json({
      sessionId: session.sessionId,
      status: session.status,
      driverId: driver.id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      createdAt: session.createdAt,
    });
  } catch (error: any) {
    console.error("[Drivers] Error creating supplementation session:", error);
    return res.status(500).json({ error: "Failed to create supplementation session" });
  }
});

/**
 * POST /api/drivers/:driverId/supplement/confirm
 * Confirm and update existing driver profile with supplemented data
 */
router.post("/:driverId/supplement/confirm", async (req, res) => {
  try {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const driverId = parseInt(req.params.driverId);
    const { sessionId } = req.body;

    if (isNaN(driverId)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID required" });
    }

    const [session] = await db.select()
      .from(driverOnboardingSessions)
      .where(
        and(
          eq(driverOnboardingSessions.sessionId, sessionId),
          eq(driverOnboardingSessions.dispatcherId, req.session.userId),
          eq(driverOnboardingSessions.driverId, driverId)
        )
      )
      .limit(1);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.status !== "confirming") {
      return res.status(400).json({ error: "Session must be in confirming state" });
    }

    const [driver] = await db.select()
      .from(drivers)
      .where(eq(drivers.id, driverId))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const draft = session.structuredDraft as any || {};

    const updateData: any = {};
    if (draft.firstName) updateData.firstName = draft.firstName;
    if (draft.lastName) updateData.lastName = draft.lastName;
    if (draft.email) updateData.email = draft.email;
    if (draft.phone) updateData.phone = draft.phone;
    if (draft.licenseNumber) updateData.licenseNumber = draft.licenseNumber;
    if (draft.licenseState) updateData.licenseState = draft.licenseState;
    if (draft.licenseClass) updateData.licenseClass = draft.licenseClass;
    if (draft.licenseExpiryDate) updateData.licenseExpiry = new Date(draft.licenseExpiryDate);
    if (draft.dateOfBirth) updateData.dateOfBirth = new Date(draft.dateOfBirth);
    if (draft.address) updateData.address = draft.address;
    if (draft.city) updateData.city = draft.city;
    if (draft.state) updateData.state = draft.state;
    if (draft.zipCode) updateData.zipCode = draft.zipCode;
    if (draft.dotMedicalExpiry) updateData.dotMedicalExpiry = new Date(draft.dotMedicalExpiry);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }

    updateData.updatedAt = new Date();

    const [updatedDriver] = await db.update(drivers)
      .set(updateData)
      .where(eq(drivers.id, driverId))
      .returning();

    await db.update(driverDocuments)
      .set({ driverId: updatedDriver.id })
      .where(eq(driverDocuments.sessionId, session.id));

    await db.update(driverOnboardingSessions)
      .set({
        status: "completed",
        conversationHistory: [
          ...(session.conversationHistory as any[] || []),
          {
            role: "system",
            message: `Driver profile updated successfully: ${updatedDriver.firstName} ${updatedDriver.lastName}`,
            timestamp: new Date().toISOString(),
          }
        ],
        updatedAt: new Date(),
      })
      .where(eq(driverOnboardingSessions.id, session.id));

    console.log(`[Drivers] Completed supplementation for driver #${driverId}`);

    const { password, ...driverWithoutPassword } = updatedDriver;

    return res.json({
      message: "Driver profile updated successfully",
      driver: driverWithoutPassword,
    });
  } catch (error: any) {
    console.error("[Drivers] Error confirming supplementation:", error);
    return res.status(500).json({ error: "Failed to update driver profile" });
  }
});

// ============== Driver-Dispatcher Messages API ==============

// GET /api/drivers/:id/messages - Get conversation history with a driver
router.get("/:id/messages", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const driverId = parseInt(req.params.id);
    if (isNaN(driverId)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }

    const messages = await storage.getDriverMessages(driverId, req.user.organizationId);
    
    res.json({ messages });
  } catch (error) {
    console.error("Get driver messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/drivers/:id/messages - Dispatcher sends message to driver
router.post("/:id/messages", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const driverId = parseInt(req.params.id);
    if (isNaN(driverId)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }

    const { message, orderId, bidId } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Verify driver exists and belongs to same organization
    const driver = await storage.getDriver(driverId, req.user.organizationId);
    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const newMessage = await storage.createDriverMessage({
      organizationId: req.user.organizationId,
      driverId: driverId,
      dispatcherId: req.user.id,
      senderType: 'dispatcher',
      senderId: req.user.id,
      message: message.trim(),
      orderId: orderId || null,
      bidId: bidId || null,
      isRead: false,
    });

    // Broadcast to the driver if they're connected
    broadcastEvent({
      type: 'dispatcher_message_received',
      organizationId: req.user.organizationId,
      data: {
        message: newMessage,
        dispatcherId: req.user.id,
        dispatcherName: req.user.username,
        driverId: driverId,
      }
    });

    res.status(201).json({ message: newMessage });
  } catch (error) {
    console.error("Send message to driver error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// GET /api/drivers/messages/unread - Get all drivers with unread messages for dispatcher
router.get("/messages/unread", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get all unread messages from drivers (senderType = 'driver')
    const unreadMessages = await storage.getUnreadDriverMessagesForDispatcher(req.user.organizationId);
    
    res.json({ messages: unreadMessages });
  } catch (error) {
    console.error("Get unread messages error:", error);
    res.status(500).json({ error: "Failed to fetch unread messages" });
  }
});

// PUT /api/drivers/:driverId/messages/:messageId/read - Mark message as read
router.put("/:driverId/messages/:messageId/read", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const messageId = parseInt(req.params.messageId);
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

// POST /api/drivers/:driverId/send-email - Send email to driver via Gmail API
router.post("/:driverId/send-email", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const organizationId = req.user.organizationId;
    const driverId = parseInt(req.params.driverId);
    
    if (isNaN(driverId)) {
      return res.status(400).json({ error: "Invalid driver ID" });
    }

    const { subject, body, offerId } = req.body;

    if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
      return res.status(400).json({ error: "Subject is required" });
    }

    if (!body || typeof body !== 'string' || body.trim().length === 0) {
      return res.status(400).json({ error: "Message body is required" });
    }

    // Get driver details
    const driver = await storage.getDriver(driverId, organizationId);
    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    if (!driver.email) {
      return res.status(400).json({ error: "Driver does not have an email address" });
    }

    // Import and use sendEmailViaBroker (works for any recipient)
    const { sendEmailViaBroker } = await import('../services/gmail-send-service');

    const result = await sendEmailViaBroker({
      userId: req.user.id,
      organizationId: organizationId,
      toEmail: driver.email,
      subject: subject.trim(),
      body: body.trim(),
      inReplyTo: null,
      offerId: offerId || null,
    });

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to send email" });
    }

    console.log(`[Driver Email] Dispatcher #${req.user.id} sent email to driver #${driverId} (${driver.email}), subject: "${subject}"`);

    res.json({ 
      success: true,
      message: "Email sent successfully",
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("Send email to driver error:", error);
    res.status(500).json({ error: "Failed to send email" });
  }
});

export default router;
