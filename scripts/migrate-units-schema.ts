/**
 * Migration Script: Add Units System Tables
 * 
 * This script creates the units and unit_history tables and adds currentUnitId fields
 * to drivers and vehicles tables.
 * 
 * Run with: npx tsx scripts/migrate-units-schema.ts
 */

import { db } from "../server/db";
import { sql } from "drizzle-orm";

async function migrateUnitsSchema() {
  console.log("🚀 Starting Units System migration...\n");

  try {
    // 1. Create units table
    console.log("1. Creating units table...");
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS units (
        id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
        organization_id INTEGER NOT NULL REFERENCES organizations(id),
        unit_number VARCHAR(20) NOT NULL,
        current_driver_id INTEGER REFERENCES drivers(id),
        current_vehicle_id INTEGER REFERENCES vehicles(id),
        status VARCHAR(20) NOT NULL DEFAULT 'available',
        last_bid_at TIMESTAMP,
        notes VARCHAR(120),
        notes_updated_at TIMESTAMP,
        responsible_dispatcher_id INTEGER REFERENCES users(id),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        CONSTRAINT units_unique_unit_number UNIQUE (organization_id, unit_number)
      )
    `);
    console.log("   ✓ units table created\n");

    // 2. Create unit_history table
    console.log("2. Creating unit_history table...");
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS unit_history (
        id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
        unit_id INTEGER NOT NULL REFERENCES units(id),
        user_id INTEGER REFERENCES users(id),
        action VARCHAR(50) NOT NULL,
        field_name VARCHAR(50),
        old_value TEXT,
        new_value TEXT,
        description TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    console.log("   ✓ unit_history table created\n");

    // 3. Add currentUnitId to drivers table
    console.log("3. Adding current_unit_id to drivers table...");
    await db.execute(sql`
      ALTER TABLE drivers 
      ADD COLUMN IF NOT EXISTS current_unit_id INTEGER REFERENCES units(id)
    `);
    console.log("   ✓ current_unit_id added to drivers\n");

    // 4. Add currentUnitId to vehicles table
    console.log("4. Adding current_unit_id to vehicles table...");
    await db.execute(sql`
      ALTER TABLE vehicles 
      ADD COLUMN IF NOT EXISTS current_unit_id INTEGER REFERENCES units(id)
    `);
    console.log("   ✓ current_unit_id added to vehicles\n");

    // 5. Create indexes for performance
    console.log("5. Creating indexes...");
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_units_organization_id 
      ON units(organization_id)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_units_current_driver_id 
      ON units(current_driver_id)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_units_current_vehicle_id 
      ON units(current_vehicle_id)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_unit_history_unit_id 
      ON unit_history(unit_id)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_drivers_current_unit_id 
      ON drivers(current_unit_id)
    `);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_vehicles_current_unit_id 
      ON vehicles(current_unit_id)
    `);
    console.log("   ✓ All indexes created\n");

    console.log("✅ Migration completed successfully!");
    console.log("\nNext steps:");
    console.log("- Restart the application to clear cache");
    console.log("- Verify units system is working");
    console.log("- Run data migration to create units for existing drivers");

  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

migrateUnitsSchema();
