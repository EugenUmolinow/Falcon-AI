import { db } from '../server/db';
import { vehicles } from '../shared/schema';
import { eq } from 'drizzle-orm';

interface BrokerageVehicle {
  id: number;
  vin: string;
  locationGeo: [number, number]; // [lat, lng]
  type: string;
  make: string;
  model: string;
}

interface BrokerageAPIResponse {
  jsonrpc: string;
  result: BrokerageVehicle[];
  id: number;
}

/**
 * Test script to fetch GPS positions from brokerage API
 * and update them in the database
 */
async function testBrokerageGPSAPI() {
  console.log('🧪 Testing Brokerage API GPS Integration');
  console.log('='.repeat(60));

  try {
    // Step 1: Call brokerage API
    console.log('\n📡 Step 1: Calling /jsonrpc/brokerage API...');
    
    const response = await fetch('http://localhost:5000/jsonrpc/brokerage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'getVehicles',
        id: 1,
      }),
    });

    if (!response.ok) {
      throw new Error(`API responded with status ${response.status}`);
    }

    const data: BrokerageAPIResponse = await response.json();
    
    console.log(`✅ API Response received: ${data.result.length} vehicles`);
    console.log('\n📊 Sample vehicle data:');
    if (data.result.length > 0) {
      const sample = data.result[0];
      console.log(JSON.stringify(sample, null, 2));
    }

    // Step 2: Process GPS positions
    console.log('\n📍 Step 2: Processing GPS positions...');
    console.log('-'.repeat(60));
    
    let updatedCount = 0;
    let skippedCount = 0;

    for (const vehicle of data.result) {
      const [lat, lng] = vehicle.locationGeo;

      // Validate GPS coordinates
      if (!lat || !lng || lat === 0 || lng === 0) {
        console.log(`⚠️  Vehicle #${vehicle.id} (VIN: ${vehicle.vin}): Invalid GPS [${lat}, ${lng}] - SKIPPED`);
        skippedCount++;
        continue;
      }

      // Update database
      try {
        await db
          .update(vehicles)
          .set({
            lat,
            lng,
            lastUpdate: new Date(),
          })
          .where(eq(vehicles.id, vehicle.id));

        console.log(
          `✅ Vehicle #${vehicle.id} (VIN: ${vehicle.vin}): ` +
          `Updated to [${lat.toFixed(4)}, ${lng.toFixed(4)}] - ${vehicle.make} ${vehicle.model}`
        );
        updatedCount++;
      } catch (error) {
        console.error(`❌ Failed to update vehicle #${vehicle.id}:`, error);
        skippedCount++;
      }
    }

    // Step 3: Summary
    console.log('\n' + '='.repeat(60));
    console.log('📈 SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total vehicles from API: ${data.result.length}`);
    console.log(`✅ Successfully updated: ${updatedCount}`);
    console.log(`⚠️  Skipped: ${skippedCount}`);

    // Step 4: Verify updates
    console.log('\n🔍 Step 3: Verifying database updates...');
    const updatedVehicles = await db
      .select({
        id: vehicles.id,
        vin: vehicles.vin,
        makeModel: vehicles.makeModel,
        lat: vehicles.lat,
        lng: vehicles.lng,
        lastUpdate: vehicles.lastUpdate,
      })
      .from(vehicles)
      .where(eq(vehicles.status, 'in_service'))
      .limit(5);

    console.log('\n✅ Sample updated vehicles from database:');
    updatedVehicles.forEach((v, idx) => {
      console.log(
        `${idx + 1}. Vehicle #${v.id} (VIN: ${v.vin}): ` +
        `[${v.lat?.toFixed(4)}, ${v.lng?.toFixed(4)}] - ${v.makeModel}`
      );
    });

    console.log('\n✅ Test completed successfully!');
    console.log('\n💡 Next step: Open FleetMap page to see vehicles on the map');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    throw error;
  }
}

// Run the test
testBrokerageGPSAPI()
  .then(() => {
    console.log('\n✅ Script finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
