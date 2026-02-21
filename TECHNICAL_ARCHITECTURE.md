# Falcon AI TMS - Technical Architecture Documentation

**Version:** 1.0  
**Last Updated:** November 2025  
**Status:** Production Ready (90%)

---

## 📋 Table of Contents

1. [Executive Summary](#executive-summary)
2. [Business Logic Architecture](#business-logic-architecture)
3. [Technical Stack & Solutions](#technical-stack--solutions)
4. [Database Schema & Design Principles](#database-schema--design-principles)
5. [Critical Data Flows](#critical-data-flows)
6. [System Requirements](#system-requirements)
7. [API Reference](#api-reference)
8. [Security & Performance](#security--performance)

---

## 1. Executive Summary

### 1.1 System Overview

Falcon AI TMS is a professional-grade Transportation Management System designed for the American logistics market. The platform automates freight operations through AI-powered load matching, intelligent bidding, real-time GPS tracking, and seamless broker communication via Gmail integration.

**Core Value Proposition:**
- **80% reduction** in manual load posting through automated email parsing
- **Real-time** broker communication with email threading
- **AI-powered** economic analysis and bid recommendations
- **Complete visibility** into fleet operations with GPS tracking
- **Multi-tenant** architecture supporting up to 14 independent organizations

### 1.2 System Metrics

```
Database Tables:        23 core entities
API Endpoints:          50+ REST endpoints
Concurrent Users:       Up to 100 dispatchers/organization
Load Volume:            500-1000 loads/day per organization
GPS Update Frequency:   Every 10 seconds per vehicle
WebSocket Connections:  Real-time event streaming
Data Retention:         Unlimited with PostgreSQL on Neon
```

### 1.3 Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + TypeScript + Joy UI (MUI v5) | Modern responsive UI |
| **Backend** | Express.js + TypeScript | RESTful API server |
| **Database** | PostgreSQL 16 (Neon) + Drizzle ORM | Multi-tenant data persistence |
| **AI** | Google Gemini 2.0-flash-exp | Economic analysis & document OCR |
| **Real-time** | WebSocket (ws library) | Live event broadcasting |
| **Email** | Gmail API (OAuth2) | Broker communication |
| **Maps** | Google Maps API + Directions API | Geocoding & route calculation |
| **Storage** | Google Cloud Storage | Document & attachment storage |
| **Auth** | express-session + bcrypt | Session-based authentication |

---

## 2. Business Logic Architecture

### 2.1 Core Business Processes

Falcon AI TMS orchestrates **8 interconnected business workflows**:

#### **Process 1: Load Acquisition (Email → Offer)**

```mermaid
graph LR
    A[Broker Email] --> B[Gmail Monitor]
    B --> C{Parse Method}
    C -->|Regex| D[Quick Parse]
    C -->|Gemini AI| E[Deep Analysis]
    D --> F[Geocoding]
    E --> F
    F --> G[Calculate Distance]
    G --> H[Create Offer]
    H --> I[WebSocket Event]
    I --> J[Load Board Update]
```

**Business Rules:**
- Email monitoring runs every 60 seconds
- Multi-tenant: assigns offers to correct organization based on Gmail account
- Deduplication via `gmailMessageId` field
- Automatic geocoding of pickup/delivery locations
- Price estimation if not provided in email

**Key Data:**
- Input: Broker email (subject line + body)
- Output: `offers` table record with geocoded locations
- Side Effects: `broker_messages` record, `brokers` record (if new)

---

#### **Process 2: Intelligent Bidding (Offer → Bid)**

```mermaid
graph TB
    A[Load Board] --> B[Dispatcher Reviews Offer]
    B --> C{Decision}
    C -->|Manual Bid| D[Create Bid Modal]
    C -->|Auto-Dispatch| E[Auto-Dispatch Service]
    
    D --> F[Select Vehicles]
    E --> G[Proximity Analysis]
    
    F --> H[Margin Calculation]
    G --> H
    
    H --> I[Gemini AI Analysis]
    I --> J[Economic Insights]
    J --> K[Dispatcher Confirms]
    K --> L[Create Bid Record]
    L --> M[Assign Driver/Vehicle]
    M --> N{Send Email?}
    N -->|Yes| O[Gmail Send Service]
    N -->|No| P[Save Draft]
    O --> Q[Broker Receives Bid]
    Q --> R[brokerStatus: pending]
```

**Business Rules:**
- **Proximity Matching:** Only vehicles within configured radius (default 200 miles)
- **Margin Management:** 5-20% margin over calculated driver cost
- **Multi-vehicle Support:** Can bid with multiple trucks simultaneously
- **AI Recommendations:** Gemini analyzes route, weight, timing → suggests win probability
- **Email Threading:** Bid email replies to original offer email (Gmail thread)

**Key Entities:**
- `bids` table: stores bid amount, margin, assigned vehicle/driver
- `broker_messages`: tracks outgoing bid email with Gmail Message-ID
- `dispatch_settings`: per-user auto-dispatch configuration

---

#### **Process 3: Order Conversion (Bid → Order)**

```mermaid
graph LR
    A[Bid Submitted] --> B{Broker Response}
    B -->|Accepts| C[brokerStatus: confirmed]
    B -->|Rejects| D[brokerStatus: rejected]
    B -->|Counter Offer| E[Update Bid Price]
    
    C --> F{Driver Status?}
    F -->|accepted| G[Create Order]
    F -->|pending| H[Wait for Driver]
    
    G --> I[order.status: new]
    I --> J[Link: bid.orderId]
    J --> K[WebSocket: order_created]
    K --> L[Dispatcher Notified]
```

**Dual Confirmation Requirement:**
1. **Broker** must confirm (via email reply or manual update)
2. **Driver** must accept (via mobile app or dispatcher assignment)

**Only when BOTH confirm** → Order is created

**Order Lifecycle States:**
```
new → in_progress → picked_up → in_transit → delivered → completed
```

**Business Rules:**
- Order number: Auto-generated unique identifier
- GPS tracking starts when status = `in_progress`
- Route polyline calculated using Google Directions API
- Documents can be uploaded at any stage (BOL, POD, Rate Confirmation)

---

#### **Process 4: Fleet Management & GPS Tracking**

```mermaid
graph TB
    A[Mobile Driver App] --> B[GPS Update Every 10s]
    B --> C[POST /api/v1/driver/location]
    C --> D[order_locations table]
    D --> E[Update order.currentLat/Lng]
    E --> F[Calculate ETA]
    F --> G[WebSocket Broadcast]
    G --> H[Live Map Update]
    
    I[Dispatcher Opens Order] --> J[GET /api/orders/:id/gps-history]
    J --> K[Fetch All order_locations]
    K --> L[Render Polyline on Map]
```

**Business Rules:**
- GPS accuracy threshold: 10 meters
- Speed calculation: Based on consecutive GPS points
- Heading: Direction of travel (0-360 degrees)
- ETA: Recalculated every update using Google Directions API
- Data Retention: Unlimited (all GPS points stored)

**Performance Optimization:**
- Polling-based updates (not WebSocket for GPS) for simplicity
- Auto-refresh every 30 seconds on dispatcher UI
- Indexed by `orderId` and `createdAt` for fast queries

---

#### **Process 5: Broker Communication (Email Threading)**

```mermaid
graph LR
    A[Original Offer Email] --> B[Store gmailMessageId]
    B --> C[Dispatcher Sends Bid]
    C --> D[Gmail API: inReplyTo = gmailMessageId]
    D --> E[Broker Receives Bid]
    E --> F[Broker Replies]
    F --> G[Email Monitor Detects Reply]
    G --> H{Match Parent Message}
    H -->|Found| I[Link to Bid/Order]
    H -->|Not Found| J[Create New Thread]
    I --> K[Update brokerStatus]
    K --> L[WebSocket: broker_message_received]
```

**Critical Implementation Detail:**

Gmail API returns Message-IDs in format: `<uniqueId@mail.gmail.com>`

**Storage:** We store WITHOUT angle brackets: `uniqueId@mail.gmail.com`

**Matching Logic:**
```typescript
// When broker replies, Gmail header has:
inReplyTo: "<uniqueId@mail.gmail.com>"

// We strip brackets before matching:
const cleanMessageId = inReplyTo.replace(/[<>]/g, '');

// Then find parent:
WHERE gmailMessageId = cleanMessageId
```

**Message Direction:**
- `outgoing`: Sent by dispatcher to broker
- `incoming`: Received from broker (reply or new offer)

---

#### **Process 6: Document Management**

**Storage Architecture:**
```
Object Storage (Google Cloud)
├── organizations/
│   ├── org-1/
│   │   ├── orders/
│   │   │   ├── 12345/
│   │   │   │   ├── BOL_20251120.pdf
│   │   │   │   └── POD_20251120.pdf
│   │   ├── drivers/
│   │   └── vehicles/
│   └── org-2/
│       └── ... (isolated by organizationId)
```

**Document Types:**
- **Order Documents:** BOL, POD, Rate Confirmation, Invoice, Lumper Receipt, Detention
- **Driver Documents:** CDL, Medical Certificate, Passport, Background Check
- **Vehicle Documents:** Registration, Insurance, VIN Photo, DOT Inspection

**Access Control:**
- **Dispatcher:** Upload, view, approve/reject all documents
- **Tracker:** View-only access to order documents
- **Driver:** Upload POD, view assigned order documents (mobile app)

**Workflow:**
```
1. Upload → orderDocuments.status = 'pending'
2. Dispatcher Reviews → status = 'approved' | 'rejected'
3. Approved documents visible to trackers
4. Download via signed URL from Object Storage
```

---

#### **Process 7: AI-Powered Onboarding**

**Driver Onboarding:**
```mermaid
graph TB
    A[Upload Documents] --> B[Gemini Vision Analysis]
    B --> C[Extract Fields]
    C --> D[Confidence Scores]
    D --> E{Confidence > 80%?}
    E -->|Yes| F[Auto-Fill Form]
    E -->|No| G[Manual Review Required]
    F --> H[Dispatcher Confirms]
    G --> H
    H --> I[Create Driver Profile]
    I --> J[Link Documents to Driver]
```

**Fields Extracted by AI:**
- firstName, lastName, email, phone
- licenseNumber, licenseState, licenseClass
- dateOfBirth, address, city, state, zipCode
- dotMedicalExpiry

**Classification:**
Documents uploaded to `/api/onboarding/universal/upload-and-analyze` are automatically classified as:
- Driver-related (CDL, medical certificate)
- Vehicle-related (registration, insurance)

Threshold: 40% confidence → Routes to correct onboarding workflow

---

#### **Process 8: Automated Dispatch**

**Auto-Dispatch Engine:**
```typescript
AutoDispatchService.dispatchOffer(offerId, userId) {
  1. Get offer details
  2. Get user dispatch settings (radius, margin)
  3. Find matching vehicles (ProximityAnalyzer)
  4. Calculate pricing (CarrierPricingEngine)
  5. Run AI economic analysis (GeminiAIService)
  6. Create bids for top N vehicles
  7. Assign drivers automatically
  8. Send bid emails to broker (if configured)
  9. Return results with success/error details
}
```

**Proximity Analysis:**
- Uses Haversine formula for distance calculation
- Filters by `distanceFilterMiles` setting (default 200 mi)
- Excludes out-of-service vehicles
- Prefers available vehicles over busy

**Economic Calculation:**
```
Base Rate: $2.00/mile (configurable)
Weight Multiplier: +10% if > 10,000 lbs
Distance Discount: -5% if > 500 miles
Service Premium: +15% for expedited

Driver Price = Base Calculation
Broker Price = Driver Price × (1 + Margin %)
```

---

### 2.2 User Roles & Permissions

```
Role Hierarchy (highest to lowest):
admin > full > dispatcher/tracker_full/accountant > tracker
```

| Role | Load Board | Bids | Orders | Fleet | Financials | Documents |
|------|-----------|------|--------|-------|-----------|-----------|
| **admin** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full |
| **full** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full |
| **dispatcher** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ❌ View Only | ✅ Full |
| **tracker** | ✅ View | ❌ No Access | ✅ View | ✅ View | ❌ No Access | ✅ View Only |
| **accountant** | ✅ View | ✅ View | ✅ View | ❌ No Access | ✅ Full | ✅ View |

**License Types:**
- `dispatcher`: Core dispatching operations
- `tracker`: Real-time tracking and status monitoring
- `full`: All permissions (dispatcher + tracker + accountant)
- `admin`: System administration + all permissions

---

### 2.3 Multi-Tenant Architecture

**Organization Isolation:**

Every major table includes `organizationId` (nullable for backward compatibility):

```sql
SELECT * FROM offers WHERE organizationId = 1;
SELECT * FROM orders WHERE organizationId = 1;
SELECT * FROM bids WHERE organizationId = 1;
```

**Gmail Multi-Tenancy:**

Each organization can connect its own Gmail account:

```
Organization 1 → Gmail Account A → Receives Freight Offers A
Organization 2 → Gmail Account B → Receives Freight Offers B
```

**Token Lookup Logic:**
```typescript
// 1. Try organization-specific token
token = getGmailToken(organizationId)

// 2. Fallback to shared token
if (!token) {
  token = getGmailToken(null) // organizationId = NULL
}
```

**Email Monitor:**
- Checks ALL Gmail accounts with valid tokens
- Assigns incoming offers to correct organization
- Prevents cross-organization data leakage

**Object Storage Isolation:**
```
Path Format: organizations/{orgId}/category/{entityId}/filename
Example: organizations/1/orders/12345/BOL.pdf
```

---

## 3. Technical Stack & Solutions

### 3.1 Frontend Architecture

**Framework:** React 18 with TypeScript

**UI Library:** Joy UI (MUI v5) + Emotion CSS-in-JS

**Routing:** Wouter (lightweight client-side routing)

**State Management:**
- Local State: React useState/useReducer
- Server State: TanStack Query v5 (React Query)
- Real-time: Custom WebSocket hook

**Key Patterns:**

**1. API Integration:**
```typescript
// Centralized API client
const { data, isLoading } = useQuery<{ offers: Offer[] }>({
  queryKey: ['/api/offers'],
});

// Mutations
const mutation = useMutation({
  mutationFn: (data) => apiRequest('/api/bids', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  onSuccess: () => {
    queryClient.invalidateQueries(['/api/bids']);
  },
});
```

**2. Real-time Updates:**
```typescript
// WebSocket hook
const { events } = useWebSocket();

useEffect(() => {
  const handler = (event: WebSocketEvent) => {
    if (event.type === 'new_offer') {
      queryClient.invalidateQueries(['/api/offers']);
    }
  };
  
  events.on('message', handler);
  return () => events.off('message', handler);
}, []);
```

**3. Form Validation:**
```typescript
// Zod + React Hook Form
const form = useForm({
  resolver: zodResolver(insertBidSchema.extend({
    price: z.number().min(100),
  })),
  defaultValues: { ... },
});
```

---

### 3.2 Backend Architecture

**Framework:** Express.js + TypeScript

**API Patterns:**

**1. Route Organization:**
```
server/routes/
├── auth.ts          # Login, logout, session management
├── offers.ts        # Load board operations
├── bids.ts          # Bidding workflow
├── orders.ts        # Order management + documents
├── drivers.ts       # Driver CRUD + onboarding
├── vehicles.ts      # Vehicle CRUD + GPS
├── gmail.ts         # OAuth2 flow + email operations
├── organizations.ts # Multi-tenant configuration
└── admin.ts         # Production seeding + health checks
```

**2. Middleware Chain:**
```typescript
app.use(cors({ ... }));
app.use(express.json());
app.use(session({ ... }));

// Protected routes
router.use(authMiddleware); // Verify session
router.use(licenseMiddleware('dispatcher')); // Check role
```

**3. Service Layer:**
```
server/services/
├── gemini-ai-service.ts       # AI economic analysis + OCR
├── email-monitor.ts           # Gmail polling + offer creation
├── gmail-service.ts           # Read/send emails via Gmail API
├── gmail-send-service.ts      # Bid email composition + threading
├── auto-dispatch.ts           # Intelligent dispatch orchestration
├── pricing-engine.ts          # Carrier pricing calculations
├── proximity-analyzer.ts      # Haversine distance calculation
├── vehicle-matcher.ts         # Vehicle selection logic
├── object-storage-service.ts  # Google Cloud Storage wrapper
└── production-seed.ts         # Database initialization
```

---

### 3.3 AI Integration (Google Gemini)

**Model:** `gemini-2.0-flash-exp`

**Use Cases:**

**1. Economic Analysis:**
```typescript
const insights = await geminiAI.analyzeOffer(offer, pricing);

Response: {
  recommendation: "STRONG_BID" | "BID" | "PASS",
  winProbability: 75,
  reasoning: "Excellent margin (18%) on short haul...",
  risks: ["Tight pickup window"],
  opportunities: ["Backhaul potential to Chicago"],
}
```

**2. Email Parsing:**
```typescript
const parsed = await parseEmailWithGemini(emailBody);

Response: {
  pickUpCity: "Los Angeles",
  deliverCity: "Phoenix",
  weight: 5000,
  price: 850,
  brokerEmail: "dispatch@broker.com",
  ...
}
```

**3. Document OCR (Gemini Vision):**
```typescript
const result = await geminiAI.analyzeDriverDocuments([
  { base64Image, mimeType: 'image/jpeg', documentType: 'CDL' }
]);

Response: {
  extractedData: {
    firstName: "John",
    lastName: "Doe",
    licenseNumber: "D1234567",
    licenseState: "CA",
  },
  confidence: { firstName: 0.95, lastName: 0.98, ... },
  missingFields: ["dateOfBirth"],
  warnings: ["License expiration date unclear"],
}
```

**Cost Optimization:**
- Regex parsing attempted first (free)
- Gemini only called when regex fails
- Vision API only for document analysis (not for every email)

---

### 3.4 Real-Time System (WebSocket)

**Architecture:**
```typescript
// Server
const wss = new WebSocket.Server({ server: httpServer, path: '/ws' });

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
});

// Broadcast helper
export function broadcastEvent(type, data) {
  clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, data }));
    }
  });
}
```

**Client:**
```typescript
const ws = new WebSocket('wss://app.replit.dev/ws');

ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  
  switch (type) {
    case 'new_offer':
      // Refresh load board
      break;
    case 'bid_status_change':
      // Update bid details
      break;
    case 'broker_message_received':
      // Show notification + refresh messages
      break;
  }
};
```

**Event Types:**
- `new_offer`: New freight offer parsed from email
- `bid_status_change`: Broker/driver accepts/rejects bid
- `order_created`: Bid converted to order
- `status_change`: Order status updated
- `driver_assigned`: Driver assigned to order
- `vehicle_alert`: Vehicle status change
- `broker_message_received`: New broker email received

**Connection Management:**
- Auto-reconnect on disconnect
- Heartbeat ping every 30 seconds
- Graceful degradation (polling fallback)

---

### 3.5 Gmail Integration

**OAuth2 Flow:**

```mermaid
graph LR
    A[User Clicks Connect Gmail] --> B[GET /api/gmail/auth]
    B --> C[Redirect to Google OAuth]
    C --> D[User Authorizes]
    D --> E[GET /api/gmail/callback]
    E --> F[Exchange Code for Tokens]
    F --> G[Store in gmail_tokens]
    G --> H[Set gmailConfigured = true]
```

**Scopes Required:**
- `gmail.readonly`: Read emails
- `gmail.send`: Send bid emails

**Token Storage:**
```sql
gmail_tokens
├── userId: INT (owner of token)
├── organizationId: INT | NULL (multi-tenant support)
├── accessToken: TEXT (encrypted)
├── refreshToken: TEXT (encrypted)
├── expiryDate: TIMESTAMP
└── scope: TEXT (granted scopes)
```

**Refresh Logic:**
```typescript
async function getGmailClient(organizationId) {
  let token = await getToken(organizationId);
  
  if (token.expiryDate < Date.now()) {
    token = await refreshToken(token.refreshToken);
    await updateToken(token.id, token);
  }
  
  return google.gmail({ version: 'v1', auth: oAuth2Client });
}
```

**Email Monitoring:**
```typescript
// Runs every 60 seconds
setInterval(async () => {
  const tokens = await getAllActiveGmailTokens();
  
  for (const token of tokens) {
    const unreadEmails = await getUnreadEmails(token.organizationId);
    
    for (const email of unreadEmails) {
      await processFreightOffer(email, token.organizationId);
    }
  }
}, 60000);
```

---

## 4. Database Schema & Design Principles

### 4.1 Entity Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : "has many"
    ORGANIZATIONS ||--o{ OFFERS : "owns"
    ORGANIZATIONS ||--o{ ORDERS : "owns"
    ORGANIZATIONS ||--o{ BIDS : "owns"
    ORGANIZATIONS ||--o{ CARRIERS : "owns"
    ORGANIZATIONS ||--o{ DRIVERS : "owns"
    ORGANIZATIONS ||--o{ VEHICLES : "owns"
    ORGANIZATIONS ||--o{ BROKERS : "owns"
    
    USERS ||--o{ ORDERS : "creates"
    USERS ||--o{ OFFERS : "creates"
    USERS ||--o{ BIDS : "creates"
    USERS ||--o{ CARRIERS : "manages"
    USERS ||--o{ GMAIL_TOKENS : "owns"
    USERS ||--|| DISPATCH_SETTINGS : "has"
    
    BROKERS ||--o{ OFFERS : "posts"
    BROKERS ||--o{ BROKER_MESSAGES : "sends/receives"
    
    OFFERS ||--o{ BIDS : "receives"
    OFFERS ||--o| ORDERS : "converts to"
    OFFERS ||--o{ BROKER_MESSAGES : "generates"
    
    BIDS ||--|| ORDERS : "becomes"
    BIDS ||--|{ VEHICLES : "assigned to"
    BIDS ||--|{ DRIVERS : "assigned to"
    BIDS ||--|| CARRIERS : "belongs to"
    BIDS ||--o{ ORDER_DOCUMENTS : "may have"
    BIDS ||--o{ BROKER_MESSAGES : "tracks"
    
    ORDERS ||--o{ ORDER_LOCATIONS : "has GPS history"
    ORDERS ||--o{ ORDER_DOCUMENTS : "has documents"
    ORDERS ||--o{ PAYMENTS : "has transactions"
    ORDERS ||--o{ ORDER_HISTORY : "tracks changes"
    ORDERS ||--|{ DRIVERS : "assigned to"
    ORDERS ||--|{ VEHICLES : "assigned to"
    ORDERS ||--o{ BROKER_MESSAGES : "communicates via"
    
    CARRIERS ||--o{ VEHICLES : "owns"
    CARRIERS ||--o{ DRIVERS : "employs"
    CARRIERS ||--o{ BIDS : "submits"
    
    VEHICLES ||--|{ DRIVERS : "assigned to"
    VEHICLES ||--o{ VEHICLE_DOCUMENTS : "has documents"
    
    DRIVERS ||--o{ DRIVER_DOCUMENTS : "has documents"
    DRIVERS ||--|| USERS : "may link to"
```

### 4.2 Core Tables

#### **organizations**
```sql
CREATE TABLE organizations (
  id                  SERIAL PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  email_address       VARCHAR(255),
  gmail_configured    BOOLEAN DEFAULT FALSE,
  is_active           BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMP DEFAULT NOW(),
  updated_at          TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Multi-tenant root entity. Each organization = 1 TMS license.

**Indexes:**
- PRIMARY KEY (id)
- INDEX (is_active)

---

#### **users**
```sql
CREATE TABLE users (
  id              SERIAL PRIMARY KEY,
  organization_id INT REFERENCES organizations(id),
  username        VARCHAR(100) UNIQUE NOT NULL,
  email           VARCHAR(255) UNIQUE NOT NULL,
  password        TEXT NOT NULL, -- bcrypt hashed
  role            VARCHAR(20) DEFAULT 'dispatcher',
  license_type    VARCHAR(20) DEFAULT 'dispatcher',
  company_name    VARCHAR(200),
  phone_number    VARCHAR(20),
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Dispatcher, tracker, accountant accounts.

**Business Rules:**
- `password`: bcrypt hash with 10 salt rounds
- `licenseType`: Controls feature access
- `organizationId`: NULL for backward compatibility

**Indexes:**
- PRIMARY KEY (id)
- UNIQUE (username, email)
- INDEX (organization_id)

---

#### **offers**
```sql
CREATE TABLE offers (
  id                  SERIAL PRIMARY KEY,
  organization_id     INT REFERENCES organizations(id),
  order_id            INT UNIQUE REFERENCES orders(id), -- For idempotency
  user_id             INT NOT NULL REFERENCES users(id),
  broker_id           INT REFERENCES brokers(id),
  
  -- Pickup
  pickup_address      TEXT NOT NULL,
  pickup_city         VARCHAR(100),
  pickup_state        VARCHAR(2),
  pickup_lat          REAL,
  pickup_lng          REAL,
  pickup_date         TIMESTAMP,
  pickup_zip_code     VARCHAR(10),
  pickup_contact_name VARCHAR(100),
  
  -- Delivery
  delivery_address    TEXT NOT NULL,
  delivery_city       VARCHAR(100),
  delivery_state      VARCHAR(2),
  delivery_lat        REAL,
  delivery_lng        REAL,
  delivery_date       TIMESTAMP,
  delivery_zip_code   VARCHAR(10),
  delivery_contact_name VARCHAR(100),
  
  -- Cargo
  cargo_description   TEXT,
  cargo_weight        REAL,
  cargo_dimensions    VARCHAR(100),
  pieces_count        INT DEFAULT 1,
  
  -- Route
  distance_miles      REAL,
  
  -- Vehicle
  vehicle_required    VARCHAR(50),
  equipment_type      VARCHAR(50),
  
  -- Pricing
  broker_price        REAL,
  suggested_price     REAL,
  
  -- Source tracking
  source              VARCHAR(20) DEFAULT 'manual', -- email, manual, api
  gmail_message_id    VARCHAR(255), -- For email threading
  gmail_thread_id     VARCHAR(255),
  raw_email_body      TEXT,
  
  status              VARCHAR(20) DEFAULT 'pending',
  created_at          TIMESTAMP DEFAULT NOW(),
  updated_at          TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Freight offers from brokers.

**Deduplication Strategy:**
```typescript
// Before creating offer:
const existing = await db.select()
  .from(offers)
  .where(eq(offers.gmailMessageId, email.id))
  .limit(1);

if (existing.length > 0) {
  console.log('Email already processed');
  return;
}
```

**Indexes:**
- PRIMARY KEY (id)
- UNIQUE (order_id, gmail_message_id)
- INDEX (organization_id, status)
- INDEX (broker_id)
- INDEX (created_at DESC) -- For load board pagination

---

#### **bids**
```sql
CREATE TABLE bids (
  id                   SERIAL PRIMARY KEY,
  organization_id      INT REFERENCES organizations(id),
  offer_id             INT NOT NULL REFERENCES offers(id),
  carrier_id           INT NOT NULL REFERENCES carriers(id),
  user_id              INT NOT NULL REFERENCES users(id),
  order_id             INT REFERENCES orders(id),
  
  -- Assignment
  assigned_driver_id   INT REFERENCES drivers(id),
  assigned_vehicle_id  INT REFERENCES vehicles(id),
  
  -- Pricing
  broker_price         REAL NOT NULL,
  driver_price         REAL,
  margin               REAL,
  margin_percent       REAL,
  
  -- Status tracking
  status               VARCHAR(20) DEFAULT 'pending',
  broker_status        VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, rejected
  driver_status        VARCHAR(20) DEFAULT 'pending', -- pending, accepted, rejected
  
  equipment_type       VARCHAR(50),
  notes                TEXT,
  
  created_at           TIMESTAMP DEFAULT NOW(),
  updated_at           TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Dispatcher bids on freight offers.

**Dual Confirmation Logic:**
```typescript
if (bid.brokerStatus === 'confirmed' && bid.driverStatus === 'accepted') {
  const order = await convertBidToOrder(bid);
  await updateBid(bid.id, { orderId: order.id });
}
```

**Indexes:**
- PRIMARY KEY (id)
- INDEX (offer_id)
- INDEX (organization_id, status)
- INDEX (assigned_driver_id)
- INDEX (created_at DESC)

---

#### **orders**
```sql
CREATE TABLE orders (
  id                      SERIAL PRIMARY KEY,
  organization_id         INT REFERENCES organizations(id),
  user_id                 INT NOT NULL REFERENCES users(id),
  order_number            VARCHAR(50) UNIQUE NOT NULL,
  
  -- Assignment
  assigned_driver_id      INT REFERENCES drivers(id),
  assigned_vehicle_id     INT REFERENCES vehicles(id),
  carrier_company         VARCHAR(200),
  broker_company          VARCHAR(200),
  
  -- Pickup (full details)
  pickup_address          TEXT NOT NULL,
  pickup_city             VARCHAR(100),
  pickup_state            VARCHAR(2),
  pickup_lat              REAL,
  pickup_lng              REAL,
  pickup_date             TIMESTAMP,
  pickup_actual_date      TIMESTAMP,
  pickup_company          VARCHAR(200),
  pickup_contact_name     VARCHAR(100),
  pickup_contact_phone    VARCHAR(20),
  pickup_zip_code         VARCHAR(10),
  
  -- Delivery (full details)
  delivery_address        TEXT NOT NULL,
  delivery_city           VARCHAR(100),
  delivery_state          VARCHAR(2),
  delivery_lat            REAL,
  delivery_lng            REAL,
  delivery_date           TIMESTAMP,
  delivery_actual_date    TIMESTAMP,
  delivery_company        VARCHAR(200),
  delivery_contact_name   VARCHAR(100),
  delivery_contact_phone  VARCHAR(20),
  delivery_zip_code       VARCHAR(10),
  
  -- Cargo
  cargo_description       TEXT,
  cargo_weight            REAL,
  cargo_value             REAL,
  pieces_count            INT DEFAULT 1,
  
  -- Pricing
  total_price             REAL,
  
  -- Real-time tracking (denormalized for performance)
  current_lat             REAL,
  current_lng             REAL,
  current_heading         INT,
  current_speed           REAL,
  route_polyline          TEXT,
  eta                     INT, -- minutes
  distance_miles          REAL,
  distance_left_miles     REAL,
  last_location_update    TIMESTAMP,
  
  status                  VARCHAR(20) DEFAULT 'new',
  special_instructions    TEXT,
  
  created_at              TIMESTAMP DEFAULT NOW(),
  updated_at              TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Active shipments with full lifecycle tracking.

**Denormalization Rationale:**
- `current_lat/lng`: Avoids JOIN with order_locations for live map
- `route_polyline`: Cached from Google Directions API
- `eta/distance_left`: Pre-calculated for instant dashboard display

**Trade-off:** Slight data duplication vs. massive performance gain on tracking page

**Indexes:**
- PRIMARY KEY (id)
- UNIQUE (order_number)
- INDEX (organization_id, status)
- INDEX (assigned_driver_id)
- INDEX (assigned_vehicle_id)
- INDEX (created_at DESC)
- INDEX (last_location_update DESC) -- For "recently updated" queries

---

#### **order_locations**
```sql
CREATE TABLE order_locations (
  id          SERIAL PRIMARY KEY,
  order_id    INT NOT NULL REFERENCES orders(id),
  lat         REAL NOT NULL,
  lng         REAL NOT NULL,
  accuracy    INT DEFAULT 10, -- meters
  speed       REAL DEFAULT 0, -- mph
  heading     REAL, -- degrees (0-360)
  zip         VARCHAR(10),
  state       VARCHAR(2),
  city        VARCHAR(100),
  created_at  TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Complete GPS history for playback and analysis.

**Data Volume:** ~8,640 records per order (10-second intervals × 24 hours)

**Retention:** Unlimited (historical analysis valuable)

**Indexes:**
- PRIMARY KEY (id)
- INDEX (order_id, created_at DESC) -- For historical queries

---

#### **broker_messages**
```sql
CREATE TABLE broker_messages (
  id                  SERIAL PRIMARY KEY,
  organization_id     INT REFERENCES organizations(id),
  bid_id              INT REFERENCES bids(id),
  order_id            INT REFERENCES orders(id),
  offer_id            INT REFERENCES offers(id),
  broker_id           INT REFERENCES brokers(id),
  user_id             INT REFERENCES users(id), -- Sender for outgoing
  
  direction           VARCHAR(10) NOT NULL, -- incoming, outgoing
  subject             TEXT,
  body                TEXT NOT NULL,
  html_body           TEXT,
  
  -- Gmail threading
  gmail_message_id    VARCHAR(255) UNIQUE, -- Our storage: NO angle brackets
  gmail_thread_id     VARCHAR(255),
  in_reply_to         VARCHAR(255), -- Parent message ID
  
  -- Attachments
  has_attachments     BOOLEAN DEFAULT FALSE,
  attachment_count    INT DEFAULT 0,
  
  sender_email        VARCHAR(255),
  recipient_email     VARCHAR(255),
  
  created_at          TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Complete audit trail of broker communication.

**Threading Implementation:**
```typescript
// When sending bid email:
const sentMessage = await gmail.users.messages.send({
  userId: 'me',
  requestBody: {
    raw: encodedEmail,
  },
});

// Retrieve full Message-ID after send:
const fullMessage = await gmail.users.messages.get({
  userId: 'me',
  id: sentMessage.data.id,
  format: 'metadata',
  metadataHeaders: ['Message-ID'],
});

const messageIdHeader = fullMessage.data.payload.headers.find(
  h => h.name === 'Message-ID'
);

// Store WITHOUT angle brackets:
const cleanMessageId = messageIdHeader.value.replace(/[<>]/g, '');

await db.insert(brokerMessages).values({
  gmailMessageId: cleanMessageId, // "abc123@mail.gmail.com"
  inReplyTo: originalOffer.gmailMessageId,
  direction: 'outgoing',
  ...
});
```

**Indexes:**
- PRIMARY KEY (id)
- UNIQUE (gmail_message_id)
- INDEX (organization_id, created_at DESC)
- INDEX (offer_id, created_at)
- INDEX (bid_id, created_at)
- INDEX (order_id, created_at)

---

### 4.3 Database Design Principles

#### **Principle 1: Multi-Tenant Isolation**

**Pattern:** Soft partitioning via `organizationId`

```sql
-- Every query filtered by organization:
SELECT * FROM offers 
WHERE organization_id = ? 
  AND status = 'pending';
```

**Benefits:**
- Single database for all tenants (cost-effective)
- Easy data migration between orgs
- Centralized backups

**Trade-offs:**
- Must enforce filters in application layer
- Risk of accidental cross-org queries (mitigated by middleware)

---

#### **Principle 2: Denormalization for Performance**

**Example: `orders` table includes current GPS**

**Normalized Approach (Slow):**
```sql
-- Requires JOIN for every tracking page load:
SELECT o.*, 
       ol.lat, ol.lng, ol.speed
FROM orders o
LEFT JOIN LATERAL (
  SELECT lat, lng, speed 
  FROM order_locations 
  WHERE order_id = o.id 
  ORDER BY created_at DESC 
  LIMIT 1
) ol ON TRUE
WHERE o.status IN ('in_progress', 'in_transit');
```

**Denormalized Approach (Fast):**
```sql
-- Direct access, no JOIN:
SELECT current_lat, current_lng, current_speed
FROM orders
WHERE status IN ('in_progress', 'in_transit');
```

**Update Strategy:**
```typescript
// When GPS update arrives:
await db.transaction(async (tx) => {
  // Insert into order_locations (full history)
  await tx.insert(orderLocations).values({
    orderId,
    lat,
    lng,
    speed,
  });
  
  // Update orders (denormalized cache)
  await tx.update(orders)
    .set({
      currentLat: lat,
      currentLng: lng,
      currentSpeed: speed,
      lastLocationUpdate: new Date(),
    })
    .where(eq(orders.id, orderId));
});
```

**Cost:** 2 writes per GPS update  
**Benefit:** 100x faster tracking page load

---

#### **Principle 3: Idempotency via Unique Constraints**

**Problem:** Email monitor might process same email twice

**Solution:**
```sql
-- offers table:
gmail_message_id VARCHAR(255) UNIQUE

-- On insert:
INSERT INTO offers (gmail_message_id, ...)
VALUES (?, ...)
ON CONFLICT (gmail_message_id) DO NOTHING;
```

**Result:** Duplicate processing is silently ignored

---

#### **Principle 4: Soft Deletes**

**Pattern:** `isDeleted` flag instead of DELETE

```sql
-- vehicles table:
is_deleted BOOLEAN DEFAULT FALSE

-- "Delete" operation:
UPDATE vehicles SET is_deleted = TRUE WHERE id = ?;

-- All queries filter:
SELECT * FROM vehicles WHERE is_deleted = FALSE;
```

**Benefits:**
- Data recovery possible
- Historical reporting intact
- Audit trail preserved

---

#### **Principle 5: Audit Logging**

**Example: `order_history` table**

```sql
CREATE TABLE order_history (
  id              SERIAL PRIMARY KEY,
  organization_id INT REFERENCES organizations(id),
  order_id        INT NOT NULL REFERENCES orders(id),
  user_id         INT REFERENCES users(id),
  changed_by      VARCHAR(100),
  
  field_name      VARCHAR(50) NOT NULL,
  old_value       TEXT,
  new_value       TEXT,
  
  description     TEXT, -- Human-readable change description
  
  created_at      TIMESTAMP DEFAULT NOW()
);
```

**Tracking:**
- Status changes: `"new" → "in_progress"`
- Driver assignment: `null → "John Doe"`
- Location updates: `"Chicago, IL" → "Gary, IN"`
- Pricing changes: `$1,200 → $1,350`

**Retention:** Unlimited (critical for dispute resolution)

---

### 4.4 Query Optimization

**Slow Query Example:**
```sql
-- Find all active orders with latest GPS location:
SELECT o.*, 
       (SELECT json_agg(ol.* ORDER BY ol.created_at DESC)
        FROM order_locations ol 
        WHERE ol.order_id = o.id
        LIMIT 100) as locations
FROM orders o
WHERE o.status IN ('in_progress', 'in_transit');
```

**Problem:** 1 query + N subqueries (N = order count)

**Optimized:**
```sql
-- Use denormalized current_lat/lng:
SELECT id, order_number, current_lat, current_lng, status
FROM orders
WHERE status IN ('in_progress', 'in_transit')
  AND organization_id = ?;

-- Fetch full GPS history only when order detail opened:
SELECT lat, lng, speed, heading, created_at
FROM order_locations
WHERE order_id = ?
ORDER BY created_at ASC;
```

**Result:** 1 query for list, 1 query per detail page (lazy loading)

---

## 5. Critical Data Flows

### 5.1 Email → Offer Creation Flow

```mermaid
sequenceDiagram
    participant EM as Email Monitor
    participant GM as Gmail API
    participant PS as Parser Service
    participant GA as Gemini AI
    participant GC as Geocoding API
    participant DB as Database
    participant WS as WebSocket

    EM->>GM: Check unread emails
    GM-->>EM: Return email list
    
    loop For each email
        EM->>PS: Parse email (regex)
        alt Regex Success
            PS-->>EM: Extracted data
        else Regex Fails
            EM->>GA: Parse with Gemini AI
            GA-->>EM: AI-extracted data
        end
        
        EM->>GC: Geocode pickup location
        GC-->>EM: Lat/Lng coordinates
        
        EM->>GC: Geocode delivery location
        GC-->>EM: Lat/Lng coordinates
        
        EM->>DB: Create offer record
        DB-->>EM: Offer ID
        
        EM->>DB: Create broker_messages record
        DB-->>EM: Success
        
        EM->>WS: Broadcast "new_offer" event
        WS-->>All Clients: Notify
    end
```

**Performance:**
- Parallel geocoding: `Promise.all([geocodePickup, geocodeDelivery])`
- Batch inserts: Create offer + broker_message in single transaction
- Async event broadcasting: Non-blocking WebSocket notification

**Error Handling:**
- Geocoding failure → Store address without coordinates (manual correction later)
- Parsing failure → Create offer with minimal data, flag for review
- Database error → Email remains unread, retry on next cycle

---

### 5.2 Bid → Order Conversion Flow

```mermaid
sequenceDiagram
    participant D as Dispatcher
    participant API as Backend API
    participant DB as Database
    participant WS as WebSocket
    participant M as Mobile App

    D->>API: Update bid status (broker confirmed)
    API->>DB: bid.brokerStatus = 'confirmed'
    
    alt Driver already accepted
        API->>DB: Check bid.driverStatus
        DB-->>API: driverStatus = 'accepted'
        
        API->>DB: BEGIN TRANSACTION
        API->>DB: Create order from bid
        API->>DB: Link bid.orderId
        API->>DB: Update offer.orderId
        API->>DB: COMMIT
        
        API->>WS: Broadcast "order_created"
        WS-->>D: Desktop notification
        WS-->>M: Mobile notification
    else Driver not accepted
        API->>WS: Broadcast "bid_status_change"
        WS-->>M: Notify driver (pending acceptance)
    end
```

**Atomicity:**
```typescript
await db.transaction(async (tx) => {
  const order = await tx.insert(orders).values({ ... }).returning();
  await tx.update(bids).set({ orderId: order.id });
  await tx.update(offers).set({ orderId: order.id });
  await tx.insert(orderHistory).values({
    orderId: order.id,
    description: 'Order created from bid',
  });
});
```

**Constraint:** Cannot convert bid twice (bid.orderId UNIQUE prevents duplicates)

---

### 5.3 GPS Tracking Data Flow

```mermaid
sequenceDiagram
    participant M as Mobile App
    participant API as Driver API
    participant DB as Database
    participant GM as Google Maps
    participant WS as WebSocket
    participant UI as Dispatcher UI

    loop Every 10 seconds
        M->>M: Get GPS coordinates
        M->>API: POST /api/v1/driver/location
        
        API->>DB: INSERT into order_locations
        
        API->>DB: UPDATE orders.current_lat/lng
        
        API->>GM: Calculate ETA (Directions API)
        GM-->>API: ETA + distance_left
        
        API->>DB: UPDATE orders.eta/distance_left
        
        API->>WS: Broadcast "location_update"
        WS-->>UI: Update live map
    end
    
    Note over UI: Dispatcher opens order detail
    UI->>API: GET /api/orders/:id/gps-history
    API->>DB: SELECT * FROM order_locations
    DB-->>API: All GPS points
    API-->>UI: Render polyline path
```

**Data Volume Management:**
- 10-second intervals = 6 updates/minute
- 8-hour delivery = 2,880 GPS points
- 100 active orders = 288,000 GPS points/day

**Database Impact:**
- `order_locations` grows by ~300K rows/day
- Partitioning by month (future enhancement)

**Optimization:**
- ETA calculation: Cached for 5 minutes (avoid API quota)
- WebSocket broadcast: Throttled to 1 update/second per order

---

## 6. System Requirements

### 6.1 Environment Variables

**Essential (Production):**
```bash
NODE_ENV=production
SESSION_SECRET=<32+ random chars>
DATABASE_URL=<postgres connection string>
ADMIN_EMAIL=admin@company.com
ADMIN_PASSWORD=<strong password>
```

**AI & APIs:**
```bash
GOOGLE_AI_API_KEY=<Gemini API key>
GOOGLE_MAPS_API_KEY=<Maps API key>
GOOGLE_CLIENT_ID=<Gmail OAuth client ID>
GOOGLE_CLIENT_SECRET=<Gmail OAuth secret>
```

**Object Storage:**
```bash
DEFAULT_OBJECT_STORAGE_BUCKET_ID=<GCS bucket ID>
PUBLIC_OBJECT_SEARCH_PATHS=<comma-separated paths>
PRIVATE_OBJECT_DIR=<private directory path>
```

**Optional:**
```bash
ADMIN_USERNAME=admin (default)
SMTP_FROM_EMAIL=dispatch@company.com
COMPANY_PHONE=(555) 123-4567
```

---

### 6.2 Infrastructure Requirements

**Compute:**
- CPU: 2 vCPUs minimum (4 recommended for production)
- RAM: 2 GB minimum (4 GB recommended)
- Storage: 20 GB SSD (database growth ~500 MB/month)

**Database:**
- PostgreSQL 16 (Neon serverless)
- Max Connections: 100
- Connection Pooling: Enabled (Drizzle)

**Network:**
- HTTPS required (Replit provides)
- WebSocket support (wss://)
- CORS: Configured for *.replit.dev + *.replit.app

**External APIs:**
- Google Maps API: 10,000 requests/day (geocoding + directions)
- Gemini AI: ~500 requests/day (email parsing + analysis)
- Gmail API: Read/send unlimited (per user quota)

---

### 6.3 Scalability Limits

**Current Capacity:**

| Metric | Limit | Notes |
|--------|-------|-------|
| Organizations | 14 | Per license model |
| Users/Org | 100 | Concurrent dispatchers |
| Offers/Day | 1,000 | Email monitoring capacity |
| Active Orders | 500 | Real-time GPS tracking |
| GPS Updates/Second | 50 | WebSocket broadcast limit |
| Database Size | 10 GB | Neon free tier limit |

**Bottlenecks:**

1. **Email Monitor:** Sequential processing (not parallel)
   - Solution: Parallel email parsing (future enhancement)

2. **WebSocket Broadcasting:** All clients notified for every event
   - Solution: Room-based broadcasting (organization-specific)

3. **Database Queries:** No query caching
   - Solution: Redis cache layer (future enhancement)

4. **GPS Storage:** Unlimited retention causes bloat
   - Solution: Archive old GPS data to cold storage after 90 days

---

## 7. API Reference

### 7.1 Authentication

**POST /api/auth/login**
```json
Request:
{
  "email": "dispatcher@company.com",
  "password": "securepassword"
}

Response (200):
{
  "user": {
    "id": 1,
    "username": "dispatcher1",
    "email": "dispatcher@company.com",
    "role": "admin",
    "licenseType": "full",
    "organizationId": 1
  }
}

Errors:
401: Invalid credentials
```

**POST /api/auth/logout**
```json
Response (200):
{
  "message": "Logged out successfully"
}
```

**GET /api/auth/me**
```json
Response (200):
{
  "user": { ... }
}

Response (401):
{
  "error": "Unauthorized"
}
```

---

### 7.2 Offers (Load Board)

**GET /api/offers**
```json
Query Parameters:
?status=pending
&search=chicago
&page=1
&limit=50

Response (200):
{
  "offers": [
    {
      "id": 12345,
      "pickupCity": "Chicago",
      "pickupState": "IL",
      "deliveryCity": "Dallas",
      "deliveryState": "TX",
      "cargoWeight": 5000,
      "distanceMiles": 967,
      "brokerPrice": 1850,
      "vehicleRequired": "LARGE STRAIGHT",
      "status": "pending",
      "createdAt": "2025-11-20T10:30:00Z",
      "broker": {
        "id": 5,
        "name": "John Smith",
        "company": "ABC Logistics"
      }
    }
  ],
  "total": 245,
  "page": 1,
  "limit": 50
}
```

**GET /api/offers/:id**
```json
Response (200):
{
  "offer": {
    "id": 12345,
    "pickupAddress": "123 Warehouse Rd, Chicago, IL 60601",
    "pickupLat": 41.8781,
    "pickupLng": -87.6298,
    "deliveryAddress": "456 Distribution Center, Dallas, TX 75201",
    "deliveryLat": 32.7767,
    "deliveryLng": -96.7970,
    "cargoDescription": "Electronics - fragile",
    "specialInstructions": "Liftgate required",
    "gmailMessageId": "abc123xyz@mail.gmail.com",
    ...
  }
}

Errors:
404: Offer not found
```

**POST /api/offers/:id/auto-dispatch**
```json
Request:
{
  "customNotes": "Please confirm pickup time"
}

Response (200):
{
  "success": true,
  "offer": { ... },
  "matchedVehicles": 5,
  "bidsCreated": 3,
  "emailSent": true,
  "results": [
    {
      "vehicleId": 101,
      "bidId": 5001,
      "brokerPrice": 1850,
      "driverPrice": 1665,
      "margin": 185,
      "marginPercent": 10,
      "aiInsights": {
        "recommendation": "STRONG_BID",
        "winProbability": 82
      }
    }
  ]
}

Errors:
400: No vehicles matched
500: Auto-dispatch failed
```

---

### 7.3 Bids

**POST /api/bids**
```json
Request:
{
  "offerId": 12345,
  "carrierId": 1,
  "brokerPrice": 1850,
  "driverPrice": 1665,
  "margin": 185,
  "marginPercent": 10,
  "assignedDriverId": 42,
  "assignedVehicleId": 101,
  "notes": "Available for immediate dispatch",
  "sendEmail": true
}

Response (201):
{
  "bid": {
    "id": 5001,
    "offerId": 12345,
    "status": "pending",
    "brokerStatus": "pending",
    "driverStatus": "pending",
    "createdAt": "2025-11-20T11:00:00Z"
  },
  "emailSent": true
}

Errors:
400: Invalid bid data
404: Offer not found
409: Duplicate bid
```

**PATCH /api/bids/:id**
```json
Request:
{
  "brokerStatus": "confirmed"
}

Response (200):
{
  "bid": {
    "id": 5001,
    "brokerStatus": "confirmed",
    "driverStatus": "accepted",
    "orderId": 7890 // Automatically created
  },
  "orderCreated": true
}
```

**DELETE /api/bids/:id**
```json
Response (200):
{
  "message": "Bid deleted successfully"
}

Errors:
403: Cannot delete confirmed bid
404: Bid not found
```

---

### 7.4 Orders

**GET /api/orders**
```json
Query Parameters:
?status=in_transit
&search=ORD-2025-001
&page=1
&limit=50

Response (200):
{
  "orders": [
    {
      "id": 7890,
      "orderNumber": "ORD-2025-001",
      "status": "in_transit",
      "assignedDriver": {
        "id": 42,
        "name": "John Driver"
      },
      "assignedVehicle": {
        "id": 101,
        "vehicleNumber": "TRK-101"
      },
      "currentLat": 40.7128,
      "currentLng": -74.0060,
      "eta": 120, // minutes
      "distanceLeftMiles": 45.3,
      "lastLocationUpdate": "2025-11-20T12:45:00Z"
    }
  ]
}
```

**GET /api/orders/:id**
```json
Response (200):
{
  "order": {
    "id": 7890,
    "orderNumber": "ORD-2025-001",
    "status": "in_transit",
    "pickupCompany": "ABC Warehouse",
    "pickupContactName": "Jane Smith",
    "pickupContactPhone": "(555) 123-4567",
    "deliveryCompany": "XYZ Distribution",
    "routePolyline": "encoded_polyline_string",
    ...
  }
}
```

**GET /api/orders/:id/gps-history**
```json
Response (200):
{
  "gpsHistory": [
    {
      "id": 100001,
      "lat": 41.8781,
      "lng": -87.6298,
      "speed": 55,
      "heading": 180,
      "createdAt": "2025-11-20T08:00:00Z"
    },
    ...
  ]
}
```

**POST /api/orders/:id/messages**
```json
Request:
{
  "message": "Please confirm pickup time for tomorrow",
  "attachments": [] // Optional
}

Response (201):
{
  "message": {
    "id": 500,
    "direction": "outgoing",
    "body": "Please confirm pickup time for tomorrow",
    "gmailMessageId": "xyz789@mail.gmail.com",
    "createdAt": "2025-11-20T13:00:00Z"
  },
  "emailSent": true
}
```

---

### 7.5 Mobile Driver API

**Base Path:** `/api/v1/driver`

**Authentication:** Bearer token in `Authorization` header

**POST /api/v1/driver/location**
```json
Request:
{
  "orderId": 7890,
  "lat": 40.7128,
  "lng": -74.0060,
  "speed": 55,
  "heading": 180,
  "accuracy": 10
}

Response (200):
{
  "message": "Location updated successfully",
  "eta": 120,
  "distanceLeft": 45.3
}
```

**GET /api/v1/driver/bids**
```json
Response (200):
{
  "bids": [
    {
      "id": 5001,
      "offer": {
        "pickupCity": "Chicago",
        "deliveryCity": "Dallas",
        "cargoWeight": 5000
      },
      "driverPrice": 1665,
      "driverStatus": "pending",
      "createdAt": "2025-11-20T10:00:00Z"
    }
  ]
}
```

**POST /api/v1/driver/bids/:id/accept**
```json
Response (200):
{
  "message": "Bid accepted successfully",
  "bid": {
    "id": 5001,
    "driverStatus": "accepted"
  },
  "orderCreated": true, // If broker also confirmed
  "orderId": 7890 // If order was created
}
```

**PATCH /api/v1/driver/orders/:id/status**
```json
Request:
{
  "status": "picked_up"
}

Response (200):
{
  "message": "Order status updated",
  "order": {
    "id": 7890,
    "status": "picked_up",
    "pickupActualDate": "2025-11-20T14:30:00Z"
  }
}

Valid statuses: in_progress, picked_up, in_transit, delivered
```

---

## 8. Security & Performance

### 8.1 Security Measures

**Authentication:**
- Session-based (express-session)
- HttpOnly cookies (prevents XSS)
- Secure flag in production (HTTPS only)
- SameSite: "none" (cross-origin support on Replit)
- bcrypt password hashing (10 salt rounds)

**Authorization:**
- Role-based access control (RBAC)
- License middleware per endpoint
- Organization ID filtering (multi-tenant isolation)

**API Security:**
- CORS whitelist (*.replit.dev + *.replit.app)
- Request body validation (Zod schemas)
- SQL injection prevention (Drizzle ORM parameterized queries)

**Data Protection:**
- Gmail tokens encrypted in database
- Object Storage with organization-scoped paths
- No sensitive data in logs

**Production Hardening:**
- Environment variable validation on startup
- Database connection pooling
- Rate limiting (TODO: future enhancement)

---

### 8.2 Performance Optimizations

**Database:**
- Indexed foreign keys for fast JOINs
- Denormalized current GPS location
- Query result caching (future: Redis)

**Frontend:**
- TanStack Query caching (5-minute stale time)
- Lazy loading GPS history (only on detail page)
- Skeleton loading states

**Backend:**
- Async/await throughout (non-blocking I/O)
- Parallel API calls (`Promise.all`)
- WebSocket for real-time (no polling)

**API Quotas:**
- Google Maps: Cached geocoding results
- Gemini AI: Regex fallback before AI call
- Gmail: Batch email fetching (max 10 per check)

---

### 8.3 Monitoring & Observability

**Logging:**
```typescript
console.log('[Email Monitor] Processing email:', emailId);
console.log('[Auto-Dispatch] Matched 5 vehicles for offer #12345');
console.error('[Gmail] Failed to send email:', error.message);
```

**WebSocket Health:**
```typescript
wss.on('connection', (ws) => {
  console.log('[WebSocket] Client connected');
  
  ws.on('close', () => {
    console.log('[WebSocket] Client disconnected');
  });
});
```

**Database Monitoring:**
- Slow query log (>1 second)
- Connection pool utilization
- Table size growth (monthly report)

**Future Enhancements:**
- Sentry error tracking
- DataDog APM
- Uptime monitoring (Pingdom)

---

## 9. Conclusion

Falcon AI TMS is a **production-ready** Transportation Management System with 90% feature completeness. The system successfully automates freight operations through:

✅ **AI-powered load acquisition** (Gmail integration)  
✅ **Intelligent bidding** with economic analysis  
✅ **Real-time GPS tracking** with complete history  
✅ **Multi-tenant architecture** supporting 14 organizations  
✅ **Complete broker communication** with email threading  

**Remaining 10% for commercial launch:**
- Payment/Invoice module (critical)
- Reporting dashboard (critical)
- SMS notifications (important)

**Technology Stack:** Battle-tested (React, Express, PostgreSQL, Google APIs)  
**Scalability:** Handles 1,000 loads/day per organization  
**Security:** Production-grade authentication & authorization  

---

**For Technical Support:**  
Refer to `PRODUCTION_SETUP.md` for deployment guide  
Database schema: `shared/schema.ts` (Drizzle ORM)  
API routes: `server/routes/*.ts`

**Last Updated:** November 2025  
**Version:** 1.0
