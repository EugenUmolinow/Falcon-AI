/**
 * Data Migration Script: Create Units from Existing Drivers
 * 
 * This script creates a Unit for each existing driver in the system.
 * Each driver will be assigned to their own Unit with an auto-generated Unit#.
 * 
 * Run with: npx tsx scripts/migrate-drivers-to-units.ts
 */

import { db } from "../server/db";
import { drivers, organizations } from "@shared/schema";
import { eq } from "drizzle-orm";
import {
  createUnitWithAutoNumber,
  assignDriverToUnit,
} from "../server/services/unit-service";

async function migrateDriversToUnits() {
  console.log("🚀 Starting Drivers → Units data migration...\n");

  try {
    // Get all organizations
    console.log("1. Fetching organizations...");
    const allOrgs = await db.select().from(organizations);
    console.log(`   ✓ Found ${allOrgs.length} organization(s)\n`);

    let totalDrivers = 0;
    let totalUnitsCreated = 0;
    let totalAssignments = 0;
    let totalErrors = 0;

    // Process each organization
    for (const org of allOrgs) {
      console.log(`📦 Processing Organization: ${org.name} (ID: ${org.id})`);
      console.log("─".repeat(60));

      // Get all drivers for this organization that don't have a unit yet
      const orgDrivers = await db
        .select()
        .from(drivers)
        .where(eq(drivers.organizationId, org.id));

      const driversWithoutUnit = orgDrivers.filter(d => !d.currentUnitId);

      console.log(`   Drivers total: ${orgDrivers.length}`);
      console.log(`   Drivers without unit: ${driversWithoutUnit.length}`);
      console.log(`   Drivers already assigned: ${orgDrivers.length - driversWithoutUnit.length}`);

      if (driversWithoutUnit.length === 0) {
        console.log(`   ✓ All drivers already have units assigned\n`);
        continue;
      }

      totalDrivers += driversWithoutUnit.length;

      // Create a Unit for each driver
      for (let i = 0; i < driversWithoutUnit.length; i++) {
        const driver = driversWithoutUnit[i];
        const progress = `[${i + 1}/${driversWithoutUnit.length}]`;

        try {
          console.log(`   ${progress} Creating unit for driver: ${driver.firstName} ${driver.lastName}`);

          // Create Unit with auto-generated number
          const unit = await createUnitWithAutoNumber({
            organizationId: org.id,
            status: "available",
            notes: `Auto-migrated from driver: ${driver.firstName} ${driver.lastName}`,
            userId: 1, // System user for migration audit
          });

          totalUnitsCreated++;
          console.log(`   ${progress}    ✓ Unit created: #${unit.unitNumber} (ID: ${unit.id})`);

          // Assign driver to the created unit
          await assignDriverToUnit({
            unitId: unit.id,
            driverId: driver.id,
            userId: 1, // System user for migration audit
          });

          totalAssignments++;
          console.log(`   ${progress}    ✓ Driver assigned to unit\n`);

        } catch (error) {
          totalErrors++;
          console.error(`   ${progress}    ✗ Error processing driver ${driver.id}:`, error);
          console.log(); // Empty line for readability
        }
      }

      console.log(); // Empty line between organizations
    }

    // Summary
    console.log("=" .repeat(60));
    console.log("✅ Migration completed!");
    console.log("=" .repeat(60));
    console.log(`Organizations processed:  ${allOrgs.length}`);
    console.log(`Drivers migrated:         ${totalDrivers}`);
    console.log(`Units created:            ${totalUnitsCreated}`);
    console.log(`Assignments completed:    ${totalAssignments}`);
    console.log(`Errors encountered:       ${totalErrors}`);
    console.log();

    if (totalErrors === 0) {
      console.log("🎉 All drivers successfully migrated to Units!");
    } else {
      console.log("⚠️  Some errors occurred during migration. Please review the logs above.");
    }

  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

migrateDriversToUnits();
