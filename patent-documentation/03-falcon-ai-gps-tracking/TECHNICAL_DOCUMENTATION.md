# Falcon AI GPS Tracking System - Technical Documentation

**System ID:** FALCON_AI_03  
**Version:** 1.0  
**Date:** December 1, 2024

---

## Overview

Falcon AI GPS Tracking System - это real-time система отслеживания GPS координат транспортных средств с поддержкой visual history, manual override, WebSocket broadcasting и integration с внешними GPS providers.

---

## Architecture

```
External GPS API (VCB.us/CargoETL)
           │
           ▼
    ┌──────────────┐
    │ GPS Sync      │  ← Auto-polling every 5 min
    │ Service       │
    └──────┬────────┘
           │
           ▼
    ┌──────────────┐
    │ PostgreSQL    │
    │ vehicles      │
    │ (lat, lng)    │
    └──────┬────────┘
           │
           ├──→ WebSocket Broadcast → Dispatcher UI
           ├──→ REST API             → Mobile Driver App
           └──→ History Storage       → GPS Analytics
```

---

## Core Components

### 1. GPS Sync Service

**Purpose:** Автоматическая синхронизация GPS positions из внешних источников

**Features:**
- Auto-polling на настраиваемом интервале (default: 5 минут)
- JSON-RPC 2.0 integration с CargoETL Brokerage API
- VIN-based vehicle matching
- Organization-level data isolation
- Invalid coordinate validation
- Demo API mapping для testing

**Configuration:**

```typescript
const gpsSyncService = new GPSSyncService({
  apiUrl: 'https://demo.cargoetl.com/jsonrpc/brokerage',
  organizationId: 2,  // RedMax
  updateIntervalMinutes: 5
});

// Start automatic sync
gpsSyncService.startAutoSync();
```

**API Integration Example:**

```typescript
// JSON-RPC request
POST https://demo.cargoetl.com/jsonrpc/brokerage
{
  "jsonrpc": "2.0",
  "method": "getVehicles",
  "id": 1
}

// Response
{
  "jsonrpc": "2.0",
  "result": [
    {
      "id": 1,
      "vin": "356FF",
      "locationGeo": [40.7128, -74.0060],
      "type": "Cargo Van",
      "statusName": "Available"
    }
  ],
  "id": 1
}
```

**Update Logic:**

```typescript
async updateGPSPositions(vehicles: BrokerageVehicle[]) {
  for (const vehicle of vehicles) {
    const [lat, lng] = vehicle.locationGeo;
    
    // Validate coordinates
    if (!lat || !lng || lat === 0 || lng === 0) {
      skipped++;
      continue;
    }
    
    // Update database
    await db.execute(sql`
      UPDATE vehicles 
      SET lat = ${lat}, lng = ${lng}, last_update = NOW()
      WHERE vin = ${vehicle.vin} 
        AND organization_id = ${organizationId}
    `);
  }
}
```

---

### 2. WebSocket Real-Time Broadcasting

**Purpose:** Real-time GPS updates для connected clients

**Event Format:**

```typescript
interface GPSUpdateEvent {
  type: 'gps_update';
  vehicleId: number;
  organizationId: number;
  lat: number;
  lng: number;
  timestamp: string;
  source: 'api' | 'manual';
}
```

**Broadcasting:**

```typescript
// Broadcast GPS update to all clients
broadcastEvent({
  type: 'gps_update',
  vehicleId: 42,
  organizationId: 2,
  lat: 40.7128,
  lng: -74.0060,
  timestamp: new Date().toISOString(),
  source: 'api'
});
```

**Client Handling:**

```typescript
// Frontend WebSocket listener
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  if (data.type === 'gps_update') {
    updateVehicleMarker(data.vehicleId, {
      lat: data.lat,
      lng: data.lng
    });
  }
};
```

---

### 3. Manual GPS Override

**Purpose:** Dispatcher capability для manual GPS positioning

**Workflow:**

```
1. Dispatcher clicks on map
   ↓
2. Confirmation modal показывает новые координаты
   ↓
3. PUT /api/vehicles/:id/position
   {
     "lat": 40.7128,
     "lng": -74.0060,
     "source": "manual_override"
   }
   ↓
4. Database update + WebSocket broadcast
   ↓
5. All connected clients see update instantly
```

**Security:**

- ✅ Role validation (только dispatchers/admins)
- ✅ Organization-level permissions
- ✅ Audit logging всех manual changes
- ✅ Coordinate validation (valid lat/lng ranges)

---

### 4. GPS History Visualization

**Storage:**

```sql
CREATE TABLE gps_history (
  id SERIAL PRIMARY KEY,
  vehicle_id INTEGER NOT NULL,
  organization_id INTEGER NOT NULL,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(11, 7) NOT NULL,
  recorded_at TIMESTAMP DEFAULT NOW(),
  source VARCHAR(20) DEFAULT 'api'  -- 'api' | 'manual'
);

CREATE INDEX idx_gps_history_vehicle ON gps_history(vehicle_id, recorded_at DESC);
CREATE INDEX idx_gps_history_org ON gps_history(organization_id);
```

**Query Example:**

```typescript
// Get last 24 hours GPS history
const history = await db.execute(sql`
  SELECT lat, lng, recorded_at, source
  FROM gps_history
  WHERE vehicle_id = ${vehicleId}
    AND organization_id = ${organizationId}
    AND recorded_at >= NOW() - INTERVAL '24 hours'
  ORDER BY recorded_at ASC
`);
```

**Visual Display:**

- Polyline path на Google Maps
- Chronological markers (numbered 1, 2, 3...)
- Color coding по source (blue = API, orange = manual)
- Time-based filtering (24h, 7d, 30d)
- Speed calculation между точками

---

## Performance Metrics

### GPS Sync

| Metric | Value |
|--------|-------|
| Sync Interval | 5 minutes (configurable) |
| API Response Time | 200-500ms |
| Database Update (10 vehicles) | 30-60ms |
| WebSocket Broadcast | 5-15ms |
| Total Sync Time | <1 second |

### Real-Time Updates

| Metric | Value |
|--------|-------|
| WebSocket Latency | 10-50ms |
| Max Concurrent Connections | 500+ |
| Update Frequency | On-demand + 5min polling |
| Data Size (per update) | 120 bytes |

---

## Multi-Tenant Data Isolation

**Organization-Level Filtering:**

```typescript
// ALL GPS queries MUST filter by organizationId
const vehicles = await db.execute(sql`
  SELECT id, vin, lat, lng, last_update
  FROM vehicles
  WHERE organization_id = ${organizationId}
    AND status != 'out_of_service'
`);

// WebSocket channels also isolated
ws.send({
  type: 'gps_update',
  organizationId: currentUserOrganization,
  // ...data
});
```

---

## API Endpoints

### GET `/api/vehicles/:id/gps-history`

Get GPS history for vehicle

**Query Params:**
- `hours`: Number of hours (default: 24)
- `limit`: Max records (default: 1000)

**Response:**

```json
{
  "vehicleId": 42,
  "history": [
    {
      "lat": 40.7128,
      "lng": -74.0060,
      "recordedAt": "2024-12-01T10:30:00Z",
      "source": "api"
    }
  ]
}
```

### PUT `/api/vehicles/:id/position`

Manual GPS override (dispatchers only)

**Request:**

```json
{
  "lat": 40.7128,
  "lng": -74.0060
}
```

**Response:**

```json
{
  "success": true,
  "vehicle": {
    "id": 42,
    "lat": 40.7128,
    "lng": -74.0060,
    "lastUpdate": "2024-12-01T10:35:00Z"
  }
}
```

---

**Document Version:** 1.0  
**Last Updated:** December 1, 2024  
**Copyright © 2024 FalconAI L.L.C-FZ - All Rights Reserved**
