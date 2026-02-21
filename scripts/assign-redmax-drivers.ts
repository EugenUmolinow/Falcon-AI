import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { db } from '../server/db';
import { vehicles, drivers } from '../shared/schema';
import { eq, and } from 'drizzle-orm';

interface CSVRow {
  'v.vin': string;
  'd.email': string;
}

const ORGANIZATION_ID = 2; // RedMax

async function assignDriversToVehicles() {
  console.log('🔗 Assigning RedMax drivers to vehicles...');
  
  // Read and parse CSV
  const csvContent = readFileSync('attached_assets/redmax_vehicles_1764077568962.csv', 'utf-8');
  const records: CSVRow[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`📋 Found ${records.length} records in CSV`);

  let assignmentCount = 0;
  let skipCount = 0;

  // Process each row
  for (const row of records) {
    try {
      const vin = row['v.vin']?.trim();
      const email = row['d.email']?.trim();

      // Skip if missing data
      if (!vin || !email) {
        skipCount++;
        continue;
      }

      // Find vehicle by VIN
      const [vehicle] = await db.select()
        .from(vehicles)
        .where(and(
          eq(vehicles.vin, vin),
          eq(vehicles.organizationId, ORGANIZATION_ID)
        ))
        .limit(1);

      if (!vehicle) {
        console.log(`⚠️  Vehicle not found: ${vin}`);
        skipCount++;
        continue;
      }

      // Find driver by email
      const [driver] = await db.select()
        .from(drivers)
        .where(and(
          eq(drivers.email, email),
          eq(drivers.organizationId, ORGANIZATION_ID)
        ))
        .limit(1);

      if (!driver) {
        console.log(`⚠️  Driver not found: ${email}`);
        skipCount++;
        continue;
      }

      // Assign driver to vehicle
      await db.update(drivers)
        .set({ currentVehicleId: vehicle.id })
        .where(eq(drivers.id, driver.id));

      assignmentCount++;
      
      if (assignmentCount % 50 === 0) {
        console.log(`✅ Assigned ${assignmentCount} drivers...`);
      }
    } catch (error) {
      console.error(`❌ Error processing assignment:`, error);
      skipCount++;
    }
  }

  console.log('\n✨ Assignment completed!');
  console.log(`📊 Summary:`);
  console.log(`   - Drivers assigned: ${assignmentCount}`);
  console.log(`   - Rows skipped: ${skipCount}`);

  process.exit(0);
}

assignDriversToVehicles().catch((error) => {
  console.error('💥 Fatal error:', error);
  process.exit(1);
});
