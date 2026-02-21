import { Router } from "express";
import { storage } from "../storage";
import { insertVehicleSchema, unitHistory } from "@shared/schema";
import { validateRequest } from "../middleware/validation";
import { authMiddleware } from "../middleware/auth";
import { broadcastEvent } from "../websocket-utils";
import { db } from "../db";

const router = Router();
router.use(authMiddleware);

// GET /api/vehicles - Get all vehicles with optional filters (requires auth for multi-tenant isolation)
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { carrierId, status, minimal } = req.query;
    
    // Validate carrierId parameter
    if (carrierId) {
      const parsedCarrierId = parseInt(carrierId as string);
      if (isNaN(parsedCarrierId)) {
        return res.status(400).json({ error: "Invalid carrierId. Must be a number." });
      }
    }
    
    // Validate status parameter
    const validStatuses = ["in_service", "out_of_service", "busy", "available"];
    if (status && typeof status === "string" && !validStatuses.includes(status.toLowerCase())) {
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
      });
    }
    
    const parsedCarrierId = carrierId ? parseInt(carrierId as string) : undefined;
    const parsedStatus = status ? (status as string).toLowerCase() : undefined;
    
    // Only pass organizationId if user is authenticated (not null/undefined)
    const orgFilter = (organizationId !== null && organizationId !== undefined) ? organizationId : undefined;
    
    const vehicles = await storage.getVehicles(
      parsedCarrierId, 
      parsedStatus, 
      orgFilter, 
      minimal === 'true' // Pass minimal flag to skip joins
    );
    res.json({ vehicles });
  } catch (error) {
    console.error("Get vehicles error:", error);
    res.status(500).json({ error: "Failed to fetch vehicles" });
  }
});

// GET /api/vehicles/:id - Get single vehicle
router.get("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid vehicle ID" });
    }
    
    const vehicle = await storage.getVehicle(id, organizationId);
    
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    
    res.json({ vehicle });
  } catch (error) {
    console.error("Get vehicle error:", error);
    res.status(500).json({ error: "Failed to fetch vehicle" });
  }
});

// POST /api/vehicles - Create new vehicle
const createVehicleSchema = insertVehicleSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

router.post("/", validateRequest(createVehicleSchema), async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const vehicle = await storage.createVehicle({
      ...req.body,
      organizationId: req.user?.organizationId ?? null,
    });
    res.status(201).json({ vehicle });
  } catch (error) {
    console.error("Create vehicle error:", error);
    res.status(500).json({ error: "Failed to create vehicle" });
  }
});

// PATCH/PUT /api/vehicles/:id - Update vehicle
const updateVehicleSchema = insertVehicleSchema.partial().omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

const updateVehicleHandler = async (req: any, res: any) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid vehicle ID" });
    }
    
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const vehicle = await storage.updateVehicle(id, req.body, organizationId);
    
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    
    res.json({ vehicle });
  } catch (error) {
    console.error("Update vehicle error:", error);
    res.status(500).json({ error: "Failed to update vehicle" });
  }
};

router.patch("/:id", validateRequest(updateVehicleSchema), updateVehicleHandler);
router.put("/:id", validateRequest(updateVehicleSchema), updateVehicleHandler);

// PATCH /api/vehicles/:id/gps - Manually update GPS position
router.patch("/:id/gps", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    const { lat, lng } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid vehicle ID" });
    }
    
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    if (!lat || !lng || typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ error: "Valid lat and lng coordinates required" });
    }
    
    console.log(`[Manual GPS] Dispatcher ${req.user.id} updating vehicle ${id} to ${lat}, ${lng}`);
    
    // Update vehicle GPS position
    const vehicle = await storage.updateVehicle(id, { lat, lng }, organizationId);
    
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    
    // Record GPS change in unit_history if vehicle is assigned to a unit
    if (vehicle.currentUnitId) {
      await db.insert(unitHistory).values({
        unitId: vehicle.currentUnitId,
        userId: req.user.id,
        action: 'gps_updated',
        fieldName: 'gps_position',
        oldValue: null,
        newValue: JSON.stringify({ lat, lng }),
        description: `GPS position manually updated to ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      });
    }
    
    // Check if vehicle has assigned driver with active order
    const driver = await storage.getDriverByVehicleId(id, organizationId);
    
    if (driver) {
      console.log(`[Manual GPS] Vehicle ${id} has driver ${driver.id}, checking for active orders`);
      const activeOrder = await storage.getActiveOrderForDriver(driver.id);
      
      if (activeOrder) {
        console.log(`[Manual GPS] Creating order_location for order ${activeOrder.id}`);
        await storage.createOrderLocation({
          orderId: activeOrder.id,
          lat,
          lng,
          timestamp: new Date(),
          source: 'manual_dispatcher',
        });
      }
    }
    
    // Broadcast WebSocket event
    broadcastEvent({
      id: 0,
      organizationId: vehicle.organizationId ?? 1,
      type: 'vehicle_gps_updated',
      entityType: 'vehicle',
      entityId: vehicle.id,
      userId: req.user.id,
      createdAt: new Date(),
      isArchived: false,
      data: {
        vehicleId: vehicle.id,
        lat,
        lng,
        source: 'manual_dispatcher',
        updatedBy: req.user.email || req.user.id,
      },
    });
    
    console.log(`[Manual GPS] Successfully updated vehicle ${id} GPS position`);
    
    res.json({ 
      success: true,
      vehicle,
      message: 'GPS position updated successfully'
    });
  } catch (error) {
    console.error("Update vehicle GPS error:", error);
    res.status(500).json({ error: "Failed to update GPS position" });
  }
});

// DELETE /api/vehicles/:id - Delete vehicle
router.delete("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid vehicle ID" });
    }
    
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const success = await storage.deleteVehicle(id, organizationId);
    
    if (!success) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    
    res.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    console.error("Delete vehicle error:", error);
    res.status(500).json({ error: "Failed to delete vehicle" });
  }
});

export default router;
