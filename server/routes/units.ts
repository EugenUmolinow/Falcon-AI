import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { db } from "../db";
import { units, unitHistory, drivers, vehicles, users } from "@shared/schema";
import { eq, and, desc, or, sql, like, ilike, inArray } from "drizzle-orm";
import {
  createUnit,
  createUnitWithAutoNumber,
  assignDriverToUnit,
  assignVehicleToUnit,
  unassignDriverFromUnit,
  unassignVehicleFromUnit,
  updateUnitStatus,
  updateUnitNotes,
  validateUnitNumber,
} from "../services/unit-service";

const router = Router();

router.use(authMiddleware);

// GET /api/units - Get all units with optional filters
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { status, search, responsibleDispatcherId, minimal } = req.query;

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Build where conditions
    const conditions = [eq(units.organizationId, organizationId)];

    // Apply status filter
    if (status && typeof status === "string") {
      conditions.push(eq(units.status, status));
    }

    // Apply responsible dispatcher filter (for "My Team" functionality)
    if (responsibleDispatcherId && typeof responsibleDispatcherId === "string") {
      const dispatcherId = parseInt(responsibleDispatcherId);
      if (!isNaN(dispatcherId)) {
        conditions.push(eq(units.responsibleDispatcherId, dispatcherId));
      }
    }

    // Apply search filter - search across unit number, driver name, vehicle make/model/type
    // Split search into words to match "Prince Andre Scurlark" -> firstName="Prince Andre", lastName="Scurlark"
    let matchingDriverIds: number[] = [];
    let matchingVehicleIds: number[] = [];
    
    if (search && typeof search === "string" && search.trim()) {
      const searchWords = search.trim().split(/\s+/).filter(w => w.length > 0);
      const searchTerm = `%${search.trim()}%`;
      
      console.log(`[Units Search] Searching for: "${search.trim()}", words: [${searchWords.join(', ')}]`);
      
      // Build driver search conditions - match ANY word in firstName OR lastName
      const driverWordConditions = searchWords.map(word => 
        or(
          ilike(drivers.firstName, `%${word}%`),
          ilike(drivers.lastName, `%${word}%`)
        )
      );
      
      // Find drivers matching ANY of the search words
      const matchingDrivers = await db
        .select({ id: drivers.id, firstName: drivers.firstName, lastName: drivers.lastName })
        .from(drivers)
        .where(
          and(
            eq(drivers.organizationId, organizationId),
            or(...driverWordConditions)
          )
        );
      matchingDriverIds = matchingDrivers.map(d => d.id);
      
      console.log(`[Units Search] Found ${matchingDrivers.length} matching drivers:`, matchingDrivers.map(d => `${d.firstName} ${d.lastName} (ID: ${d.id})`));
      
      // Build vehicle search conditions - match ANY word in makeModel OR vehicleType
      const vehicleWordConditions = searchWords.map(word =>
        or(
          ilike(vehicles.makeModel, `%${word}%`),
          ilike(vehicles.vehicleType, `%${word}%`)
        )
      );
      
      // Find vehicles matching ANY of the search words
      const matchingVehicles = await db
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(
          and(
            eq(vehicles.organizationId, organizationId),
            or(...vehicleWordConditions)
          )
        );
      matchingVehicleIds = matchingVehicles.map(v => v.id);
      
      console.log(`[Units Search] Found ${matchingVehicles.length} matching vehicles`);
      
      // Build OR condition: unitNumber OR driver match OR vehicle match
      const searchConditions = [ilike(units.unitNumber, searchTerm)];
      
      if (matchingDriverIds.length > 0) {
        searchConditions.push(inArray(units.currentDriverId, matchingDriverIds));
      }
      if (matchingVehicleIds.length > 0) {
        searchConditions.push(inArray(units.currentVehicleId, matchingVehicleIds));
      }
      
      console.log(`[Units Search] Search conditions count: ${searchConditions.length}`);
      
      conditions.push(or(...searchConditions)!);
    }

    // Apply availableOnly filter - exclude not_available units and non-active drivers
    const availableOnly = req.query.availableOnly === "true";
    if (availableOnly) {
      conditions.push(eq(units.status, "available"));
    }

    // MINIMAL MODE - Fast load for Load Board (only GPS coordinates)
    // Optimized: Avoid slow LEFT JOIN for 500+ units - use separate queries instead
    if (minimal === "true") {
      // 1. Load units without JOIN (fast)
      const unitsList = await db
        .select()
        .from(units)
        .where(and(...conditions))
        .orderBy(units.id);

      // 2. Collect vehicle IDs
      const vehicleIds = unitsList
        .filter((u) => u.currentVehicleId)
        .map((u) => u.currentVehicleId as number);

      // 3. Load only GPS coordinates for assigned vehicles (fast)
      const vehiclesGPSMap = new Map<number, { lat: number | null; lng: number | null }>();
      if (vehicleIds.length > 0) {
        const vehiclesList = await db
          .select({ id: vehicles.id, lat: vehicles.lat, lng: vehicles.lng })
          .from(vehicles)
          .where(inArray(vehicles.id, vehicleIds));
        vehiclesList.forEach((v) => vehiclesGPSMap.set(v.id, { lat: v.lat, lng: v.lng }));
      }

      // 4. Map results in memory (instant)
      const minimalUnits = unitsList.map((unit) => {
        const vehicleGPS = unit.currentVehicleId ? vehiclesGPSMap.get(unit.currentVehicleId) : null;
        return {
          id: unit.id,
          unitNumber: unit.unitNumber,
          status: unit.status,
          currentVehicleId: unit.currentVehicleId,
          lat: vehicleGPS?.lat || null,
          lng: vehicleGPS?.lng || null,
        };
      });

      return res.json({ units: minimalUnits });
    }

    // FULL MODE - Execute query - get units first
    const unitsList = await db
      .select()
      .from(units)
      .where(and(...conditions))
      .orderBy(units.id);

    // Get all driver IDs and vehicle IDs
    const driverIds = unitsList
      .filter((u) => u.currentDriverId)
      .map((u) => u.currentDriverId as number);
    const vehicleIds = unitsList
      .filter((u) => u.currentVehicleId)
      .map((u) => u.currentVehicleId as number);

    // Fetch drivers and vehicles
    const driversMap = new Map();
    const vehiclesMap = new Map();

    if (driverIds.length > 0) {
      const driversList = await db
        .select()
        .from(drivers)
        .where(inArray(drivers.id, driverIds));
      driversList.forEach((d) => driversMap.set(d.id, d));
    }

    if (vehicleIds.length > 0) {
      const vehiclesList = await db
        .select()
        .from(vehicles)
        .where(inArray(vehicles.id, vehicleIds));
      vehiclesList.forEach((v) => vehiclesMap.set(v.id, v));
    }

    // Get all responsible dispatcher IDs for fetching names
    const responsibleDispatcherIds = unitsList
      .filter((u) => u.responsibleDispatcherId)
      .map((u) => u.responsibleDispatcherId as number);

    // Fetch responsible dispatchers
    const dispatchersMap = new Map();
    if (responsibleDispatcherIds.length > 0) {
      const dispatchersList = await db
        .select()
        .from(users)
        .where(inArray(users.id, responsibleDispatcherIds));
      dispatchersList.forEach((d) => dispatchersMap.set(d.id, d));
    }

    // Get GPS update history for all units
    const unitIds = unitsList.map((u) => u.id);
    const gpsHistoryMap = new Map();
    
    if (unitIds.length > 0) {
      // Get the latest GPS update for each unit
      const gpsHistory = await db
        .select({
          unitId: unitHistory.unitId,
          userId: unitHistory.userId,
          createdAt: unitHistory.createdAt,
        })
        .from(unitHistory)
        .where(
          and(
            inArray(unitHistory.unitId, unitIds),
            eq(unitHistory.action, 'gps_updated')
          )
        )
        .orderBy(desc(unitHistory.createdAt));

      // Group by unitId and take the latest one
      gpsHistory.forEach((record) => {
        if (!gpsHistoryMap.has(record.unitId)) {
          gpsHistoryMap.set(record.unitId, record);
        }
      });

      // Fetch user names for GPS updates
      const gpsUserIds = Array.from(gpsHistoryMap.values())
        .filter((r) => r.userId)
        .map((r) => r.userId as number);

      const gpsUsersMap = new Map();
      if (gpsUserIds.length > 0) {
        const gpsUsersList = await db
          .select()
          .from(users)
          .where(inArray(users.id, gpsUserIds));
        gpsUsersList.forEach((u) => gpsUsersMap.set(u.id, u));
      }

      // Enrich GPS history with user data
      gpsHistoryMap.forEach((record, unitId) => {
        const user = record.userId ? gpsUsersMap.get(record.userId) : null;
        gpsHistoryMap.set(unitId, {
          ...record,
          userName: user ? user.username : null,
        });
      });
    }

    // Combine results with GPS coordinates (use existing location from DB - NO geocoding!)
    const results = unitsList.map((unit) => {
      const driver = unit.currentDriverId
        ? driversMap.get(unit.currentDriverId)
        : null;
      const vehicle = unit.currentVehicleId
        ? vehiclesMap.get(unit.currentVehicleId)
        : null;
      const responsibleDispatcher = unit.responsibleDispatcherId
        ? dispatchersMap.get(unit.responsibleDispatcherId)
        : null;
      const gpsUpdate = gpsHistoryMap.get(unit.id);

      // Use existing location from vehicle database, or fallback to coordinates
      const location = vehicle?.location || (vehicle?.lat && vehicle?.lng ? `${vehicle.lat.toFixed(4)}, ${vehicle.lng.toFixed(4)}` : null);

      return {
        ...unit,
        driverFirstName: driver?.firstName || null,
        driverLastName: driver?.lastName || null,
        driverPhone: driver?.phone || null,
        driverStatus: driver?.status || null,
        vehicleVin: vehicle?.vin || null,
        vehicleMake: vehicle?.make || null,
        vehicleModel: vehicle?.model || null,
        vehicleYear: vehicle?.year || null,
        vehiclePlateNumber: vehicle?.plateNumber || null,
        vehicleType: vehicle?.vehicleType || null,
        vehicleSize: vehicle?.size || null,
        vehiclePayloadLbs: vehicle?.payloadLbs || null,
        vehicleDimensionsLengthIn: vehicle?.dimensionsLengthIn || null,
        vehicleDimensionsWidthIn: vehicle?.dimensionsWidthIn || null,
        vehicleDimensionsHeightIn: vehicle?.dimensionsHeightIn || null,
        // GPS coordinates from vehicle (for distance calculation in Load Board)
        lat: vehicle?.lat || null,
        lng: vehicle?.lng || null,
        location: location,
        // GPS update tracking
        gpsUpdatedBy: gpsUpdate?.userId ? gpsUpdate.userName : (driver ? `${driver.firstName} ${driver.lastName}` : null),
        gpsUpdatedAt: gpsUpdate?.createdAt || vehicle?.lastUpdate || null,
        gpsUpdatedByType: gpsUpdate?.userId ? 'dispatcher' : 'driver',
        // Responsible dispatcher name
        responsibleDispatcherName: responsibleDispatcher?.username || null,
      };
    });

    res.json({ units: results });
  } catch (error) {
    console.error("Get units error:", error);
    res.status(500).json({ error: "Failed to fetch units" });
  }
});

// GET /api/units/:id - Get a single unit by ID
router.get("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const [unit] = await db
      .select({
        id: units.id,
        unitNumber: units.unitNumber,
        status: units.status,
        notes: units.notes,
        notesUpdatedAt: units.notesUpdatedAt,
        currentDriverId: units.currentDriverId,
        currentVehicleId: units.currentVehicleId,
        responsibleDispatcherId: units.responsibleDispatcherId,
        lastBidAt: units.lastBidAt,
        createdAt: units.createdAt,
        updatedAt: units.updatedAt,
        organizationId: units.organizationId,
      })
      .from(units)
      .where(and(eq(units.id, id), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Fetch driver details if assigned
    let driver = null;
    if (unit.currentDriverId) {
      const [driverData] = await db
        .select()
        .from(drivers)
        .where(eq(drivers.id, unit.currentDriverId))
        .limit(1);
      driver = driverData || null;
    }

    // Fetch vehicle details if assigned
    let vehicle = null;
    if (unit.currentVehicleId) {
      const [vehicleData] = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, unit.currentVehicleId))
        .limit(1);
      vehicle = vehicleData || null;
    }

    // Fetch responsible dispatcher details if assigned
    let responsibleDispatcher = null;
    if (unit.responsibleDispatcherId) {
      const [dispatcherData] = await db
        .select({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          licenseType: users.licenseType,
        })
        .from(users)
        .where(eq(users.id, unit.responsibleDispatcherId))
        .limit(1);
      responsibleDispatcher = dispatcherData || null;
    }

    res.json({ unit: { ...unit, driver, vehicle, responsibleDispatcher } });
  } catch (error) {
    console.error("Get unit error:", error);
    res.status(500).json({ error: "Failed to fetch unit" });
  }
});

// GET /api/units/:id/history - Get unit change history
router.get("/:id/history", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Fetch history
    const history = await db
      .select()
      .from(unitHistory)
      .where(eq(unitHistory.unitId, unitId))
      .orderBy(desc(unitHistory.createdAt))
      .limit(100);

    res.json({ history });
  } catch (error) {
    console.error("Get unit history error:", error);
    res.status(500).json({ error: "Failed to fetch unit history" });
  }
});

// POST /api/units - Create a new unit with auto-generated number
router.post("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { status, notes, responsibleDispatcherId } = req.body;

    const unit = await createUnitWithAutoNumber({
      organizationId,
      status: status || "available",
      notes: notes || null,
      responsibleDispatcherId: responsibleDispatcherId || null,
      userId,
    });

    res.status(201).json({ unit });
  } catch (error: any) {
    console.error("Create unit error:", error);
    res.status(500).json({ error: error.message || "Failed to create unit" });
  }
});

// POST /api/units/manual - Create a unit with manual unit number
router.post("/manual", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { unitNumber, status, notes, responsibleDispatcherId } = req.body;

    if (!unitNumber || !validateUnitNumber(unitNumber)) {
      return res.status(400).json({ 
        error: "Invalid unit number (must be 1-20 characters)" 
      });
    }

    const unit = await createUnit({
      organizationId,
      unitNumber,
      status: status || "available",
      notes: notes || null,
      responsibleDispatcherId: responsibleDispatcherId || null,
      userId,
    });

    res.status(201).json({ unit });
  } catch (error: any) {
    console.error("Create unit error:", error);
    
    // Check for unique constraint violation
    if (error?.code === '23505') {
      return res.status(409).json({ 
        error: "Unit number already exists for this organization" 
      });
    }

    res.status(500).json({ error: error.message || "Failed to create unit" });
  }
});

// PATCH /api/units/:id/status - Update unit status
router.patch("/:id/status", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: "Status is required" });
    }

    // Validate status
    const validStatuses = ["locked", "not_available", "available", "in_bid", "on_load"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status value" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    const result = await updateUnitStatus({
      unitId,
      status,
      userId,
    });

    res.json(result);
  } catch (error: any) {
    console.error("Update unit status error:", error);
    res.status(500).json({ error: error.message || "Failed to update status" });
  }
});

// PATCH /api/units/:id/notes - Update unit notes
router.patch("/:id/notes", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { notes } = req.body;

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    const result = await updateUnitNotes(
      unitId,
      notes || null,
      userId
    );

    res.json(result);
  } catch (error: any) {
    console.error("Update unit notes error:", error);
    res.status(500).json({ error: error.message || "Failed to update notes" });
  }
});

// PATCH /api/units/:id/responsible-dispatcher - Update responsible dispatcher
router.patch("/:id/responsible-dispatcher", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { dispatcherId } = req.body;

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // If dispatcherId is provided, verify dispatcher belongs to same organization
    if (dispatcherId) {
      const [dispatcher] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, dispatcherId), eq(users.organizationId, organizationId)))
        .limit(1);

      if (!dispatcher) {
        return res.status(404).json({ error: "Dispatcher not found" });
      }
    }

    // Update responsible dispatcher
    await db.transaction(async (tx) => {
      await tx
        .update(units)
        .set({
          responsibleDispatcherId: dispatcherId || null,
          updatedAt: new Date(),
        })
        .where(eq(units.id, unitId));

      // Log history
      await tx.insert(unitHistory).values({
        unitId,
        userId,
        action: "responsible_dispatcher_changed",
        fieldName: "responsibleDispatcherId",
        oldValue: String(unit.id), // Will be replaced by actual old value from query
        newValue: dispatcherId ? String(dispatcherId) : null,
        description: dispatcherId ? `Responsible dispatcher assigned` : `Responsible dispatcher removed`,
      });
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error("Update responsible dispatcher error:", error);
    res.status(500).json({ error: error.message || "Failed to update responsible dispatcher" });
  }
});

// PATCH /api/units/:id/unit-number - Update unit number
router.patch("/:id/unit-number", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { unitNumber } = req.body;

    if (!unitNumber || !validateUnitNumber(unitNumber)) {
      return res.status(400).json({ 
        error: "Invalid unit number (must be 1-20 characters)" 
      });
    }

    // Verify unit belongs to organization
    const [existingUnit] = await db
      .select({ id: units.id, unitNumber: units.unitNumber })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!existingUnit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Check if new unit number already exists for this organization (excluding current unit)
    const [duplicate] = await db
      .select({ id: units.id })
      .from(units)
      .where(
        and(
          eq(units.organizationId, organizationId),
          eq(units.unitNumber, unitNumber),
          sql`${units.id} != ${unitId}`
        )
      )
      .limit(1);

    if (duplicate) {
      return res.status(409).json({ 
        error: "Unit number already exists for this organization" 
      });
    }

    const oldUnitNumber = existingUnit.unitNumber;

    // Update unit number
    await db.transaction(async (tx) => {
      await tx
        .update(units)
        .set({
          unitNumber,
          updatedAt: new Date(),
        })
        .where(eq(units.id, unitId));

      // Log history
      await tx.insert(unitHistory).values({
        unitId,
        userId,
        action: "unit_number_changed",
        fieldName: "unitNumber",
        oldValue: oldUnitNumber,
        newValue: unitNumber,
        description: `Unit number changed from "${oldUnitNumber}" to "${unitNumber}"`,
      });
    });

    res.json({ success: true, unitNumber });
  } catch (error: any) {
    console.error("Update unit number error:", error);
    
    // Check for unique constraint violation
    if (error?.code === '23505') {
      return res.status(409).json({ 
        error: "Unit number already exists for this organization" 
      });
    }
    
    res.status(500).json({ error: error.message || "Failed to update unit number" });
  }
});

// POST /api/units/:id/assign-driver - Assign driver to unit
router.post("/:id/assign-driver", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { driverId } = req.body;

    if (!driverId) {
      return res.status(400).json({ error: "Driver ID is required" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Verify driver belongs to same organization
    const [driver] = await db
      .select({ id: drivers.id })
      .from(drivers)
      .where(and(eq(drivers.id, driverId), eq(drivers.organizationId, organizationId)))
      .limit(1);

    if (!driver) {
      return res.status(404).json({ error: "Driver not found" });
    }

    const result = await assignDriverToUnit({
      unitId,
      driverId,
      userId,
    });

    res.json(result);
  } catch (error: any) {
    console.error("Assign driver error:", error);
    res.status(500).json({ error: error.message || "Failed to assign driver" });
  }
});

// POST /api/units/:id/assign-vehicle - Assign vehicle to unit
router.post("/:id/assign-vehicle", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    const { vehicleId } = req.body;

    if (!vehicleId) {
      return res.status(400).json({ error: "Vehicle ID is required" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Verify vehicle belongs to same organization
    const [vehicle] = await db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.organizationId, organizationId)))
      .limit(1);

    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    const result = await assignVehicleToUnit({
      unitId,
      vehicleId,
      userId,
    });

    res.json(result);
  } catch (error: any) {
    console.error("Assign vehicle error:", error);
    res.status(500).json({ error: error.message || "Failed to assign vehicle" });
  }
});

// DELETE /api/units/:id/unassign-driver - Unassign driver from unit
router.delete("/:id/unassign-driver", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    const result = await unassignDriverFromUnit(
      unitId,
      userId
    );

    res.json(result);
  } catch (error: any) {
    console.error("Unassign driver error:", error);
    res.status(500).json({ error: error.message || "Failed to unassign driver" });
  }
});

// DELETE /api/units/:id/unassign-vehicle - Unassign vehicle from unit
router.delete("/:id/unassign-vehicle", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    const result = await unassignVehicleFromUnit(
      unitId,
      userId
    );

    res.json(result);
  } catch (error: any) {
    console.error("Unassign vehicle error:", error);
    res.status(500).json({ error: error.message || "Failed to unassign vehicle" });
  }
});

// DELETE /api/units/:id - Delete a unit (soft delete by setting status to inactive)
router.delete("/:id", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;
    const unitId = parseInt(req.params.id);

    if (isNaN(unitId)) {
      return res.status(400).json({ error: "Invalid unit ID" });
    }

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Verify unit belongs to organization
    const [unit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.id, unitId), eq(units.organizationId, organizationId)))
      .limit(1);

    if (!unit) {
      return res.status(404).json({ error: "Unit not found" });
    }

    // Soft delete by setting status to 'inactive'
    await updateUnitStatus({
      unitId,
      status: "inactive",
      userId,
    });

    res.json({ success: true, message: "Unit deactivated successfully" });
  } catch (error: any) {
    console.error("Delete unit error:", error);
    res.status(500).json({ error: error.message || "Failed to delete unit" });
  }
});

export default router;
