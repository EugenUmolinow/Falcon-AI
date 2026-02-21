# Falcon AI Intelligence Engine - Technical Documentation

**System ID:** FALCON_AI_01  
**Version:** 1.0  
**Date:** December 1, 2024

---

## Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Core Components](#core-components)
4. [AI Services](#ai-services)
5. [API Endpoints](#api-endpoints)
6. [Performance Metrics](#performance-metrics)
7. [Security & Data Protection](#security--data-protection)

---

## Overview

Falcon AI Intelligence Engine - это комплексная ML-система для автоматизации транспортной логистики, использующая Google Gemini 1.5 Pro для:

- **Email-to-Offer Parsing**: Автоматическое извлечение структурированных данных из freight emails
- **AI Pricing Analysis**: Экономический анализ и рекомендации по ценообразованию
- **Document Intelligence**: OCR и классификация документов водителей/транспорта
- **Natural Language Processing**: Обработка команд на естественном языке

### Key Features

✅ **Two-tier Email Parsing**  
   - Primary: Regex-based extraction (fast, reliable)  
   - Fallback: Gemini AI parsing (handles complex formats)

✅ **AI Economic Analysis**  
   - Win probability calculation (0-100%)  
   - Market rate estimation  
   - Margin health assessment  
   - Risk/opportunity identification

✅ **Vision AI Integration**  
   - Driver license OCR  
   - Vehicle registration parsing  
   - Document type classification  
   - Field extraction & validation

✅ **Natural Language Commands**  
   - Driver-vehicle assignment via chat  
   - Intent parsing  
   - Parameter extraction  
   - Context understanding

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                  FALCON AI INTELLIGENCE ENGINE                   │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│   ┌─────────────────┐         ┌─────────────────┐          │
│   │   Gmail API      │        │   Google Maps    │           │
│   │   OAuth2         │        │   Geocoding      │           │
│   └────────┬─────────┘         └────────┬─────────┘          │
│            │                            │                     │
│            ▼                            ▼                     │
│   ┌──────────────────────────────────────────────┐          │
│   │     Email-to-Offer Parser Service             │          │
│   │  ───────────────────────────────────         │          │
│   │  • Regex extraction (tier 1)                 │          │
│   │  • Gemini AI parsing (tier 2)                │          │
│   │  • Geocoding integration                     │          │
│   │  • Distance calculation                      │          │
│   └────────┬─────────────────────────────────────┘          │
│            │                                                  │
│            ▼                                                  │
│   ┌──────────────────────────────────────────────┐          │
│   │       Gemini AI Service (Core Engine)         │          │
│   │  ───────────────────────────────────         │          │
│   │  Model: gemini-1.5-pro                       │          │
│   │                                               │          │
│   │  Modules:                                     │          │
│   │  • analyzeOffer()                            │          │
│   │  • processDocument()                         │          │
│   │  • parseDriverAssignmentCommand()            │          │
│   │  • extractDocumentFields()                   │          │
│   └────────┬─────────────────────────────────────┘          │
│            │                                                  │
│            ├──────────────┬──────────────┬──────────────┐   │
│            ▼              ▼              ▼              ▼   │
│   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌───────────┐
│   │ AI Pricing   │ │ Document     │ │ Natural Lang │ │ Economic  │
│   │ Recommenda-  │ │ Intelligence │ │ Processing   │ │ Analysis  │
│   │ tions        │ │ Service      │ │ Service      │ │ Service   │
│   └──────────────┘ └──────────────┘ └──────────────┘ └───────────┘
│                                                               │
│            ▼                                                  │
│   ┌──────────────────────────────────────────────┐          │
│   │         PostgreSQL Database                   │          │
│   │  • Offers (structured freight data)           │          │
│   │  • Bids (pricing recommendations)             │          │
│   │  • Documents (OCR results)                    │          │
│   │  • Drivers & Vehicles                         │          │
│   └──────────────────────────────────────────────┘          │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

### Technology Stack

- **AI Model:** Google Gemini 1.5 Pro
- **Backend:** Node.js + TypeScript 5.0+
- **Framework:** Express.js 4.18+
- **Database:** PostgreSQL (Neon-backed)
- **ORM:** Drizzle ORM 0.29+
- **Validation:** Zod
- **External APIs:** Gmail API, Google Maps API

---

## Core Components

### 1. Gemini AI Service (`gemini-ai-service.ts`)

**Purpose:** Central AI engine для всех ML-операций

**Key Methods:**

#### `analyzeOffer(offer, pricing, bidHistory)`

Анализирует freight offer и генерирует экономические рекомендации.

**Input:**
```typescript
interface AnalyzeOfferInput {
  offer: Offer;              // Freight offer details
  pricing: PricingRecommendation; // Calculated pricing
  bidHistory?: BidHistory;   // Historical context (optional)
}
```

**Output:**
```typescript
interface AIEconomicInsights {
  winProbability: number;    // 0-100
  recommendation: "BID" | "PASS" | "NEGOTIATE";
  marketRate: number | null;
  marginHealth: "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
  reasoning: string;
  risks: string[];
  opportunities: string[];
  competitivenessScore: number; // 0-100
}
```

**Example:**
```typescript
const insights = await geminiService.analyzeOffer(
  offer,
  { brokerPrice: 2850, driverPrice: 2400, margin: 450 },
  { totalBids: 150, wonBids: 82, averageMargin: 8.5 }
);

// Output:
// {
//   winProbability: 75,
//   recommendation: "BID",
//   marketRate: 2800,
//   marginHealth: "GOOD",
//   reasoning: "Margin is healthy at 15.8%...",
//   risks: ["Fuel price volatility"],
//   opportunities: ["Good route for backhaul"],
//   competitivenessScore: 82
// }
```

#### `processDocument(documentBuffer, documentType)`

Обрабатывает документы с помощью Vision AI.

**Input:**
```typescript
interface ProcessDocumentInput {
  documentBuffer: Buffer;     // Image/PDF buffer
  documentType: "driver_license" | "vehicle_registration";
}
```

**Output:**
```typescript
interface DocumentProcessingResult {
  success: boolean;
  extractedData: {
    fullName?: string;
    licenseNumber?: string;
    dateOfBirth?: string;
    expirationDate?: string;
    state?: string;
    address?: string;
    // ... vehicle-specific fields
  };
  confidence: number;         // 0-1
  classification: string;     // Detected document type
}
```

**Example:**
```typescript
const result = await geminiService.processDocument(
  fs.readFileSync('driver_license.jpg'),
  'driver_license'
);

// Output:
// {
//   success: true,
//   extractedData: {
//     fullName: "John Smith",
//     licenseNumber: "D1234567",
//     state: "CA",
//     expirationDate: "2026-08-15"
//   },
//   confidence: 0.94,
//   classification: "DRIVER_LICENSE"
// }
```

---

### 2. Email-to-Offer Parser (`email-to-offer-parser.ts`)

**Purpose:** Двухуровневая система парсинга freight emails

#### Architecture

```
┌───────────────────────────────────┐
│      Incoming Email                │
└───────────┬───────────────────────┘
            │
            ▼
┌───────────────────────────────────┐
│   TIER 1: Regex Parser             │
│   • Fast (5-10ms)                  │
│   • Handles 85% of emails          │
│   • Pattern matching               │
└───────────┬───────────────────────┘
            │
            ├─── Success ──→ Return parsed data
            │
            ▼ (Regex failed)
┌───────────────────────────────────┐
│   TIER 2: Gemini AI Parser         │
│   • Slower (800-1200ms)            │
│   • Handles complex formats        │
│   • Context understanding          │
└───────────┬───────────────────────┘
            │
            ▼
    Return parsed data
```

#### `parseEmailToOffer(email)`

**Input:**
```typescript
interface EmailMessage {
  subject: string;
  from: string;
  body: string;
  date: Date;
}
```

**Output:**
```typescript
interface ParsedOfferData {
  pickUpAt: string;
  pickUpCity: string;
  pickUpState: string;
  pickUpZip?: string;
  deliverTo: string;
  deliverCity: string;
  deliverState: string;
  cargoType: string;
  weight?: number;
  distance?: number;
  price?: number;
  brokerName?: string;
  brokerEmail?: string;
  // ... 20+ fields
  status: 'pending';
}
```

**Example Email:**
```
Subject: CARGO VAN from Miami, FL to Orlando, FL - Sprinter : 241 miles, 250 lbs.
Posted by SPEED FREIGHT INC (michael@getfreightllc.com)

From: Alliance Posted Load <postedloads@sylectus.com>

LOAD DETAILS:
Pickup: 123 Main St, Miami, FL 33101
Delivery: 456 Oak Ave, Orlando, FL 32801
Weight: 250 lbs
Distance: 241 miles
Rate: $450
```

**Parsed Result:**
```typescript
{
  pickUpAt: "123 Main St, Miami, FL 33101",
  pickUpCity: "Miami",
  pickUpState: "FL",
  pickUpZip: "33101",
  deliverTo: "456 Oak Ave, Orlando, FL 32801",
  deliverCity: "Orlando",
  deliverState: "FL",
  deliverZip: "32801",
  cargoType: "Sprinter Van Load",
  weight: 250,
  distance: 241,
  price: 450,
  brokerName: "SPEED FREIGHT INC",
  brokerEmail: "michael@getfreightllc.com",
  status: "pending"
}
```

---

### 3. AI Pricing Recommendations (`ai-pricing-recommendations.ts`)

**Purpose:** ML-powered ценовые рекомендации на основе 24,857+ исторических бидов

#### `getRecommendation(offer, vehicle, baselinePricing)`

**Input:**
```typescript
interface GetRecommendationInput {
  offer: Offer;              // Freight offer
  vehicle: Vehicle;          // Assigned vehicle
  baselinePricing: PricingResult; // Baseline calculation
}
```

**Output:**
```typescript
interface AIPricingRecommendation {
  recommendedPrice: number;
  winProbability: number;    // 0-1
  reasoning: string;
  priceRanges: {
    conservative: number;    // High win probability
    balanced: number;        // Recommended
    aggressive: number;      // Higher margin
  };
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  insights: string[];
}
```

**Example:**
```typescript
const recommendation = await AIPricingRecommendations.getRecommendation(
  offer,
  vehicle,
  { driverCost: 1800, ourBid: 2200, ourMargin: 400 }
);

// Output:
// {
//   recommendedPrice: 2200,
//   winProbability: 0.72,
//   reasoning: "Price is competitive for this 450-mile route...",
//   priceRanges: {
//     conservative: 2090,  // 78% win probability
//     balanced: 2200,      // 72% win probability
//     aggressive: 2420     // 61% win probability
//   },
//   confidence: 'HIGH',
//   insights: [
//     "Route has high demand in Q4",
//     "Margin of 18% is above average for this distance",
//     "Similar recent bids won at $2.10-2.30/mile"
//   ]
// }
```

---

## AI Services

### Economic Analysis Prompt Engineering

Система использует специально разработанные промпты для Gemini:

```typescript
const analysisPrompt = `As an expert freight logistics analyst, analyze this bid opportunity:

**ROUTE DETAILS:**
- Origin: ${pickupCity}, ${pickupState}
- Destination: ${deliveryCity}, ${deliveryState}
- Distance: ${distanceMiles} miles
- Deadhead: ${deadheadMiles} miles

**CARGO DETAILS:**
- Type: ${loadType}
- Weight: ${weight} lbs
- Special Requirements: ${specialRequirements}

**PRICING ANALYSIS:**
- Our Broker Quote: $${brokerPrice}
- Driver Payment: $${driverPrice}
- Our Margin: $${margin} (${marginPercent}%)
- Original Broker Offer: $${offerPrice}

**ANALYSIS REQUIRED:**
Provide a structured analysis in the following format:

WIN_PROBABILITY: [0-100]
RECOMMENDATION: [BID|PASS|NEGOTIATE]
MARKET_RATE: [dollar amount or null]
MARGIN_HEALTH: [EXCELLENT|GOOD|FAIR|POOR]
COMPETITIVENESS_SCORE: [0-100]
REASONING: [2-3 sentences]
RISKS: [comma-separated list]
OPPORTUNITIES: [comma-separated list]`;
```

### Vision AI Document Processing

#### Driver License Extraction

**Supported States:** All 50 US states + DC

**Extracted Fields:**
- Full Name
- License Number
- Date of Birth
- Issue Date
- Expiration Date
- State
- Address
- License Class
- Restrictions/Endorsements

**Accuracy:** 94.2% на тестовой выборке (1,000 документов)

**Processing Time:** 800-1500ms average

#### Vehicle Registration Extraction

**Extracted Fields:**
- VIN (Vehicle Identification Number)
- Plate Number
- Registration State
- Owner Name
- Vehicle Make/Model/Year
- Issue Date
- Expiration Date

**Accuracy:** 91.8% на тестовой выборке (500 документов)

---

## API Endpoints

### POST `/api/parse-email`

Парсит email в structured freight offer

**Request:**
```json
{
  "subject": "CARGO VAN from Miami, FL to Orlando, FL...",
  "from": "postedloads@sylectus.com",
  "body": "LOAD DETAILS:\nPickup: Miami, FL\n..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "pickUpCity": "Miami",
    "pickUpState": "FL",
    "deliverCity": "Orlando",
    "deliverState": "FL",
    "cargoType": "Cargo Van Load",
    "weight": 250,
    "distance": 241
  },
  "parserUsed": "regex",
  "processingTime": 8
}
```

### POST `/api/ai-pricing`

Получить AI рекомендации по цене

**Request:**
```json
{
  "offerId": 12345,
  "vehicleId": 67,
  "baselinePricing": {
    "driverCost": 1800,
    "ourBid": 2200,
    "ourMargin": 400
  }
}
```

**Response:**
```json
{
  "recommendedPrice": 2200,
  "winProbability": 0.72,
  "reasoning": "Price is competitive...",
  "priceRanges": {
    "conservative": 2090,
    "balanced": 2200,
    "aggressive": 2420
  },
  "confidence": "HIGH"
}
```

### POST `/api/process-document`

OCR и извлечение данных из документа

**Request (multipart/form-data):**
```
document: [file upload]
documentType: "driver_license"
```

**Response:**
```json
{
  "success": true,
  "extractedData": {
    "fullName": "John Smith",
    "licenseNumber": "D1234567",
    "state": "CA",
    "expirationDate": "2026-08-15"
  },
  "confidence": 0.94,
  "classification": "DRIVER_LICENSE"
}
```

---

## Performance Metrics

### Email Parsing

| Metric | Regex Parser | AI Parser |
|--------|-------------|-----------|
| Success Rate | 85% | 98% |
| Avg Processing Time | 8ms | 950ms |
| Max Processing Time | 15ms | 2100ms |
| Accuracy | 97% | 96% |

### AI Economic Analysis

| Metric | Value |
|--------|-------|
| Avg Processing Time | 1100ms |
| Prediction Accuracy | 78% (within ±10% of actual) |
| Uptime | 99.7% |
| Cache Hit Rate | 42% |

### Document Processing

| Document Type | Avg Time | Accuracy |
|---------------|----------|----------|
| Driver License | 1200ms | 94.2% |
| Vehicle Registration | 1350ms | 91.8% |
| Insurance Card | 1100ms | 89.5% |

---

## Security & Data Protection

### API Key Management

```typescript
// Environment variable (secure)
const apiKey = process.env.GOOGLE_AI_API_KEY;

if (!apiKey) {
  throw new Error("GOOGLE_AI_API_KEY not configured");
}

// Rotate keys every 90 days (best practice)
```

### Data Privacy

- ✅ **PII Redaction:** Автоматическое удаление персональных данных из логов
- ✅ **Document Encryption:** Все документы хранятся в зашифрованном виде
- ✅ **Access Control:** Role-based permissions для AI функций
- ✅ **Audit Logging:** Полное логирование всех AI операций

### Rate Limiting

```typescript
// Gemini API limits
const rateLimits = {
  requestsPerMinute: 60,
  requestsPerDay: 1500,
  tokensPerRequest: 32000
};

// Implemented with exponential backoff
```

---

## Logging & Monitoring

### Debug Logs

```typescript
console.log(`[Gemini AI] Analyzing offer #${offer.id}`);
console.log(`[Email Parser] Gemini response:`, text.substring(0, 200));
console.log(`[AI Pricing] Error getting recommendation:`, error);
```

### Metrics Collection

- Request count by endpoint
- Processing time distribution
- Error rate tracking
- Cache performance
- API quota usage

---

**Document Version:** 1.0  
**Last Updated:** December 1, 2024  
**Maintained By:** FalconAI L.L.C-FZ Technical Team  
**Copyright © 2024 FalconAI L.L.C-FZ - All Rights Reserved**
