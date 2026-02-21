/**
 * Test GPS Sync Service
 * 
 * This script tests the GPS sync functionality by:
 * 1. Fetching GPS positions from external brokerage API
 * 2. Updating vehicle positions in the database
 * 3. Verifying the updates
 */

import { GPSSyncService } from '../server/services/gps-sync';
import { db } from '../server/db';
import { vehicles } from '../shared/schema';
import { eq } from 'drizzle-orm';

async function testGPSSync() {
  console.log('='.repeat(60));
  console.log('GPS SYNC SERVICE TEST');
  console.log('='.repeat(60));

  // Create GPS sync service instance
  const gpsSync = new GPSSyncService({
    organizationId: 2, // RedMax
    updateIntervalMinutes: 5,
  });

  try {
    // Step 1: Fetch GPS positions from API
    console.log('\n[Step 1] Fetching GPS positions from brokerage API...');
    const apiVehicles = await gpsSync.fetchGPSPositions();
    console.log(`\nReceived ${apiVehicles.length} vehicles from API:`);
    apiVehicles.forEach(v => {
      console.log(`  - VIN: ${v.vin}, GPS: [${v.locationGeo[0]}, ${v.locationGeo[1]}]`);
    });

    // Step 2: Check current database state (before update)
    console.log('\n[Step 2] Checking database state BEFORE update...');
    const testVINs = [
      'TEST123456789',
      '1TEST2VA3DIM45678',
      '3C6URVJG1LE103804',
      '1FTYR3XV2HKB38621',
      '1FTBR1C87PKC04203',
    ];
    
    console.log('\nCurrent GPS positions in database:');
    for (const vin of testVINs) {
      const vehicle = await db.query.vehicles.findFirst({
        where: eq(vehicles.vin, vin),
        columns: {
          id: true,
          vin: true,
          lat: true,
          lng: true,
          lastUpdate: true,
        },
      });

      if (vehicle) {
        console.log(
          `  VIN: ${vehicle.vin} -> ` +
          `[${vehicle.lat?.toFixed(4) || 'null'}, ${vehicle.lng?.toFixed(4) || 'null'}] ` +
          `(updated: ${vehicle.lastUpdate?.toISOString() || 'never'})`
        );
      }
    }

    // Step 3: Update GPS positions
    console.log('\n[Step 3] Updating GPS positions in database...');
    await gpsSync.updateGPSPositions(apiVehicles);

    // Step 4: Verify updates
    console.log('\n[Step 4] Verifying updates...');
    console.log('\nGPS positions AFTER update:');
    for (const vin of testVINs) {
      const vehicle = await db.query.vehicles.findFirst({
        where: eq(vehicles.vin, vin),
        columns: {
          id: true,
          vin: true,
          lat: true,
          lng: true,
          lastUpdate: true,
        },
      });

      if (vehicle) {
        const wasUpdated = vehicle.lastUpdate && 
          new Date().getTime() - new Date(vehicle.lastUpdate).getTime() < 10000;
        
        console.log(
          `  VIN: ${vehicle.vin} -> ` +
          `[${vehicle.lat?.toFixed(4) || 'null'}, ${vehicle.lng?.toFixed(4) || 'null'}] ` +
          `(updated: ${vehicle.lastUpdate?.toISOString() || 'never'}) ` +
          `${wasUpdated ? '✓ UPDATED' : ''}`
        );
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('✓ GPS SYNC TEST COMPLETED SUCCESSFULLY');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ GPS SYNC TEST FAILED:', error);
    throw error;
  }
}

// Run test
testGPSSync()
  .then(() => {
    console.log('\nTest completed. Exiting...');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Test failed:', error);
    process.exit(1);
  });
