import { db } from "../db";
import { units, unitHistory, drivers, vehicles } from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

/**
 * Unit Service - Transaction-wrapped functions to prevent foreign key desynchronization
 * 
 * CRITICAL: All unit assignment operations MUST use these functions to ensure
 * bidirectional foreign keys (unit.currentDriverId ↔ driver.currentUnitId) stay in sync
 */

/**
 * Generates the next available Unit# for an organization with race condition protection
 * 
 * Algorithm:
 * 1. Find the highest numeric Unit# for the organization
 * 2. Increment by 1
 * 3. Handle conflicts by retrying with higher number
 * 
 * @param organizationId - Organization ID
 * @param maxRetries - Maximum retry attempts (default: 5)
 * @returns Next available unit number as string
 */
export async function generateNextUnitNumber(
  organizationId: number,
  maxRetries: number = 5
): Promise<string> {
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      // Get all existing unit numbers for this organization
      const existingUnits = await db
        .select({ unitNumber: units.unitNumber })
        .from(units)
        .where(eq(units.organizationId, organizationId))
        .orderBy(desc(units.unitNumber));

      // Extract numeric values from unit numbers
      const numericUnits = existingUnits
        .map(u => parseInt(u.unitNumber, 10))
        .filter(n => !isNaN(n))
        .sort((a, b) => b - a); // Sort descending

      // Find next number (highest + 1, or start at 1)
      const nextNumber = numericUnits.length > 0 ? numericUnits[0] + 1 : 1;

      return nextNumber.toString();
    } catch (error) {
      attempt++;
      
      if (attempt >= maxRetries) {
        console.error(`[Unit#] Failed to generate unit number after ${maxRetries} attempts:`, error);
        throw new Error("Failed to generate unique unit number");
      }

      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, 100 * Math.pow(2, attempt)));
    }
  }

  throw new Error("Failed to generate unique unit number");
}

/**
 * Validates unit number format
 * Rules: 1-20 characters, any symbols allowed
 */
export function validateUnitNumber(unitNumber: string): boolean {
  return unitNumber.length > 0 && unitNumber.length <= 20;
}

interface AssignDriverToUnitOptions {
  unitId: number;
  driverId: number;
  userId?: number; // For audit logging
  description?: string;
}

interface AssignVehicleToUnitOptions {
  unitId: number;
  vehicleId: number;
  userId?: number;
  description?: string;
}

interface UpdateUnitStatusOptions {
  unitId: number;
  status: string;
  userId?: number;
  description?: string;
}

/**
 * Atomically assigns a driver to a unit
 * Updates both unit.currentDriverId and driver.currentUnitId in a single transaction
 */
export async function assignDriverToUnit({
  unitId,
  driverId,
  userId,
  description = "Driver assigned to unit",
}: AssignDriverToUnitOptions) {
  return await db.transaction(async (tx) => {
    // 1. Get current unit state
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldDriverId = unit.currentDriverId;

    // 2. If there was a previous driver, clear their currentUnitId
    if (oldDriverId) {
      await tx
        .update(drivers)
        .set({ 
          currentUnitId: null,
          updatedAt: new Date(),
        })
        .where(eq(drivers.id, oldDriverId));
    }

    // 3. Update the unit to point to new driver
    await tx
      .update(units)
      .set({ 
        currentDriverId: driverId,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    // 4. Update the driver to point back to unit (bidirectional)
    await tx
      .update(drivers)
      .set({ 
        currentUnitId: unitId,
        updatedAt: new Date(),
      })
      .where(eq(drivers.id, driverId));

    // 5. Log the change in unit_history
    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "driver_assigned",
      fieldName: "currentDriverId",
      oldValue: oldDriverId?.toString() || null,
      newValue: driverId.toString(),
      description,
    });

    return { success: true, oldDriverId };
  });
}

/**
 * Atomically assigns a vehicle to a unit
 * Updates both unit.currentVehicleId and vehicle.currentUnitId in a single transaction
 */
export async function assignVehicleToUnit({
  unitId,
  vehicleId,
  userId,
  description = "Vehicle assigned to unit",
}: AssignVehicleToUnitOptions) {
  return await db.transaction(async (tx) => {
    // 1. Get current unit state
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldVehicleId = unit.currentVehicleId;

    // 2. If there was a previous vehicle, clear its currentUnitId
    if (oldVehicleId) {
      await tx
        .update(vehicles)
        .set({ 
          currentUnitId: null,
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, oldVehicleId));
    }

    // 3. Update the unit to point to new vehicle
    await tx
      .update(units)
      .set({ 
        currentVehicleId: vehicleId,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    // 4. Update the vehicle to point back to unit (bidirectional)
    await tx
      .update(vehicles)
      .set({ 
        currentUnitId: unitId,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicleId));

    // 5. Log the change in unit_history
    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "vehicle_assigned",
      fieldName: "currentVehicleId",
      oldValue: oldVehicleId?.toString() || null,
      newValue: vehicleId.toString(),
      description,
    });

    return { success: true, oldVehicleId };
  });
}

/**
 * Atomically removes driver assignment from a unit
 */
export async function unassignDriverFromUnit(
  unitId: number,
  userId?: number,
  description = "Driver unassigned from unit"
) {
  return await db.transaction(async (tx) => {
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldDriverId = unit.currentDriverId;

    if (!oldDriverId) {
      return { success: true, message: "No driver was assigned" };
    }

    // Clear driver's currentUnitId
    await tx
      .update(drivers)
      .set({ 
        currentUnitId: null,
        updatedAt: new Date(),
      })
      .where(eq(drivers.id, oldDriverId));

    // Clear unit's currentDriverId
    await tx
      .update(units)
      .set({ 
        currentDriverId: null,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    // Log the change
    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "driver_unassigned",
      fieldName: "currentDriverId",
      oldValue: oldDriverId.toString(),
      newValue: null,
      description,
    });

    return { success: true, oldDriverId };
  });
}

/**
 * Atomically removes vehicle assignment from a unit
 */
export async function unassignVehicleFromUnit(
  unitId: number,
  userId?: number,
  description = "Vehicle unassigned from unit"
) {
  return await db.transaction(async (tx) => {
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldVehicleId = unit.currentVehicleId;

    if (!oldVehicleId) {
      return { success: true, message: "No vehicle was assigned" };
    }

    // Clear vehicle's currentUnitId
    await tx
      .update(vehicles)
      .set({ 
        currentUnitId: null,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, oldVehicleId));

    // Clear unit's currentVehicleId
    await tx
      .update(units)
      .set({ 
        currentVehicleId: null,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    // Log the change
    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "vehicle_unassigned",
      fieldName: "currentVehicleId",
      oldValue: oldVehicleId.toString(),
      newValue: null,
      description,
    });

    return { success: true, oldVehicleId };
  });
}

/**
 * Updates unit status with audit logging
 */
export async function updateUnitStatus({
  unitId,
  status,
  userId,
  description,
}: UpdateUnitStatusOptions) {
  return await db.transaction(async (tx) => {
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldStatus = unit.status;

    // Update status
    await tx
      .update(units)
      .set({ 
        status,
        // If status is "in_bid", record when it happened
        lastBidAt: status === "in_bid" ? new Date() : unit.lastBidAt,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    // Log the change
    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "status_changed",
      fieldName: "status",
      oldValue: oldStatus,
      newValue: status,
      description: description || `Status changed from ${oldStatus} to ${status}`,
    });

    return { success: true, oldStatus, newStatus: status };
  });
}

/**
 * Creates a new unit with AUTO-GENERATED unit number
 * Handles race conditions by retrying with new number on conflicts
 * 
 * @param data - Unit creation data (unitNumber will be auto-generated)
 * @param maxRetries - Maximum retry attempts (default: 3)
 * @returns Created unit
 */
export async function createUnitWithAutoNumber(data: {
  organizationId: number;
  currentDriverId?: number;
  currentVehicleId?: number;
  status?: string;
  notes?: string;
  responsibleDispatcherId?: number;
  userId?: number;
}, maxRetries: number = 3) {
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      // Generate next unit number
      const unitNumber = await generateNextUnitNumber(data.organizationId);
      
      console.log(`[Unit#] Attempting to create unit #${unitNumber} for org ${data.organizationId} (attempt ${attempt + 1}/${maxRetries})`);

      // Try to create unit with generated number
      const unit = await createUnit({
        ...data,
        unitNumber,
      });

      console.log(`[Unit#] ✓ Successfully created unit #${unitNumber} (ID: ${unit.id})`);
      return unit;

    } catch (error: any) {
      attempt++;

      // Check if error is UNIQUE constraint violation (PostgreSQL error code 23505)
      if (error?.code === '23505' && error?.constraint?.includes('units_unique_unit_number')) {
        console.log(`[Unit#] ⚠️  Conflict detected for org ${data.organizationId}, retrying... (${attempt}/${maxRetries})`);
        
        if (attempt >= maxRetries) {
          console.error(`[Unit#] ❌ Failed to create unit after ${maxRetries} attempts due to conflicts`);
          throw new Error("Failed to create unit: too many conflicts. Please try again.");
        }

        // Wait before retry (exponential backoff: 50ms, 100ms, 200ms)
        await new Promise(resolve => setTimeout(resolve, 50 * Math.pow(2, attempt)));
        continue;
      }

      // If it's not a conflict error, throw immediately
      console.error(`[Unit#] ❌ Failed to create unit:`, error);
      throw error;
    }
  }

  throw new Error("Failed to create unit after maximum retries");
}

/**
 * Creates a new unit with MANUAL unit number
 * Ensures all foreign keys are set correctly from the start
 * 
 * @throws Error if unit number already exists for organization
 */
export async function createUnit(data: {
  organizationId: number;
  unitNumber: string;
  currentDriverId?: number;
  currentVehicleId?: number;
  status?: string;
  notes?: string;
  responsibleDispatcherId?: number;
  userId?: number; // For audit logging
}) {
  return await db.transaction(async (tx) => {
    // 1. Create the unit
    const result = await tx
      .insert(units)
      .values({
        organizationId: data.organizationId,
        unitNumber: data.unitNumber,
        currentDriverId: data.currentDriverId || null,
        currentVehicleId: data.currentVehicleId || null,
        status: data.status || "available",
        notes: data.notes || null,
        notesUpdatedAt: data.notes ? new Date() : null,
        responsibleDispatcherId: data.responsibleDispatcherId || null,
      })
      .returning();
    
    const unit = result[0];

    // 2. If driver was assigned, update driver.currentUnitId
    if (data.currentDriverId) {
      await tx
        .update(drivers)
        .set({ 
          currentUnitId: unit.id,
          updatedAt: new Date(),
        })
        .where(eq(drivers.id, data.currentDriverId));

      // Log driver assignment
      await tx.insert(unitHistory).values({
        unitId: unit.id,
        userId: data.userId || null,
        action: "driver_assigned",
        fieldName: "currentDriverId",
        oldValue: null,
        newValue: data.currentDriverId.toString(),
        description: "Driver assigned during unit creation",
      });
    }

    // 3. If vehicle was assigned, update vehicle.currentUnitId
    if (data.currentVehicleId) {
      await tx
        .update(vehicles)
        .set({ 
          currentUnitId: unit.id,
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, data.currentVehicleId));

      // Log vehicle assignment
      await tx.insert(unitHistory).values({
        unitId: unit.id,
        userId: data.userId || null,
        action: "vehicle_assigned",
        fieldName: "currentVehicleId",
        oldValue: null,
        newValue: data.currentVehicleId.toString(),
        description: "Vehicle assigned during unit creation",
      });
    }

    // Log unit creation
    await tx.insert(unitHistory).values({
      unitId: unit.id,
      userId: data.userId || null,
      action: "unit_created",
      fieldName: null,
      oldValue: null,
      newValue: null,
      description: `Unit ${data.unitNumber} created`,
    });

    return unit;
  });
}

/**
 * Updates unit notes with audit logging
 */
export async function updateUnitNotes(
  unitId: number,
  notes: string | null,
  userId?: number
) {
  return await db.transaction(async (tx) => {
    const unit = await tx.query.units.findFirst({
      where: eq(units.id, unitId),
    });

    if (!unit) {
      throw new Error(`Unit ${unitId} not found`);
    }

    const oldNotes = unit.notes;

    await tx
      .update(units)
      .set({ 
        notes,
        notesUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(units.id, unitId));

    await tx.insert(unitHistory).values({
      unitId,
      userId: userId || null,
      action: "notes_updated",
      fieldName: "notes",
      oldValue: oldNotes,
      newValue: notes,
      description: "Dispatcher notes updated",
    });

    return { success: true, oldNotes, newNotes: notes };
  });
}
