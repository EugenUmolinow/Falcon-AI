# Falcon AI GPS Tracking System - Source Code

**Copyright © 2024 FalconAI L.L.C-FZ**  
**All Rights Reserved.**

Полный исходный код (241 строк)

---

## FILE: server/services/gps-sync.ts (227 строк) - External GPS API Integration

```typescript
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
   */
  async updateGPSPositions(vehicles: BrokerageVehicle[]): Promise<void> {
    let updatedCount = 0;
    let skippedCount = 0;

    console.log(`[GPS Sync] Processing ${vehicles.length} vehicles...`);

    for (const apiVehicle of vehicles) {
      const [lat, lng] = apiVehicle.locationGeo;

      // Validate GPS coordinates
      if (!lat || !lng || lat === 0 || lng === 0) {
        console.log(`[GPS Sync] ⚠️  Invalid GPS [${lat}, ${lng}] for VIN ${apiVehicle.vin} - SKIPPED`);
        skippedCount++;
        continue;
      }

      // For demo API, map VIN to RedMax VINs
      // In production, this will be direct VIN matching
      const targetVINs = process.env.BROKERAGE_API_URL?.includes('demo')
        ? this.mapDemoVINtoRedMaxVIN(apiVehicle.vin)
        : [apiVehicle.vin];

      if (targetVINs.length === 0) {
        console.log(`[GPS Sync] ⚠️  No mapping found for demo VIN ${apiVehicle.vin} - SKIPPED`);
        skippedCount++;
        continue;
      }

      // Update all mapped vehicles
      for (const targetVIN of targetVINs) {
        try {
          const result = await db.execute(
            sql`UPDATE vehicles 
                SET lat = ${lat}, 
                    lng = ${lng},
                    last_update = NOW()
                WHERE vin = ${targetVIN} 
                  AND organization_id = ${this.organizationId}
                RETURNING id, vin, lat, lng`
          );

          if (result.rows.length > 0) {
            console.log(
              `[GPS Sync] ✓ Updated VIN ${targetVIN}: [${lat.toFixed(4)}, ${lng.toFixed(4)}]`
            );
            updatedCount++;
          } else {
            console.log(`[GPS Sync] ⚠️  VIN ${targetVIN} not found in database`);
            skippedCount++;
          }
        } catch (error) {
          console.error(`[GPS Sync] ❌ Failed to update VIN ${targetVIN}:`, error);
          skippedCount++;
        }
      }
    }

    console.log(`[GPS Sync] Summary: ✓ ${updatedCount} updated, ⚠️  ${skippedCount} skipped`);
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
```

---

## FILE: server/websocket-utils.ts (14 строк) - Real-Time Broadcasting

```typescript
// Shared WebSocket utilities to avoid circular dependencies
import type { Event } from '../shared/schema';

let broadcastFunction: ((event: Event) => void) | null = null;

export function setBroadcastEvent(fn: (event: Event) => void) {
  broadcastFunction = fn;
}

export function broadcastEvent(event: Event) {
  if (broadcastFunction) {
    broadcastFunction(event);
  }
}
```

---

**Итого:** 241 строк кода  
**Язык:** TypeScript 5.0+  
**Лицензия:** Proprietary  
**Правообладатель:** FalconAI L.L.C-FZ, Dubai, U.A.E.
