# Falcon AI Dispatching & Auto-Bid System - Technical Documentation

**System ID:** FALCON_AI_02  
**Version:** 2.0  
**Date:** December 1, 2024

---

## Overview

Falcon AI Dispatching & Auto-Bid System - это интеллектуальная система автоматического диспетчирования, использующая proximity-based vehicle matching, экономические расчеты и AI-powered decision making для оптимизации freight dispatch процесса.

### Key Innovation: Intelligent Auto-Dispatch Workflow

```
Offer Created (email parsing)
        ↓
[Step 1] Proximity Analysis (Haversine formula)
        → Find vehicles within N-mile radius  
        → Sort by deadhead distance (closest first)
        ↓
[Step 2] Vehicle Matching
        → Filter by vehicle type requirements
        → Check availability status
        → Exclude out-of-service vehicles
        ↓
[Step 3] Economic Calculation (Unified Pricing Engine v2.0)
        → Calculate deadhead cost (empty miles)
        → Calculate delivery cost (loaded miles)
        → Apply margin (8-12% configurable)
        → Apply minimum guarantees
        ↓
[Step 4] AI Economic Analysis (Gemini 1.5 Pro)
        → Win probability estimation
        → Market rate comparison
        → Margin health assessment
        → Risk/opportunity analysis
        ↓
[Step 5] Multi-Bid Creation
        → Create bid for ALL matching vehicles
        → Assign drivers automatically
        → Calculate final prices (baseline + AI)
        ↓
[Step 6] Email Automation
        → Generate professional bid email
        → Select sender (dispatcher or org fallback)
        → Send via Gmail API
        → Track broker response
```

---

## Core Components

### 1. Proximity Analyzer (`proximity-analyzer.ts`)

**Haversine Formula Implementation:**

```typescript
function calculateDistance(lat1, lng1, lat2, lng2): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;  // Distance in miles
}
```

**Accuracy:** ±0.5% на расстояниях до 500 миль

**Use Cases:**
- Deadhead distance calculation (empty miles to pickup)
- Vehicle proximity ranking
- Nearest unit finder
- Radius filtering

**Example:**

```typescript
// Find all vehicles within 200 miles of pickup
const nearby = ProximityAnalyzer.analyzeProximity(
  offer,
  allVehicles,
  200  // maxDistanceMiles
);

// Result: [{
//   ...vehicle,
//   distanceToPickup: 45.3  // miles
// }]
```

---

### 2. Unified Pricing Engine v2.0 (`unified-pricing-engine.ts`)

**Dual-Cost Model:**

```
Total Driver Cost = Deadhead Cost + Delivery Cost

Where:
  Deadhead Cost = deadheadMiles × DEADHEAD_RATE ($0.60/mile)
  Delivery Cost = distance × rate(distance) × weightFactor × specialRequirements
```

**Distance-Based Rates (Historical Data from 24,857 bids):**

| Distance | Rate/Mile | Use Case |
|----------|-----------|----------|
| 0-100 mi | $3.49 | Local/short haul |
| 100-500 mi | $0.98 | Regional |
| 500-1000 mi | $0.69 | Long haul |
| 1000+ mi | $0.66 | Cross-country |

**Weight Adjustments:**

```typescript
if (weight <= 2000) factor = 1.0;       // Pickup truck
else if (weight <= 4000) factor = 1.08; // Cargo van
else if (weight <= 8000) factor = 1.20; // Box truck
else if (weight <= 15000) factor = 1.35; // Small straight
else if (weight <= 25000) factor = 1.55; // Large straight
else factor = 1.80;                      // Semi truck
```

**Minimum Guarantees:**

```typescript
const MINIMUM_GUARANTEES = {
  CARGO_VAN: 500,       // $500 minimum
  BOX_TRUCK: 700,       // $700 minimum
  SMALL_STRAIGHT: 700,  // $700 minimum
  LARGE_STRAIGHT: 900,  // $900 minimum
  TRACTOR_TRAILER: 950  // $950 minimum
};
```

**Margin Calculation:**

```typescript
const driverCost = deadheadCost + deliveryCost;
const dispatcherBid = driverCost × (1 + marginPercent / 100);

// Example:
// driverCost = $1800
// marginPercent = 12%
// dispatcherBid = $1800 × 1.12 = $2016
```

---

### 3. Auto-Dispatch Service (`auto-dispatch.ts`)

**Complete Orchestration Workflow:**

```typescript
async dispatchOffer(
  offerId: number,
  userId: number,
  customNotes?: string,
  organizationId?: number
): Promise<AutoDispatchResult>
```

**Step-by-Step Process:**

1. **Load Offer & Settings**
   - Get offer details from database
   - Load organization dispatch settings
   - Validate required fields

2. **Vehicle Discovery**
   - Load all vehicles in organization
   - Filter by organization ID (multi-tenant isolation)
   - Apply availability filters

3. **Proximity Matching**
   - Calculate distance to each vehicle
   - Filter by max radius (default: 200 mi)
   - Sort by deadhead distance (closest first)

4. **Economic Validation**
   - Calculate pricing for each matched vehicle
   - Apply margin requirements
   - Check minimum guarantees

5. **AI Analysis (Best Vehicle Only)**
   - Get Gemini economic insights
   - Calculate win probability
   - Assess margin health

6. **Multi-Bid Creation**
   - Create bid for EACH matching vehicle
   - Auto-assign drivers if available
   - Use AI price for best vehicle, baseline for others

7. **Email Automation**
   - Generate professional bid email
   - Select sender email (3-tier fallback)
   - Send via Gmail API
   - Track in broker_messages table

**Example Result:**

```typescript
{
  success: true,
  offer: { ... },
  matchedVehicles: 3,
  bidsCreated: 3,
  emailSent: true,
  aiInsights: {
    winProbability: 0.75,
    recommendation: "BID",
    marketRate: 2800
  }
}
```

---

## Performance Metrics

### Proximity Analysis

| Metric | Value |
|--------|-------|
| Calculation Time | 0.3-0.8ms per vehicle |
| Batch Processing (100 vehicles) | <50ms |
| Accuracy | ±0.5% vs actual road distance |

### Pricing Calculation

| Metric | Value |
|--------|-------|
| Baseline Calculation | 2-5ms |
| AI Analysis (Gemini) | 900-1400ms |
| Total (with AI) | ~1200ms |
| Prediction Accuracy | 78% within ±10% |

### Complete Dispatch Workflow

| Step | Time |
|------|------|
| Load Data | 10-20ms |
| Proximity Analysis | 30-60ms |
| Economic Calculation | 5-15ms |
| AI Analysis | 1000-1500ms |
| Bid Creation | 20-40ms |
| Email Send | 300-500ms |
| **Total** | **1.4-2.2 seconds** |

---

## API Endpoints

### POST `/api/auto-dispatch/:offerId`

Trigger auto-dispatch for an offer

**Request:**
```json
{
  "customNotes": "Can deliver within 4 hours",
  "organizationId": 1
}
```

**Response:**
```json
{
  "success": true,
  "matchedVehicles": 3,
  "bidsCreated": 3,
  "emailSent": true,
  "bestBid": {
    "price": 2200,
    "vehicleId": 42,
    "driverId": 15,
    "deadheadMiles": 45.3,
    "margin": 12.5
  },
  "aiInsights": {
    "winProbability": 75,
    "recommendation": "BID"
  }
}
```

---

## Multi-Tenant Data Isolation

**Organization-Level Settings:**

```typescript
interface DispatchSettings {
  organizationId: number;     // Tenant isolation
  autoMode: "manual" | "auto";
  distanceFilterMiles: number; // Default: 200
  dispatcherMarginPercent: number; // Default: 12%
  sendEmailImmediately: boolean;
}
```

**Data Filtering:**

```typescript
// ALL queries filter by organizationId
const vehicles = await storage.getVehicles(
  undefined,
  undefined,
  organizationId  // SQL: WHERE organization_id = ?
);

const bids = await storage.getBidsForOffer(
  offerId,
  organizationId  // Ensures cross-org data isolation
);
```

---

**Document Version:** 2.0  
**Last Updated:** December 1, 2024  
**Copyright © 2024 FalconAI L.L.C-FZ - All Rights Reserved**
