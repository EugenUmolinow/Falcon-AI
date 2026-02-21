import { db } from '../db';
import { sql } from 'drizzle-orm';

/**
 * GPS Sync Service - Integration with CargoETL Brokerage API
 * 
 * Fetches real-time GPS positions from external brokerage API
 * and updates vehicle locations in the database.
 * 
 * Supports both demo and production API endpoints via configuration.
 */

interface BrokerageVehicle {
  id: number;
  vin: string;
  locationGeo: [number, number]; // [lat, lng]
  type: string;
  make: string;
  model: string;
  statusName: string;
}

interface BrokerageAPIResponse {
  jsonrpc: string;
  result: BrokerageVehicle[];
  id: number;
}

export class GPSSyncService {
  private apiUrl: string;
  private organizationId: number;
  private updateInterval: number; // milliseconds
  private intervalId: NodeJS.Timeout | null = null;

  constructor(config: {
    apiUrl?: string;
    organizationId?: number;
    updateIntervalMinutes?: number;
  } = {}) {
    // Configuration with defaults
    this.apiUrl = config.apiUrl || process.env.BROKERAGE_API_URL || 'https://demo.cargoetl.com/jsonrpc/brokerage';
    this.organizationId = config.organizationId || 2; // RedMax by default
    this.updateInterval = (config.updateIntervalMinutes || 5) * 60 * 1000; // Default: 5 minutes
  }

  /**
   * Fetch GPS positions from external brokerage API
   */
  async fetchGPSPositions(): Promise<BrokerageVehicle[]> {
    try {
      console.log(`[GPS Sync] Fetching GPS positions from: ${this.apiUrl}`);

      const response = await fetch(this.apiUrl, {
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
        throw new Error(`Brokerage API responded with status ${response.status}`);
      }

      const data: BrokerageAPIResponse = await response.json();
      
      console.log(`[GPS Sync] ✓ Received ${data.result.length} vehicles from API`);
      
      return data.result;
    } catch (error) {
      console.error('[GPS Sync] Error fetching GPS positions:', error);
      throw error;
    }
  }

  /**
   * Map demo VIN to RedMax VIN (for testing with demo API)
   * In production, this mapping won't be needed - VINs will match directly
   */
  private mapDemoVINtoRedMaxVIN(demoVin: string): string[] {
    // Demo API has VINs: "356FF", "17534"
    // We'll map them to some RedMax VINs for testing
    const vinMapping: Record<string, string[]> = {
      '356FF': [
        'TEST123456789',
        '1TEST2VA3DIM45678',
        '3C6URVJG1LE103804',
        '3C6LRVDGXNE125102',
        '1FTBR3X85LKB49508',
      ],
      '17534': [
        '1FTYR3XV2HKB38621',
        '1FTBR3X88MKA17957',
        'WD3PE8CD4JP620608',
        '1HTMMMML4KH060174',
        '1FTBR1C87PKC04203',
      ],
    };

    return vinMapping[demoVin] || [];
  }

  /**
   * Update GPS positions in database
   * Optimized: Only processes VINs that exist in our database and have GPS data in API
   */
  async updateGPSPositions(vehicles: BrokerageVehicle[]): Promise<void> {
    let updatedCount = 0;
    let markedNotFoundCount = 0;

    // Step 1: Get all our VINs from database (excluding already marked as not found)
    const ourVehicles = await db.execute(
      sql`SELECT id, vin FROM vehicles 
          WHERE organization_id = ${this.organizationId}
            AND is_deleted = false
            AND (gps_api_not_found = false OR gps_api_not_found IS NULL)`
    );
    
    const ourVINs = new Set(ourVehicles.rows.map((v: any) => v.vin));
    console.log(`[GPS Sync] Our fleet: ${ourVINs.size} vehicles to check`);

    // Step 2: Build a map of API VINs to GPS coordinates
    const apiVINMap = new Map<string, { lat: number; lng: number }>();
    for (const apiVehicle of vehicles) {
      const [lat, lng] = apiVehicle.locationGeo;
      if (lat && lng && lat !== 0 && lng !== 0) {
        apiVINMap.set(apiVehicle.vin, { lat, lng });
      }
    }
    console.log(`[GPS Sync] API returned: ${apiVINMap.size} vehicles with valid GPS`);

    // Step 3: Update our vehicles that have GPS data in API
    for (const ourVin of ourVINs) {
      const gpsData = apiVINMap.get(ourVin);
      
      if (gpsData) {
        // VIN found in API - update GPS position
        try {
          await db.execute(
            sql`UPDATE vehicles 
                SET lat = ${gpsData.lat}, 
                    lng = ${gpsData.lng},
                    last_update = NOW(),
                    gps_api_not_found = false,
                    gps_api_last_check = NOW()
                WHERE vin = ${ourVin} 
                  AND organization_id = ${this.organizationId}`
          );
          console.log(`[GPS Sync] ✓ Updated VIN ${ourVin}: [${gpsData.lat.toFixed(4)}, ${gpsData.lng.toFixed(4)}]`);
          updatedCount++;
        } catch (error) {
          console.error(`[GPS Sync] ❌ Failed to update VIN ${ourVin}:`, error);
        }
      } else {
        // VIN not found in API - mark as not found to skip in future syncs
        try {
          await db.execute(
            sql`UPDATE vehicles 
                SET gps_api_not_found = true,
                    gps_api_last_check = NOW()
                WHERE vin = ${ourVin} 
                  AND organization_id = ${this.organizationId}`
          );
          markedNotFoundCount++;
        } catch (error) {
          console.error(`[GPS Sync] ❌ Failed to mark VIN ${ourVin} as not found:`, error);
        }
      }
    }

    console.log(`[GPS Sync] Summary: ✓ ${updatedCount} updated, ⊘ ${markedNotFoundCount} marked as not in API (will skip next time)`);
  }

  /**
   * Sync GPS positions once
   */
  async syncOnce(): Promise<void> {
    try {
      const apiVehicles = await this.fetchGPSPositions();
      await this.updateGPSPositions(apiVehicles);
    } catch (error) {
      console.error('[GPS Sync] Sync failed:', error);
      throw error;
    }
  }

  /**
   * Start automatic GPS sync on interval
   */
  startAutoSync(): void {
    if (this.intervalId) {
      console.log('[GPS Sync] Auto-sync already running');
      return;
    }

    console.log(
      `[GPS Sync] Starting auto-sync for organization ${this.organizationId}` +
      ` every ${this.updateInterval / 60000} minutes`
    );

    // Initial sync
    this.syncOnce().catch(err => {
      console.error('[GPS Sync] Initial sync failed:', err);
    });

    // Set up interval
    this.intervalId = setInterval(() => {
      console.log('[GPS Sync] Running scheduled sync...');
      this.syncOnce().catch(err => {
        console.error('[GPS Sync] Scheduled sync failed:', err);
      });
    }, this.updateInterval);
  }

  /**
   * Stop automatic GPS sync
   */
  stopAutoSync(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('[GPS Sync] Auto-sync stopped');
    }
  }
}

// Export singleton instance
export const gpsSyncService = new GPSSyncService({
  organizationId: 2, // RedMax
  updateIntervalMinutes: 5,
});
