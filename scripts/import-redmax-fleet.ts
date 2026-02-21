import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { db } from '../server/db';
import { vehicles, drivers, carriers } from '../shared/schema';
import { eq, and } from 'drizzle-orm';

interface CSVRow {
  'v.id': string;
  'v.type': string;
  'v.size': string;
  'v.door': string;
  'v.equipment': string;
  'v.dock': string;
  'v.payload': string;
  'v.vin': string;
  'v.make': string;
  'v.model': string;
  'v.year': string;
  'v.license_plate': string;
  'v.license_state': string;
  'v.license_expiry_date': string;
  'v.insurance_expires': string;
  'd.name': string;
  'd.address': string;
  'd.city': string;
  'd.state': string;
  'd.zip': string;
  'd.email': string;
  'd.phone1': string;
  'd.phone2': string;
  'd.emergency_contact_name': string;
  'd.birth_date': string;
  'd.hired_at': string;
  'd.licence_expires': string;
  'o.name': string;
  'o.company_name': string;
  'o.address': string;
  'o.city': string;
  'o.state': string;
  'o.zip': string;
  'o.email': string;
  'o.phone1': string;
  'o.phone2': string;
  'o.taxpayer_id': string;
}

const ORGANIZATION_ID = 2; // RedMax

async function importRedMaxFleet() {
  console.log('🚀 Starting RedMax fleet import...');
  
  // Read and parse CSV
  const csvContent = readFileSync('attached_assets/redmax_vehicles_1764077568962.csv', 'utf-8');
  const records: CSVRow[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`📋 Found ${records.length} records in CSV`);

  // Get RedMax admin user (max@redmaxllc.com, user ID 14)
  const REDMAX_USER_ID = 14;

  // Get or create carrier for RedMax
  let [carrier] = await db.select()
    .from(carriers)
    .where(and(
      eq(carriers.organizationId, ORGANIZATION_ID),
      eq(carriers.companyName, 'RedMax LLC')
    ))
    .limit(1);

  if (!carrier) {
    [carrier] = await db.insert(carriers).values({
      organizationId: ORGANIZATION_ID,
      userId: REDMAX_USER_ID,
      companyName: 'RedMax LLC',
      email: 'tracking@redmaxllc.com',
      phone: '+12678053891',
    }).returning();
    console.log(`✅ Created carrier: RedMax LLC (ID: ${carrier.id})`);
  } else {
    console.log(`✅ Using existing carrier: RedMax LLC (ID: ${carrier.id})`);
  }

  // Track imported vehicles and drivers
  const importedVehicles = new Map<string, number>(); // VIN -> vehicle ID
  const importedDrivers = new Map<string, number>(); // email -> driver ID
  const vehicleDriverAssignments: Array<{ vehicleId: number; driverEmail: string }> = [];

  let vehicleCount = 0;
  let driverCount = 0;
  let skippedCount = 0;

  for (const row of records) {
    try {
      // Skip invalid rows
      if (!row['v.vin'] || !row['d.name']) {
        skippedCount++;
        continue;
      }

      // Parse vehicle type
      let vehicleType = 'cargo_van';
      const typeUpper = row['v.type']?.toUpperCase() || '';
      if (typeUpper.includes('LARGE STRAIGHT')) {
        vehicleType = 'large_straight';
      } else if (typeUpper.includes('SMALL STRAIGHT')) {
        vehicleType = 'small_straight';
      } else if (typeUpper.includes('CARGO VAN')) {
        vehicleType = 'cargo_van';
      }

      // Parse payload
      const payload = parseInt(row['v.payload']) || 3500;

      // Parse year
      const year = parseInt(row['v.year']) || new Date().getFullYear();

      // Create or get vehicle
      const vin = row['v.vin'].trim();
      let vehicleId = importedVehicles.get(vin);

      if (!vehicleId) {
        // Check if vehicle already exists
        const existingVehicle = await db.select()
          .from(vehicles)
          .where(eq(vehicles.vin, vin))
          .limit(1);

        if (existingVehicle.length > 0) {
          vehicleId = existingVehicle[0].id;
          console.log(`⚠️  Vehicle already exists: ${vin}`);
        } else {
          // Create new vehicle with default coordinates (will be updated by VCB.us API)
          const [newVehicle] = await db.insert(vehicles).values({
            organizationId: ORGANIZATION_ID,
            carrierId: carrier.id,
            vin: vin,
            company: row['o.company_name'] || 'RedMax LLC',
            lat: 39.8283, // Default: USA center
            lng: -98.5795,
            location: 'United States',
            status: 'available',
            vehicleType: vehicleType,
            payloadLbs: payload,
            makeModel: `${row['v.make']} ${row['v.model']}`.trim(),
            year: year,
          }).returning();

          vehicleId = newVehicle.id;
          importedVehicles.set(vin, vehicleId);
          vehicleCount++;
          console.log(`✅ Created vehicle: ${newVehicle.makeModel} (${vin})`);
        }
      }

      // Parse driver name
      const fullName = row['d.name'].trim();
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'Driver';

      // Parse driver email
      const email = row['d.email']?.trim() || '';
      const phone = row['d.phone1']?.trim() || '';

      // Create or get driver
      let driverId = importedDrivers.get(email);

      if (!driverId && email) {
        // Check if driver already exists
        const existingDriver = await db.select()
          .from(drivers)
          .where(and(
            eq(drivers.email, email),
            eq(drivers.organizationId, ORGANIZATION_ID)
          ))
          .limit(1);

        if (existingDriver.length > 0) {
          driverId = existingDriver[0].id;
          console.log(`⚠️  Driver already exists: ${email}`);
        } else {
          // Parse dates
          const birthDate = row['d.birth_date'] ? new Date(row['d.birth_date']) : null;
          const licenseExpiry = row['d.licence_expires'] ? new Date(row['d.licence_expires']) : null;

          // Create new driver
          const [newDriver] = await db.insert(drivers).values({
            organizationId: ORGANIZATION_ID,
            carrierId: carrier.id,
            firstName: firstName,
            lastName: lastName,
            email: email || null,
            phone: phone || null,
            status: 'active',
            dateOfBirth: birthDate,
            address: row['d.address'] || null,
            city: row['d.city'] || null,
            state: row['d.state'] || null,
            zipCode: row['d.zip'] || null,
            licenseExpiry: licenseExpiry,
            licenseState: row['v.license_state'] || row['d.state'] || null,
          }).returning();

          driverId = newDriver.id;
          importedDrivers.set(email, driverId);
          driverCount++;
          console.log(`✅ Created driver: ${fullName} (${email})`);
        }

        // Track assignment
        if (vehicleId && email) {
          vehicleDriverAssignments.push({ vehicleId, driverEmail: email });
        }
      }
    } catch (error) {
      console.error(`❌ Error processing row:`, error);
      skippedCount++;
    }
  }

  // Assign drivers to vehicles
  console.log('\n🔗 Assigning drivers to vehicles...');
  let assignmentCount = 0;

  for (const assignment of vehicleDriverAssignments) {
    const driverId = importedDrivers.get(assignment.driverEmail);
    if (driverId) {
      await db.update(drivers)
        .set({ currentVehicleId: assignment.vehicleId })
        .where(eq(drivers.id, driverId));
      assignmentCount++;
    }
  }

  console.log('\n✨ Import completed!');
  console.log(`📊 Summary:`);
  console.log(`   - Vehicles imported: ${vehicleCount}`);
  console.log(`   - Drivers imported: ${driverCount}`);
  console.log(`   - Assignments made: ${assignmentCount}`);
  console.log(`   - Rows skipped: ${skippedCount}`);

  process.exit(0);
}

importRedMaxFleet().catch((error) => {
  console.error('💥 Fatal error:', error);
  process.exit(1);
});
