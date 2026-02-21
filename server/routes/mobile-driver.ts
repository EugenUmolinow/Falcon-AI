import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { convertOfferToOrder } from "../services/order-conversion";
import { broadcastEvent } from "../websocket-utils";
import multer from "multer";
import { nanoid } from "nanoid";
import { uploadToObjectStorage, getObjectUrl } from "../services/object-storage-service";

const router = Router();

// Multer configuration for document uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF are allowed.'));
    }
  }
});

// POST /api/v1/auth/driver/login - Driver login
router.post("/auth/driver/login", async (req, res) => {
  try {
    const loginSchema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });

    const { email, password } = loginSchema.parse(req.body);

    // Find driver by email
    const driver = await storage.getDriverByEmail(email);
    if (!driver || !driver.password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, driver.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Generate auth token (simple random token - in production use JWT)
    const authToken = crypto.randomBytes(32).toString('hex');

    // Update driver with auth token and last login time
    await storage.updateDriver(driver.id, {
      authToken,
      lastLoginAt: new Date(),
    } as any);

    // Return driver info (without password) and token
    const { password: _, ...driverWithoutPassword } = driver;
    res.json({
      driver: {
        ...driverWithoutPassword,
        authToken,
      },
      token: authToken,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error", 
        details: error.errors 
      });
    }
    
    console.error("Driver login error:", error);
    res.status(500).json({ error: "Failed to login" });
  }
});

// Middleware to verify driver auth token
const verifyDriverToken = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    console.log(`[Mobile Auth] Request to ${req.method} ${req.path}`);
    console.log(`[Mobile Auth] Authorization header: ${authHeader ? `Bearer ${authHeader.substring(7, 20)}...` : 'MISSING'}`);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log(`[Mobile Auth] ✗ REJECTED: Missing or invalid authorization header`);
      return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.substring(7);
    console.log(`[Mobile Auth] Token length: ${token.length} chars`);
    
    // Find driver by auth token using dedicated storage method
    const driver = await storage.getDriverByToken(token);
    
    if (!driver) {
      console.log(`[Mobile Auth] ✗ REJECTED: No driver found for token (first 20 chars: ${token.substring(0, 20)}...)`);
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    console.log(`[Mobile Auth] ✓ Authenticated: Driver #${driver.id} (${driver.firstName} ${driver.lastName}), org #${driver.organizationId}`);
    
    // Attach driver to request
    req.driver = driver;
    next();
  } catch (error) {
    console.error("[Mobile Auth] Token verification error:", error);
    res.status(500).json({ error: "Failed to verify token" });
  }
};

// GET /api/v1/auth/driver/me - Get current driver info
router.get("/auth/driver/me", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    
    // Return driver info (without password and auth token)
    const { password, authToken, ...driverInfo } = driver;
    res.json({ driver: driverInfo });
  } catch (error) {
    console.error("Get driver info error:", error);
    res.status(500).json({ error: "Failed to get driver info" });
  }
});

// POST /api/v1/driver/location - Update driver GPS location
router.post("/driver/location", verifyDriverToken, async (req: any, res) => {
  console.log("[GPS ENDPOINT] POST /api/v1/driver/location called!");
  console.log("[GPS ENDPOINT] Request body:", JSON.stringify(req.body));
  console.log("[GPS ENDPOINT] Driver from token:", req.driver ? `#${req.driver.id} ${req.driver.firstName} ${req.driver.lastName}` : 'NO DRIVER');
  
  try {
    const locationSchema = z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
      location: z.string().optional(), // Optional location name like "Chicago, IL"
      speedMph: z.number().optional(),
      headingDegrees: z.number().optional(),
    });

    const locationData = locationSchema.parse(req.body);
    const driver = req.driver;

    console.log(`[GPS Update] Driver #${driver.id} (${driver.firstName} ${driver.lastName}) sending GPS: ${locationData.lat}, ${locationData.lng}`);

    // BACKWARD COMPATIBILITY: Determine vehicle ID with fallback logic
    // Priority: currentUnitId -> currentVehicleId (old way)
    let vehicleIdToUpdate: number | null = null;
    
    if (driver.currentUnitId) {
      // New way: Get vehicle through unit
      const unit = await storage.getUnit(driver.currentUnitId, driver.organizationId);
      if (unit && unit.currentVehicleId) {
        vehicleIdToUpdate = unit.currentVehicleId;
        console.log(`[GPS Update] Using vehicle #${vehicleIdToUpdate} from unit #${driver.currentUnitId}`);
      } else {
        console.log(`[GPS Update] Unit #${driver.currentUnitId} has no vehicle assigned`);
      }
    } else if (driver.currentVehicleId) {
      // Old way: Fallback to direct vehicle assignment
      vehicleIdToUpdate = driver.currentVehicleId;
      console.log(`[GPS Update] Fallback to direct vehicle #${vehicleIdToUpdate} (no unit assigned)`);
    }

    // Update driver's vehicle location if they have one assigned
    if (vehicleIdToUpdate) {
      const vehicle = await storage.getVehicle(vehicleIdToUpdate, driver.organizationId);
      
      if (vehicle) {
        console.log(`[GPS Update] Updating vehicle #${vehicle.id} (VIN: ${vehicle.vin})`);
        
        await storage.updateVehicle(vehicleIdToUpdate, {
          lat: locationData.lat,
          lng: locationData.lng,
          location: locationData.location || vehicle.location,
          speedMph: locationData.speedMph ?? vehicle.speedMph,
          headingDegrees: locationData.headingDegrees ?? vehicle.headingDegrees,
          lastUpdate: new Date(),
        });

        console.log(`[GPS Update] ✓ Vehicle updated successfully`);

        // Find ALL active orders for this driver and update GPS tracking with multi-tenant isolation
        const activeOrders = await storage.getActiveOrdersForDriver(driver.id, driver.organizationId);
        
        console.log(`[GPS Update] Active orders lookup for driver #${driver.id}: ${activeOrders.length} active order(s) found`);
        
        if (activeOrders.length > 0) {
          // Save GPS to ALL active orders
          for (const activeOrder of activeOrders) {
            console.log(`[GPS Update] Saving GPS to order_locations for order #${activeOrder.id} (${activeOrder.orderNumber})`);
            
            // Save GPS to order_locations (history)
            await storage.createOrderLocation({
              orderId: activeOrder.id,
              lat: locationData.lat,
              lng: locationData.lng,
              accuracy: 10, // Default GPS accuracy
              speed: locationData.speedMph || 0,
              heading: locationData.headingDegrees || null,
            });

            // Calculate distance left to delivery
            let distanceLeft = null;
            if (activeOrder.deliveryLat && activeOrder.deliveryLng) {
              const { calculateDistance } = await import('../utils/distance');
              distanceLeft = calculateDistance(
                locationData.lat,
                locationData.lng,
                activeOrder.deliveryLat,
                activeOrder.deliveryLng
              );
              console.log(`[GPS Update] Distance to delivery for order #${activeOrder.id}: ${distanceLeft?.toFixed(2)} miles`);
            }

            // Update current position in order
            await storage.updateOrder(activeOrder.id, {
              currentLat: locationData.lat,
              currentLng: locationData.lng,
              distanceLeftMiles: distanceLeft,
            });
          }
          
          console.log(`[GPS Update] ✓ GPS saved to ${activeOrders.length} active order(s)`);
        } else {
          console.log(`[GPS Update] ⚠️ No active orders found - GPS only updated in vehicle`);
        }

        res.json({ 
          message: "Location updated successfully",
          vehicle: {
            id: vehicle.id,
            lat: locationData.lat,
            lng: locationData.lng,
          },
          activeOrders: activeOrders.map(order => ({
            id: order.id,
            orderNumber: order.orderNumber,
            distanceLeft: order.distanceLeftMiles,
          })),
          ordersUpdated: activeOrders.length,
        });
      } else {
        res.status(404).json({ error: "Assigned vehicle not found" });
      }
    } else {
      res.status(400).json({ error: "Driver has no assigned vehicle" });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error", 
        details: error.errors 
      });
    }
    
    console.error("Update location error:", error);
    res.status(500).json({ error: "Failed to update location" });
  }
});

// GET /api/v1/driver/offers - Get all bids assigned to the authenticated driver (legacy endpoint)
router.get("/driver/offers", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;

    // Get bids with offer details in a single optimized query (LEFT JOIN)
    // This prevents N+1 query problem and ensures data isolation at SQL level
    // Pass driver.id and organizationId for multi-tenant isolation
    const enrichedBids = await storage.getBidsWithOffersForDriver(driver.id, driver.organizationId);

    res.json({ 
      offers: enrichedBids,
      count: enrichedBids.length 
    });
  } catch (error) {
    console.error("Get driver offers error:", error);
    res.status(500).json({ error: "Failed to get offers" });
  }
});

// GET /api/v1/driver/bids - Get all bids assigned to the authenticated driver
// Returns bids with full offer details for mobile app bid management
router.get("/driver/bids", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    const { status } = req.query;

    // Get bids with offer details using multi-tenant isolation
    let enrichedBids = await storage.getBidsWithOffersForDriver(driver.id, driver.organizationId);

    // Optional status filter
    if (status) {
      const statusFilter = status.toLowerCase();
      enrichedBids = enrichedBids.filter((bid: any) => {
        if (statusFilter === 'pending') return bid.status === 'pending' && bid.driverStatus === 'pending';
        if (statusFilter === 'accepted') return bid.driverStatus === 'accepted';
        if (statusFilter === 'rejected') return bid.driverStatus === 'rejected';
        if (statusFilter === 'won') return bid.status === 'won';
        if (statusFilter === 'lost') return bid.status === 'lost';
        return true;
      });
    }

    res.json({ 
      bids: enrichedBids.map((bid: any) => ({
        id: bid.id,
        status: bid.status,
        driverStatus: bid.driverStatus,
        price: bid.price,
        driverPayment: bid.driverPayment,
        createdAt: bid.createdAt,
        updatedAt: bid.updatedAt,
        offer: bid.offer ? {
          id: bid.offer.id,
          pickupCity: bid.offer.pickupCity,
          pickupState: bid.offer.pickupState,
          pickupZip: bid.offer.pickupZip,
          deliveryCity: bid.offer.deliveryCity,
          deliveryState: bid.offer.deliveryState,
          deliveryZip: bid.offer.deliveryZip,
          pickupDate: bid.offer.pickupDate,
          deliveryDate: bid.offer.deliveryDate,
          weight: bid.offer.weight,
          pieces: bid.offer.pieces,
          vehicleType: bid.offer.vehicleType,
          distance: bid.offer.distance,
          brokerCompany: bid.offer.brokerCompany,
          brokerEmail: bid.offer.brokerEmail,
          brokerPhone: bid.offer.brokerPhone,
          specialInstructions: bid.offer.specialInstructions,
        } : null,
      })),
      count: enrichedBids.length 
    });
  } catch (error) {
    console.error("Get driver bids error:", error);
    res.status(500).json({ error: "Failed to get bids" });
  }
});

// POST /api/v1/driver/offers/:id/accept - Accept a bid
router.post("/driver/offers/:id/accept", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    const bidId = parseInt(req.params.id);

    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const bid = await storage.getBid(bidId, driver.organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Verify this bid is assigned to the authenticated driver
    // Compare with driver.id - bids.assignedDriverId now references drivers.id directly
    if (bid.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "This bid is not assigned to you" });
    }

    // Check if already accepted or rejected
    if (bid.driverStatus === 'accepted') {
      return res.status(400).json({ error: "Bid already accepted" });
    }
    if (bid.driverStatus === 'rejected') {
      return res.status(400).json({ error: "Cannot accept a rejected bid" });
    }

    // Update driver status to accepted
    const updatedBid = await storage.updateBid(bidId, {
      driverStatus: 'accepted',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Broadcast event for real-time notification
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? driver.organizationId ?? 1,
      type: 'driver_accepted_bid',
      entityType: 'bid',
      entityId: bidId,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
      },
    });

    // Check if both driver and broker have confirmed
    // convertOfferToOrder fetches the latest bid state from database
    // and creates order only if BOTH driverStatus='accepted' AND brokerStatus='confirmed'
    const order = await convertOfferToOrder(bidId);

    if (order) {
      res.json({
        message: "Bid accepted and order created successfully",
        bid: updatedBid,
        order,
      });
    } else {
      res.json({
        message: "Bid accepted successfully. Waiting for broker confirmation.",
        bid: updatedBid,
      });
    }
  } catch (error) {
    console.error("Accept bid error:", error);
    res.status(500).json({ error: "Failed to accept bid" });
  }
});

// POST /api/v1/driver/offers/:id/reject - Reject a bid
router.post("/driver/offers/:id/reject", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    const bidId = parseInt(req.params.id);

    if (isNaN(bidId)) {
      return res.status(400).json({ error: "Invalid bid ID" });
    }

    const bid = await storage.getBid(bidId, driver.organizationId);
    if (!bid) {
      return res.status(404).json({ error: "Bid not found" });
    }

    // Verify this bid is assigned to the authenticated driver
    // Compare with driver.id - bids.assignedDriverId now references drivers.id directly
    if (bid.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "This bid is not assigned to you" });
    }

    // Check if already rejected or accepted
    if (bid.driverStatus === 'rejected') {
      return res.status(400).json({ error: "Bid already rejected" });
    }
    if (bid.driverStatus === 'accepted') {
      return res.status(400).json({ error: "Cannot reject an accepted bid" });
    }

    // Update driver status to rejected
    const updatedBid = await storage.updateBid(bidId, {
      driverStatus: 'rejected',
    });

    if (!updatedBid) {
      return res.status(500).json({ error: "Failed to update bid" });
    }

    // Broadcast event for real-time notification
    broadcastEvent({
      id: 0,
      organizationId: bid.organizationId ?? driver.organizationId ?? 1,
      type: 'driver_rejected_bid',
      entityType: 'bid',
      entityId: bidId,
      userId: bid.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        bidId,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
      },
    });

    res.json({
      message: "Bid rejected successfully",
      bid: updatedBid,
    });
  } catch (error) {
    console.error("Reject bid error:", error);
    res.status(500).json({ error: "Failed to reject bid" });
  }
});

// GET /api/v1/driver/orders - Get all active orders assigned to the authenticated driver
router.get("/driver/orders", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;

    // Get all orders assigned to this driver (active orders only) with multi-tenant isolation
    const orders = await storage.getOrdersByDriver(driver.id, driver.organizationId);

    res.json({ 
      orders,
      count: orders.length 
    });
  } catch (error) {
    console.error("Get driver orders error:", error);
    res.status(500).json({ error: "Failed to get orders" });
  }
});

// PATCH /api/v1/driver/orders/:id/status - Update order status by driver
router.patch("/driver/orders/:id/status", verifyDriverToken, async (req: any, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const driver = req.driver;

    if (isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    // Validate status
    const statusSchema = z.object({
      status: z.enum(['in_progress', 'picked_up', 'in_transit', 'delivered']),
    });

    const { status: newStatus } = statusSchema.parse(req.body);

    // Get the order and verify it belongs to this driver with multi-tenant isolation
    const order = await storage.getOrder(orderId, driver.organizationId);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "You are not assigned to this order" });
    }

    // Save old status for history
    const oldStatus = order.status;

    // Update order status in database (single source of truth)
    const updatedOrder = await storage.updateOrder(orderId, {
      status: newStatus,
    });

    console.log(`[Driver Status Update] Driver #${driver.id} (${driver.firstName} ${driver.lastName}) changed order #${orderId} status: ${oldStatus} → ${newStatus}`);

    // Create history entry
    await storage.createOrderHistory({
      orderId: orderId,
      userId: null, // Driver updates, not dispatcher user
      action: 'status_updated',
      fieldName: 'status',
      oldValue: oldStatus,
      newValue: newStatus,
      description: `Driver ${driver.firstName} ${driver.lastName} changed status from "${oldStatus}" to "${newStatus}"`,
    });

    // Broadcast WebSocket event to notify dispatcher
    broadcastEvent({
      id: 0,
      organizationId: order.organizationId ?? driver.organizationId ?? 1,
      type: 'order_status_changed',
      entityType: 'order',
      entityId: orderId,
      userId: order.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        orderId,
        orderNumber: order.orderNumber,
        oldStatus,
        newStatus,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
        updatedBy: 'driver',
      },
    });

    res.json({
      message: "Order status updated successfully",
      order: updatedOrder,
      oldStatus,
      newStatus,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error. Valid statuses: in_progress, picked_up, in_transit, delivered", 
        details: error.errors 
      });
    }
    
    console.error("Update order status error:", error);
    res.status(500).json({ error: "Failed to update order status" });
  }
});

// POST /api/v1/driver/orders/:orderId/documents - Upload document to order
router.post("/driver/orders/:orderId/documents", verifyDriverToken, upload.single('file'), async (req: any, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const driver = req.driver;

    if (isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Validate document type
    const documentTypeSchema = z.object({
      documentType: z.enum(['bill_of_lading', 'proof_of_delivery', 'cargo_photo', 'damage_report', 'signature']),
      notes: z.string().optional(),
    });

    const { documentType, notes } = documentTypeSchema.parse(req.body);

    // Get the order and verify it belongs to this driver with multi-tenant isolation
    const order = await storage.getOrder(orderId, driver.organizationId);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "You are not assigned to this order" });
    }

    // Generate storage key with organization isolation
    const { buildOrgPath } = await import('../services/object-storage-service');
    const filename = `${Date.now()}_${nanoid(8)}_${req.file.originalname}`;
    const storageKey = buildOrgPath(driver.organizationId, `orders/${orderId}`, filename);

    // Upload to Object Storage with organization metadata
    await uploadToObjectStorage(storageKey, req.file.buffer, req.file.mimetype, driver.organizationId, driver.id);

    // Create document record in database
    const document = await storage.createOrderDocument({
      orderId,
      documentType,
      fileName: req.file.originalname,
      fileUrl: storageKey,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: driver.id,
      uploadedByType: 'driver',
      status: 'pending',
      notes: notes || null,
    });

    console.log(`[Document Upload] Driver #${driver.id} uploaded ${documentType} for order #${orderId}: ${req.file.originalname}`);

    // Broadcast WebSocket event to notify dispatcher
    broadcastEvent({
      id: 0,
      organizationId: order.organizationId ?? driver.organizationId ?? 1,
      type: 'document_uploaded',
      entityType: 'order',
      entityId: orderId,
      userId: order.userId,
      createdAt: new Date(),
      isArchived: false,
      data: {
        orderId,
        orderNumber: order.orderNumber,
        documentId: document.id,
        documentType,
        fileName: req.file.originalname,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
      },
    });

    res.status(201).json({
      message: "Document uploaded successfully",
      document: {
        id: document.id,
        orderId: document.orderId,
        documentType: document.documentType,
        fileName: document.fileName,
        fileSize: document.fileSize,
        mimeType: document.mimeType,
        status: document.status,
        uploadedAt: document.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error. Valid document types: bill_of_lading, proof_of_delivery, cargo_photo, damage_report, signature", 
        details: error.errors 
      });
    }
    
    console.error("Upload document error:", error);
    res.status(500).json({ error: "Failed to upload document" });
  }
});

// GET /api/v1/driver/orders/:orderId/documents - Get all documents for an order
router.get("/driver/orders/:orderId/documents", verifyDriverToken, async (req: any, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const driver = req.driver;

    if (isNaN(orderId)) {
      return res.status(400).json({ error: "Invalid order ID" });
    }

    // Get the order and verify it belongs to this driver with multi-tenant isolation
    const order = await storage.getOrder(orderId, driver.organizationId);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "You are not assigned to this order" });
    }

    // Get all documents for this order with organization isolation
    const documents = await storage.getOrderDocuments(orderId, driver.organizationId);

    res.json({
      documents: documents.map(doc => ({
        id: doc.id,
        orderId: doc.orderId,
        documentType: doc.documentType,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        status: doc.status,
        notes: doc.notes,
        uploadedBy: doc.uploadedBy,
        uploadedByType: doc.uploadedByType,
        uploadedAt: doc.createdAt,
      })),
      count: documents.length,
    });
  } catch (error) {
    console.error("Get order documents error:", error);
    res.status(500).json({ error: "Failed to get documents" });
  }
});

// GET /api/v1/driver/documents/:documentId - Download a document
router.get("/driver/documents/:documentId", verifyDriverToken, async (req: any, res) => {
  try {
    const documentId = parseInt(req.params.documentId);
    const driver = req.driver;

    if (isNaN(documentId)) {
      return res.status(400).json({ error: "Invalid document ID" });
    }

    // Get the document with organization isolation
    const document = await storage.getOrderDocument(documentId, driver.organizationId);
    
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    if (!document.orderId) {
      return res.status(400).json({ error: "Document is not associated with an order" });
    }

    // Get the order to verify access with multi-tenant isolation
    const order = await storage.getOrder(document.orderId, driver.organizationId);
    
    if (!order) {
      return res.status(404).json({ error: "Associated order not found" });
    }

    // Verify this driver is assigned to the order
    if (order.assignedDriverId !== driver.id) {
      return res.status(403).json({ error: "You don't have permission to access this document" });
    }

    // Get file from Object Storage with organization validation
    const fileBuffer = await getObjectUrl(document.fileUrl, driver.organizationId);

    // Set response headers
    res.set({
      'Content-Type': document.mimeType || 'application/octet-stream',
      'Content-Length': document.fileSize || fileBuffer.length,
      'Content-Disposition': `attachment; filename="${document.fileName}"`,
    });

    res.send(fileBuffer);
  } catch (error) {
    console.error("Download document error:", error);
    res.status(500).json({ error: "Failed to download document" });
  }
});

// ============== Driver Messages API (Mobile) ==============

// GET /api/v1/driver/messages - Get all messages for the driver
router.get("/driver/messages", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    
    const messages = await storage.getDriverMessages(driver.id, driver.organizationId);
    
    res.json({ 
      messages,
      count: messages.length
    });
  } catch (error) {
    console.error("Get driver messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/v1/driver/messages - Send a message to dispatcher
router.post("/driver/messages", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    
    const messageSchema = z.object({
      message: z.string().min(1).max(2000),
      orderId: z.number().optional(),
      bidId: z.number().optional(),
    });

    const { message, orderId, bidId } = messageSchema.parse(req.body);

    const newMessage = await storage.createDriverMessage({
      organizationId: driver.organizationId,
      driverId: driver.id,
      dispatcherId: null,
      senderType: 'driver',
      senderId: driver.id,
      message: message.trim(),
      orderId: orderId || null,
      bidId: bidId || null,
      isRead: false,
    });

    // Broadcast to dispatchers in the organization
    broadcastEvent({
      id: 0,
      organizationId: driver.organizationId,
      type: 'driver_message_received',
      entityType: 'driver',
      entityId: driver.id,
      userId: null,
      createdAt: new Date(),
      isArchived: false,
      data: {
        message: newMessage,
        driverId: driver.id,
        driverName: `${driver.firstName} ${driver.lastName}`,
      }
    });

    res.status(201).json({ 
      message: newMessage,
      success: true
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: "Validation error", 
        details: error.errors 
      });
    }
    
    console.error("Send driver message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// GET /api/v1/driver/messages/unread-count - Get unread messages count
router.get("/driver/messages/unread-count", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    
    const count = await storage.getUnreadDriverMessagesCount(driver.id, driver.organizationId);
    
    res.json({ unreadCount: count });
  } catch (error) {
    console.error("Get unread count error:", error);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
});

// PUT /api/v1/driver/messages/:id/read - Mark message as read
router.put("/driver/messages/:id/read", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    const messageId = parseInt(req.params.id);
    
    if (isNaN(messageId)) {
      return res.status(400).json({ error: "Invalid message ID" });
    }

    // Verify message belongs to this driver
    const message = await storage.getDriverMessage(messageId);
    if (!message || message.driverId !== driver.id) {
      return res.status(404).json({ error: "Message not found" });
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

// ============== Driver Configuration API ==============

// GET /api/v1/driver/config - Get driver app configuration
router.get("/driver/config", verifyDriverToken, async (req: any, res) => {
  try {
    const driver = req.driver;
    
    // Configuration for mobile app
    const config = {
      gpsIntervalSeconds: 600, // 10 minutes (was 30 seconds)
      gpsEnabled: true,
      messagePollingIntervalSeconds: 30,
      orderPollingIntervalSeconds: 60,
      maxDocumentSizeMb: 10,
      allowedDocumentTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      version: '1.0.0',
    };

    res.json({ 
      config,
      driver: {
        id: driver.id,
        firstName: driver.firstName,
        lastName: driver.lastName,
        currentUnitId: driver.currentUnitId,
        currentVehicleId: driver.currentVehicleId,
        organizationId: driver.organizationId,
      }
    });
  } catch (error) {
    console.error("Get driver config error:", error);
    res.status(500).json({ error: "Failed to get configuration" });
  }
});

export default router;
