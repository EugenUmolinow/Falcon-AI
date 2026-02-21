import { Router } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import { storage } from "../storage";
import { insertOrderSchema, orderDocuments, insertPaymentSchema, brokerMessages, dispatchSettings } from "@shared/schema";
import { validateRequest } from "../middleware/validation";
import { authMiddleware } from "../middleware/auth";
import { db } from "../db";
import { eq, and } from "drizzle-orm";
import { replaceTemplateVariables } from "../utils/template-variables";
import { canManageDocuments } from "../middleware/license";
import { updateOrderRoute } from "../utils/update-order-route";
import { sendEmailViaBroker } from "../services/gmail-send-service";
import { broadcastEvent } from "../websocket-utils";
import { notifyOrderStatusChange, notifyDriverOrderAssigned } from "../services/notification-service";
import { uploadToObjectStorage, buildOrgPath, getObjectUrl, deleteObject } from "../services/object-storage-service";
import { reverseGeocodeDetailed } from "../services/geocoding";

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();
router.use(authMiddleware);

// GET /api/orders
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { userId } = req.query;
    const orders = await storage.getOrders(
      userId ? parseInt(userId as string) : undefined,
      organizationId
    );
    res.json({ orders });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// GET /api/orders/:id
router.get("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }
    
    const order = await storage.getOrder(id, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    res.json({ order });
  } catch (error) {
    console.error("Get order error:", error);
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// GET /api/orders/:id/gps-history
router.get("/:id/gps-history", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }
    
    const gpsHistory = await storage.getOrderLocations(id, organizationId);
    res.json({ gpsHistory });
  } catch (error) {
    console.error("Get GPS history error:", error);
    res.status(500).json({ error: "Failed to fetch GPS history" });
  }
});

// GET /api/orders/:id/history - Get order history/audit log
router.get("/:id/history", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }
    
    const history = await storage.getOrderHistory(id, organizationId);
    res.json({ history });
  } catch (error) {
    console.error("Get order history error:", error);
    res.status(500).json({ error: "Failed to fetch order history" });
  }
});

// POST /api/orders
const createOrderSchema = insertOrderSchema.pick({
  userId: true,
  orderNumber: true,
  status: true,
  pickupAddress: true,
  deliveryAddress: true,
  pickupDate: true,
  deliveryDate: true,
  totalPrice: true,
});

router.post("/", validateRequest(createOrderSchema), async (req, res) => {
  try {
    const order = await storage.createOrder({
      ...req.body,
      organizationId: req.user?.organizationId ?? null,
    });
    res.status(201).json({ order });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ error: "Failed to create order" });
  }
});

// PATCH /api/orders/:id
const updateOrderSchema = insertOrderSchema.partial().omit({
  id: true,
  userId: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true,
});

router.patch("/:id", validateRequest(updateOrderSchema), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }
    
    // Get old order for history tracking
    const oldOrder = await storage.getOrder(id, organizationId);
    if (!oldOrder) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    // Update order
    const order = await storage.updateOrder(id, req.body);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    // Track changes in history
    const userId = (req as any).user?.id;
    const changes: Array<{field: string, oldValue: any, newValue: any, description: string}> = [];
    
    // Status change
    if (req.body.status && req.body.status !== oldOrder.status) {
      changes.push({
        field: 'status',
        oldValue: oldOrder.status,
        newValue: req.body.status,
        description: `Order status changed from "${oldOrder.status}" to "${req.body.status}"`
      });
    }
    
    // Pickup information
    if (req.body.pickupAddress || req.body.pickupCity || req.body.pickupState || req.body.pickupDate) {
      const pickupChanges = [];
      if (req.body.pickupAddress && req.body.pickupAddress !== oldOrder.pickupAddress) pickupChanges.push('address');
      if (req.body.pickupCity && req.body.pickupCity !== oldOrder.pickupCity) pickupChanges.push('city');
      if (req.body.pickupState && req.body.pickupState !== oldOrder.pickupState) pickupChanges.push('state');
      if (req.body.pickupDate && req.body.pickupDate !== oldOrder.pickupDate) pickupChanges.push('date');
      
      if (pickupChanges.length > 0) {
        changes.push({
          field: 'pickup',
          oldValue: JSON.stringify({ address: oldOrder.pickupAddress, city: oldOrder.pickupCity, state: oldOrder.pickupState }),
          newValue: JSON.stringify({ address: req.body.pickupAddress || oldOrder.pickupAddress, city: req.body.pickupCity || oldOrder.pickupCity, state: req.body.pickupState || oldOrder.pickupState }),
          description: `Pickup information updated: ${pickupChanges.join(', ')}`
        });
      }
    }
    
    // Delivery information
    if (req.body.deliveryAddress || req.body.deliveryCity || req.body.deliveryState || req.body.deliveryDate) {
      const deliveryChanges = [];
      if (req.body.deliveryAddress && req.body.deliveryAddress !== oldOrder.deliveryAddress) deliveryChanges.push('address');
      if (req.body.deliveryCity && req.body.deliveryCity !== oldOrder.deliveryCity) deliveryChanges.push('city');
      if (req.body.deliveryState && req.body.deliveryState !== oldOrder.deliveryState) deliveryChanges.push('state');
      if (req.body.deliveryDate && req.body.deliveryDate !== oldOrder.deliveryDate) deliveryChanges.push('date');
      
      if (deliveryChanges.length > 0) {
        changes.push({
          field: 'delivery',
          oldValue: JSON.stringify({ address: oldOrder.deliveryAddress, city: oldOrder.deliveryCity, state: oldOrder.deliveryState }),
          newValue: JSON.stringify({ address: req.body.deliveryAddress || oldOrder.deliveryAddress, city: req.body.deliveryCity || oldOrder.deliveryCity, state: req.body.deliveryState || oldOrder.deliveryState }),
          description: `Delivery information updated: ${deliveryChanges.join(', ')}`
        });
      }
    }
    
    // Cargo details
    if (req.body.cargoDescription || req.body.cargoWeight || req.body.piecesCount) {
      const cargoChanges = [];
      if (req.body.cargoDescription && req.body.cargoDescription !== oldOrder.cargoDescription) cargoChanges.push('description');
      if (req.body.cargoWeight && req.body.cargoWeight !== oldOrder.cargoWeight) cargoChanges.push('weight');
      if (req.body.piecesCount && req.body.piecesCount !== oldOrder.piecesCount) cargoChanges.push('pieces count');
      
      if (cargoChanges.length > 0) {
        changes.push({
          field: 'cargo',
          oldValue: JSON.stringify({ description: oldOrder.cargoDescription, weight: oldOrder.cargoWeight, pieces: oldOrder.piecesCount }),
          newValue: JSON.stringify({ description: req.body.cargoDescription || oldOrder.cargoDescription, weight: req.body.cargoWeight || oldOrder.cargoWeight, pieces: req.body.piecesCount || oldOrder.piecesCount }),
          description: `Cargo details updated: ${cargoChanges.join(', ')}`
        });
      }
    }
    
    // Assignment changes
    if (req.body.assignedDriverId !== undefined && req.body.assignedDriverId !== oldOrder.assignedDriverId) {
      changes.push({
        field: 'assignedDriverId',
        oldValue: oldOrder.assignedDriverId?.toString() || 'null',
        newValue: req.body.assignedDriverId?.toString() || 'null',
        description: `Driver assignment changed from ${oldOrder.assignedDriverId || 'unassigned'} to ${req.body.assignedDriverId || 'unassigned'}`
      });
    }
    
    if (req.body.assignedVehicleId !== undefined && req.body.assignedVehicleId !== oldOrder.assignedVehicleId) {
      changes.push({
        field: 'assignedVehicleId',
        oldValue: oldOrder.assignedVehicleId?.toString() || 'null',
        newValue: req.body.assignedVehicleId?.toString() || 'null',
        description: `Vehicle assignment changed from ${oldOrder.assignedVehicleId || 'unassigned'} to ${req.body.assignedVehicleId || 'unassigned'}`
      });
    }
    
    // Save all changes to history
    for (const change of changes) {
      await storage.createOrderHistory({
        orderId: id,
        userId: userId || null,
        action: `${change.field}_updated`,
        fieldName: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
        description: change.description
      });
    }
    
    // Send notifications for important changes
    if (req.body.status && req.body.status !== oldOrder.status) {
      await notifyOrderStatusChange(order, oldOrder.status, req.body.status);
      
      // Broadcast WebSocket event for real-time UI updates
      broadcastEvent({
        id: 0,
        organizationId: order.organizationId ?? null,
        type: 'order_status_changed',
        entityType: 'order',
        entityId: order.id,
        userId: userId || null,
        createdAt: new Date(),
        isArchived: false,
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          oldStatus: oldOrder.status,
          newStatus: req.body.status,
          updatedBy: 'dispatcher',
          dispatcherName: req.user?.username || 'Dispatcher',
        },
      });
      
      console.log(`[Order Status] Dispatcher updated order #${order.id} status: ${oldOrder.status} → ${req.body.status}`);
    }
    
    if (req.body.assignedDriverId !== undefined && req.body.assignedDriverId !== oldOrder.assignedDriverId) {
      if (req.body.assignedDriverId) {
        await notifyDriverOrderAssigned(order);
      }
    }
    
    // If pickup/delivery addresses changed, recalculate route
    if (req.body.pickupAddress || req.body.deliveryAddress || 
        req.body.pickupLat || req.body.deliveryLat) {
      console.log(`[Order Update] Address/coordinates changed for order #${id}, route update may be needed`);
      
      // Trigger route update if we have complete coordinates
      if (order.pickupLat && order.pickupLng && order.deliveryLat && order.deliveryLng) {
        await updateOrderRoute(order.id);
        
        // Fetch updated order with new route data
        const updatedOrder = await storage.getOrder(id, organizationId);
        return res.json({ order: updatedOrder });
      }
    }
    
    res.json({ order });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(500).json({ error: "Failed to update order" });
  }
});

// DELETE /api/orders/:id
router.delete("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }
    
    // Verify order exists and belongs to organization before deleting
    const order = await storage.getOrder(id, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    const deleted = await storage.deleteOrder(id);
    if (!deleted) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    res.json({ message: "Order deleted successfully" });
  } catch (error) {
    console.error("Delete order error:", error);
    res.status(500).json({ error: "Failed to delete order" });
  }
});

// ===== DOCUMENT MANAGEMENT ENDPOINTS =====

// GET /api/orders/:id/documents - Get all documents for an order
router.get("/:id/documents", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    const documents = await storage.getOrderDocuments(orderId, organizationId);
    res.json({ documents });
  } catch (error) {
    console.error("Get order documents error:", error);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

// POST /api/orders/:id/documents - Upload a document
router.post("/:id/documents", upload.single("file"), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const orderId = parseInt(req.params.id);
    if (isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    // Validate that order belongs to organization
    const order = await storage.getOrder(orderId, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { documentType, notes } = req.body;
    const user = (req as any).user;
    const userType = user.licenseType === 'tracker' || user.licenseType === 'tracker_full' ? 'tracker' : 'dispatcher';

    // Generate storage key with organization isolation
    const filename = `${Date.now()}_${nanoid(8)}_${req.file.originalname}`;
    const storageKey = buildOrgPath(organizationId, `orders/${orderId}`, filename);

    // Upload to Object Storage with organization metadata
    await uploadToObjectStorage(storageKey, req.file.buffer, req.file.mimetype, organizationId, user.id);

    // Create document record using storage (save storageKey in fileUrl field)
    const document = await storage.createOrderDocument({
      orderId,
      documentType,
      fileName: req.file.originalname,
      fileUrl: storageKey,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: user.id,
      uploadedByType: userType,
      notes,
      status: 'pending',
    });

    console.log(`[Document Upload] User #${user.id} (${userType}) uploaded ${documentType} for order #${orderId}: ${req.file.originalname}`);

    res.status(201).json({ document });
  } catch (error) {
    console.error("Upload document error:", error);
    res.status(500).json({ error: "Failed to upload document" });
  }
});

// GET /api/orders/:id/documents/:docId/download - Download a document
router.get("/:id/documents/:docId/download", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const orderId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);
    
    if (isNaN(orderId) || isNaN(docId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }

    // Validate that order belongs to organization
    const order = await storage.getOrder(orderId, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Get document record
    const [document] = await db.select()
      .from(orderDocuments)
      .where(and(
        eq(orderDocuments.id, docId),
        eq(orderDocuments.orderId, orderId)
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
    console.log(`[Document Download] User #${req.user?.id} downloaded ${document.fileName} from order #${orderId}`);
  } catch (error) {
    console.error("Download document error:", error);
    res.status(500).json({ error: "Failed to download document" });
  }
});

// PATCH /api/orders/:id/documents/:docId - Approve/Reject document
router.patch("/:id/documents/:docId", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const orderId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);
    
    if (isNaN(orderId) || isNaN(docId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }

    // Validate that order belongs to organization
    const order = await storage.getOrder(orderId, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const { status, notes } = req.body;
    const user = (req as any).user;

    // Check permissions
    if (!canManageDocuments(user.licenseType)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const [document] = await db.update(orderDocuments)
      .set({ status, notes, updatedAt: new Date() })
      .where(and(
        eq(orderDocuments.id, docId),
        eq(orderDocuments.orderId, orderId)
      ))
      .returning();

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    res.json({ document });
  } catch (error) {
    console.error("Update document error:", error);
    res.status(500).json({ error: "Failed to update document" });
  }
});

// DELETE /api/orders/:id/documents/:docId - Delete document
router.delete("/:id/documents/:docId", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const orderId = parseInt(req.params.id);
    const docId = parseInt(req.params.docId);
    
    if (isNaN(orderId) || isNaN(docId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }

    const user = (req as any).user;

    // Check permissions
    if (!canManageDocuments(user.licenseType)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    // Validate that order belongs to organization
    const order = await storage.getOrder(orderId, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Get document first to retrieve storageKey
    const document = await storage.getOrderDocument(docId, organizationId);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Delete from Object Storage first (with organization validation)
    try {
      await deleteObject(document.fileUrl, organizationId);
      console.log(`[Document Delete] Deleted file from Object Storage: ${document.fileUrl}`);
    } catch (error) {
      console.error(`[Document Delete] Failed to delete from Object Storage:`, error);
      // Continue with database deletion even if Object Storage deletion fails
    }

    // Delete from database using storage method
    const deleted = await storage.deleteOrderDocument(docId, organizationId);
    
    if (!deleted) {
      return res.status(500).json({ error: "Failed to delete document from database" });
    }

    console.log(`[Document Delete] User #${user.id} deleted ${document.fileName} from order #${orderId}`);
    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Delete document error:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

// POST /api/orders/:id/update-route - Update order route from Google Directions API
router.post("/:id/update-route", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    const success = await updateOrderRoute(id);
    
    if (!success) {
      return res.status(500).json({ error: "Failed to update route" });
    }

    const updatedOrder = await storage.getOrder(id, organizationId);
    res.json({ 
      message: "Route updated successfully",
      order: updatedOrder
    });
  } catch (error) {
    console.error("Update route error:", error);
    res.status(500).json({ error: "Failed to update route" });
  }
});

// GET /api/orders/:id/messages - Get all broker messages for an order
router.get("/:id/messages", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    // Verify order exists
    const order = await storage.getOrder(id, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Try to find related bid and link any unlinked messages
    if (order.orderNumber) {
      const match = order.orderNumber.match(/^ORD-(\d+)-/);
      if (match) {
        const offerId = parseInt(match[1]);
        const bidsResult = await storage.getBids(offerId, undefined, organizationId);
        const bidsList = Array.isArray(bidsResult) ? bidsResult : bidsResult.bids;
        for (const bid of bidsList) {
          if (bid.orderId === id) {
            // Link any messages that belong to this bid but don't have orderId set
            await storage.linkMessagesToOrder(bid.id, id);
          }
        }
      }
    }

    // Get all messages for this order with organization isolation
    const messages = await storage.getBrokerMessages({ 
      orderId: id,
      organizationId 
    });
    
    res.json({ messages });
  } catch (error) {
    console.error("Get order messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/orders/:id/messages - Send a new message to broker with optional attachments
router.post("/:id/messages", upload.array('attachments', 5), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    const { subject, body } = req.body;
    const user = (req as any).user;
    const files = (req as any).files as Express.Multer.File[] || [];
    
    // Require either body or attachments
    if (!body && files.length === 0) {
      return res.status(400).json({ error: "Message body or attachments required" });
    }

    // Get order details
    const order = await storage.getOrder(id, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Extract offerId from order_number (format: ORD-{offerId}-{timestamp})
    let offer = null;
    if (order.orderNumber) {
      const match = order.orderNumber.match(/^ORD-(\d+)-/);
      if (match) {
        const offerId = parseInt(match[1]);
        offer = await storage.getOffer(offerId, organizationId);
      }
    }
    
    // Fallback: search by orderId if order_number parsing failed
    if (!offer) {
      const offers = await storage.getOffers({ userId: order.userId, organizationId });
      offer = offers.offers.find(o => o.orderId === id) || null;
    }
    
    if (!offer || !offer.brokerId) {
      return res.status(400).json({ error: "No broker associated with this order" });
    }

    // Get broker details
    const broker = await db.query.brokers.findFirst({
      where: eq((await import("@shared/schema")).brokers.id, offer.brokerId)
    });

    if (!broker || !broker.email) {
      return res.status(400).json({ error: "Broker email not found" });
    }

    // Process attachments if any
    const attachments: Array<{
      fileName: string;
      fileUrl: string;
      fileSize: number;
      mimeType: string;
      uploadedAt: string;
      buffer?: Buffer; // For Gmail send
    }> = [];

    for (const file of files) {
      // Generate storage key with organization isolation
      const filename = `${Date.now()}_${nanoid(8)}_${file.originalname}`;
      const storageKey = buildOrgPath(organizationId, `broker-messages/${id}`, filename);

      // Upload to Object Storage with organization metadata
      await uploadToObjectStorage(storageKey, file.buffer, file.mimetype, organizationId, user.id);

      // Add to attachments array
      attachments.push({
        fileName: file.originalname,
        fileUrl: storageKey,
        fileSize: file.size,
        mimeType: file.mimetype,
        uploadedAt: new Date().toISOString(),
        buffer: file.buffer, // Include buffer for Gmail send
      });
    }

    // Get previous messages to find the thread with organization isolation
    // Priority: last message (incoming OR outgoing) with gmailMessageId > offer.gmailMessageId > null
    const previousMessages = await storage.getBrokerMessages({ 
      orderId: id,
      organizationId 
    });
    // Find last message with gmailMessageId (any direction) for proper threading within order conversation
    const lastMessageWithId = previousMessages
      .filter(m => m.gmailMessageId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

    let inReplyToMessageId: string | null = null;
    if (lastMessageWithId?.gmailMessageId) {
      inReplyToMessageId = lastMessageWithId.gmailMessageId;
      console.log(`[Order Message] Using last order message gmailMessageId: ${inReplyToMessageId} (${lastMessageWithId.direction})`);
    } else if (offer.gmailMessageId) {
      inReplyToMessageId = offer.gmailMessageId;
      console.log(`[Order Message] No order messages found, using offer gmailMessageId: ${inReplyToMessageId}`);
    } else {
      console.log(`[Order Message] No gmailMessageId available, email will start new thread`);
    }

    // Send email via Gmail API with attachments
    // Use original subject from offer for proper Gmail threading
    let emailSubject: string;
    if (subject) {
      emailSubject = subject; // User-provided subject takes priority
    } else if (lastMessageWithId?.subject) {
      // Use subject from last message for thread consistency
      const lastSubject = lastMessageWithId.subject;
      emailSubject = lastSubject.toLowerCase().startsWith('re:') 
        ? lastSubject 
        : `Re: ${lastSubject}`;
    } else if (offer.originalSubject) {
      // Use original subject from broker's email
      const cleanSubject = offer.originalSubject.replace(/^(Re:\s*)+/i, '').trim();
      emailSubject = `Re: ${cleanSubject}`;
    } else {
      // Fallback for manual orders
      emailSubject = `Load: ${offer.pickupCity || 'Unknown'}, ${offer.pickupState || ''} → ${offer.deliveryCity || 'Unknown'}, ${offer.deliveryState || ''}`;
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
          orderId: id,
        });
      }
    }
    
    // Build email body with signature
    const emailBody = emailSignature 
      ? `${body}<br><br>---<br>${emailSignature}`
      : body;
    
    const result = await sendEmailViaBroker({
      userId: user?.id || 1,
      organizationId: organizationId || 1,
      toEmail: broker.email,
      subject: emailSubject,
      body: emailBody,
      inReplyTo: inReplyToMessageId,
      orderId: id,
      brokerId: offer.brokerId,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to send email" });
    }

    // Broadcast event
    broadcastEvent({
      id: 0,
      organizationId: order.organizationId ?? organizationId ?? 1,
      userId: user?.id || null,
      type: 'broker_message_sent',
      entityType: 'order',
      entityId: id,
      createdAt: new Date(),
      isArchived: false,
      data: {
        orderId: id,
        brokerId: offer.brokerId,
        subject: emailSubject,
        message: 'Message sent to broker via email',
        attachmentCount: attachments.length,
      },
    });

    res.json({ 
      message: "Email sent successfully",
      messageId: result.messageId,
      brokerMessageId: result.brokerMessageId,
      attachmentCount: attachments.length
    });
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// GET /api/broker-messages/:id/attachments/download - Download a broker message attachment
router.get("/broker-messages/:id/attachments/download", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const messageId = parseInt(req.params.id);
    const fileName = req.query.fileName as string;

    if (isNaN(messageId)) {
      return res.status(400).json({ error: "Invalid message ID" });
    }

    if (!fileName) {
      return res.status(400).json({ error: "fileName query parameter is required" });
    }

    // Get broker message
    const [message] = await db.select()
      .from(brokerMessages)
      .where(eq(brokerMessages.id, messageId));

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Verify organization access
    if (message.organizationId !== organizationId) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Find attachment in message
    const attachments = message.attachments as any[];
    if (!attachments || attachments.length === 0) {
      return res.status(404).json({ error: "No attachments found" });
    }

    const attachment = attachments.find((att: any) => att.fileName === fileName);
    if (!attachment) {
      return res.status(404).json({ error: "Attachment not found" });
    }

    // Download file from Object Storage with organization validation
    const fileBuffer = await getObjectUrl(attachment.fileUrl, organizationId);

    // Set response headers
    res.set({
      'Content-Type': attachment.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${attachment.fileName}"`,
      'Content-Length': fileBuffer.length.toString(),
    });

    res.send(fileBuffer);
    console.log(`[Broker Message Attachment Download] User #${req.user?.id} downloaded ${attachment.fileName} from message #${messageId}`);
  } catch (error) {
    console.error("Download broker message attachment error:", error);
    res.status(500).json({ error: "Failed to download attachment" });
  }
});

// POST /api/orders/:id/send-progress - Send delivery progress update to broker
router.post("/:id/send-progress", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    const user = (req as any).user;

    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    // Get order details
    const order = await storage.getOrder(id, organizationId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Validate that order has broker email
    if (!order.broker?.email) {
      return res.status(400).json({ error: "No broker email found for this order" });
    }

    // Validate that order has GPS data
    if (!order.currentLat || !order.currentLng) {
      return res.status(400).json({ error: "No GPS data available for this order" });
    }

    // Calculate progress percentage
    const progressPercent = order.distanceMiles && order.distanceLeftMiles !== null
      ? Math.round(((order.distanceMiles - order.distanceLeftMiles) / order.distanceMiles) * 100)
      : 0;

    // Format current speed
    const speedText = order.currentSpeed
      ? `${Math.round(order.currentSpeed)} mph`
      : 'N/A';

    // Format current heading
    const headingText = order.currentHeading !== null
      ? `${Math.round(order.currentHeading)}°`
      : 'N/A';

    // Load organization email signature from dispatch settings for progress updates
    let progressEmailSignature = "";
    if (organizationId) {
      const settings = await db.query.dispatchSettings.findFirst({
        where: eq(dispatchSettings.organizationId, organizationId)
      });
      if (settings?.emailSignature) {
        progressEmailSignature = replaceTemplateVariables(settings.emailSignature, {
          organizationId,
          orderId: id,
        });
      }
    }

    // Find related offer and last incoming broker message for proper threading
    // Priority: last incoming broker message gmailMessageId > offer.gmailMessageId > null
    let inReplyToMessageId: string | null = null;
    
    // Try to find related offer for fallback gmailMessageId
    let offer = null;
    if (order.orderNumber) {
      const match = order.orderNumber.match(/^ORD-(\d+)-/);
      if (match) {
        const offerId = parseInt(match[1]);
        offer = await storage.getOffer(offerId, organizationId);
      }
    }
    
    // Get previous messages for this order to find last message for threading
    const previousMessages = await storage.getBrokerMessages({ 
      orderId: id,
      organizationId 
    });
    // Find last message with gmailMessageId (any direction) for proper threading within order conversation
    const lastMessageWithId = previousMessages
      .filter(m => m.gmailMessageId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

    if (lastMessageWithId?.gmailMessageId) {
      inReplyToMessageId = lastMessageWithId.gmailMessageId;
      console.log(`[Progress Update] Using last order message gmailMessageId: ${inReplyToMessageId} (${lastMessageWithId.direction})`);
    } else if (offer?.gmailMessageId) {
      inReplyToMessageId = offer.gmailMessageId;
      console.log(`[Progress Update] No order messages found, using offer gmailMessageId: ${inReplyToMessageId}`);
    } else {
      console.log(`[Progress Update] No gmailMessageId available, email will start new thread`);
    }

    // Get current location as City, ST ZIP using reverse geocoding
    const currentLocation = await reverseGeocodeDetailed(order.currentLat, order.currentLng);
    
    // Build route title from offer or order data
    const pickupCity = offer?.pickupCity || order.pickupAddress?.split(',')[0] || 'Unknown';
    const pickupState = offer?.pickupState || '';
    const deliveryCity = offer?.deliveryCity || order.deliveryAddress?.split(',')[0] || 'Unknown';
    const deliveryState = offer?.deliveryState || '';
    const routeTitle = `${pickupCity}, ${pickupState} → ${deliveryCity}, ${deliveryState}`;
    
    // Format ETA - use calculated eta or delivery date from order/offer
    // Helper to validate date - checks for valid, non-epoch dates
    const isValidDate = (dateValue: string | Date | null | undefined): boolean => {
      if (!dateValue) return false;
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) return false;
      // Reject dates before year 2000 (catches epoch dates like Jan 1, 1970)
      if (date.getFullYear() < 2000) return false;
      return true;
    };
    
    let etaDisplay: string = '';
    if (isValidDate(order.eta)) {
      etaDisplay = new Date(order.eta!).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } else if (isValidDate(offer?.deliveryDate)) {
      etaDisplay = new Date(offer!.deliveryDate!).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    }

    // Create HTML email body
    const emailBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Delivery Progress Update</h2>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h3 style="margin-top: 0;">${routeTitle}</h3>
          <p style="margin: 5px 0;"><strong>Status:</strong> ${order.status}</p>
          <p style="margin: 5px 0;"><strong>Progress:</strong> ${progressPercent}% Complete</p>
        </div>

        <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h4 style="margin-top: 0; color: #1976d2;">Current Location</h4>
          <p style="margin: 5px 0;"><strong>Near:</strong> ${currentLocation.formatted}</p>
          <p style="margin: 5px 0;"><strong>Speed:</strong> ${speedText}</p>
          <p style="margin: 5px 0;"><strong>Heading:</strong> ${headingText}</p>
          ${order.lastLocationUpdate ? `<p style="margin: 5px 0;"><strong>Last Update:</strong> ${new Date(order.lastLocationUpdate).toLocaleString()}</p>` : ''}
        </div>

        <div style="background-color: #fff3e0; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h4 style="margin-top: 0; color: #f57c00;">Delivery Details</h4>
          ${order.distanceMiles ? `<p style="margin: 5px 0;"><strong>Total Distance:</strong> ${order.distanceMiles.toFixed(1)} miles</p>` : ''}
          ${order.distanceLeftMiles !== null ? `<p style="margin: 5px 0;"><strong>Distance Remaining:</strong> ${order.distanceLeftMiles.toFixed(1)} miles</p>` : ''}
          ${etaDisplay ? `<p style="margin: 5px 0;"><strong>Estimated Arrival:</strong> ${etaDisplay}</p>` : ''}
        </div>

        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
          <p style="color: #666; font-size: 12px; margin: 0;">
            This is an automated delivery progress update from Falcon TMS.
            <br>For questions, please contact your carrier representative.
          </p>
        </div>
        ${progressEmailSignature ? `<div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid #e0e0e0;">${progressEmailSignature}</div>` : ''}
      </div>
    `;

    // Send email via Gmail API - threaded with broker conversation
    // Use original subject from offer for proper Gmail threading
    let emailSubject: string;
    if (lastMessageWithId?.subject) {
      // Use subject from last message for thread consistency
      const lastSubject = lastMessageWithId.subject;
      emailSubject = lastSubject.toLowerCase().startsWith('re:') 
        ? lastSubject 
        : `Re: ${lastSubject}`;
    } else if (offer?.originalSubject) {
      // Use original subject from broker's email
      const cleanSubject = offer.originalSubject.replace(/^(Re:\s*)+/i, '').trim();
      emailSubject = `Re: ${cleanSubject}`;
    } else {
      // Fallback for manual orders
      emailSubject = `Load: ${offer?.pickupCity || 'Unknown'}, ${offer?.pickupState || ''} → ${offer?.deliveryCity || 'Unknown'}, ${offer?.deliveryState || ''}`;
    }
    const result = await sendEmailViaBroker({
      userId: user?.id || 1,
      organizationId: organizationId || 1,
      toEmail: order.broker.email,
      subject: emailSubject,
      body: emailBody,
      inReplyTo: inReplyToMessageId,
      orderId: id,
      brokerId: order.broker.id,
    });

    if (!result.success) {
      return res.status(500).json({ error: result.error || "Failed to send progress update" });
    }

    console.log(`[Send Progress] User #${user?.id} sent progress update for order #${id} to broker ${order.broker.email}`);
    
    res.json({ 
      message: "Progress update sent successfully",
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("Send progress error:", error);
    res.status(500).json({ error: "Failed to send progress update" });
  }
});

export default router;
