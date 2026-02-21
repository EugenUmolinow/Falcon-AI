# Falcon AI TMS - System Architecture

## Overview

Falcon AI TMS is a full-stack Transportation Management System built with modern web technologies, designed for the American logistics market. The system provides comprehensive freight management, AI-powered automation, real-time GPS tracking, and intelligent dispatch capabilities.

## Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **UI Library**: Joy UI (MUI v5) + Radix UI primitives
- **Styling**: Tailwind CSS + Emotion (CSS-in-JS)
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack Query v5 (server state)
- **Build Tool**: Vite 5
- **Forms**: React Hook Form + Zod validation

### Backend
- **Runtime**: Node.js 20
- **Framework**: Express.js 4
- **Language**: TypeScript 5.6
- **Build**: esbuild (production bundling)
- **Execution**: tsx (development)

### Database
- **DBMS**: PostgreSQL 16 (Neon-backed)
- **ORM**: Drizzle ORM
- **Session Store**: connect-pg-simple (PostgreSQL)
- **Migrations**: Drizzle Kit (schema push)

### Real-time
- **WebSocket**: ws library
- **Events**: Custom event broadcasting system
- **Updates**: Bid status, GPS locations, system events

### External Services
- **AI**: Google Gemini AI (document analysis, NLP)
- **Maps**: Google Maps API (geocoding, directions, visualization)
- **Email**: Gmail API (OAuth2-based email monitoring)
- **Storage**: Google Cloud Storage (documents, assets)
- **Notifications**: SendGrid (optional, email alerts)

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Browser    │  │ Mobile Driver│  │  AI Sidebar  │          │
│  │   (React)    │  │    App       │  │   (Gemini)   │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                  │                  │                   │
│         └──────────────────┴──────────────────┘                   │
│                            │                                       │
└────────────────────────────┼───────────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   Nginx/CDN     │
                    │  Reverse Proxy  │
                    └────────┬────────┘
                             │
┌────────────────────────────┼───────────────────────────────────────┐
│                     APPLICATION LAYER                              │
│         ┌────────────────────┴────────────────────┐               │
│         │                                          │               │
│   ┌─────▼─────┐                            ┌──────▼──────┐       │
│   │   Vite    │                            │   Express   │       │
│   │  Server   │                            │   Server    │       │
│   │ (Static)  │                            │   (API)     │       │
│   └───────────┘                            └──────┬──────┘       │
│                                                    │               │
│         ┌──────────────────────────────────────────┼─────────┐   │
│         │              │              │            │         │   │
│    ┌────▼────┐    ┌───▼───┐    ┌────▼────┐  ┌───▼────┐ ┌──▼──┐│
│    │ REST API│    │JSONRPC│    │WebSocket│  │  Auth  │ │Vite │││
│    │ Routes  │    │  API  │    │  Server │  │Session │ │Serve│││
│    └────┬────┘    └───┬───┘    └────┬────┘  └───┬────┘ └─────┘│
│         │              │              │           │              │
└─────────┼──────────────┼──────────────┼───────────┼──────────────┘
          │              │              │           │
┌─────────┼──────────────┼──────────────┼───────────┼──────────────┐
│                   SERVICE LAYER                                   │
│  ┌──────▼──────┐ ┌────▼─────┐ ┌──────▼──────┐ ┌─▼───────────┐  │
│  │Gemini AI    │ │Geocoding │ │Email Parser │ │Auto-Dispatch│  │
│  │Service      │ │Service   │ │Service      │ │Service      │  │
│  └─────────────┘ └──────────┘ └─────────────┘ └─────────────┘  │
│  ┌─────────────┐ ┌──────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │Pricing      │ │Route Dist│ │Email Service│ │Object Store │  │
│  │Service      │ │Service   │ │(SendGrid)   │ │Service (GCS)│  │
│  └─────────────┘ └──────────┘ └─────────────┘ └─────────────┘  │
│  ┌─────────────┐ ┌──────────┐ ┌─────────────┐                   │
│  │Gmail Client │ │Event     │ │Economic     │                   │
│  │(OAuth2)     │ │Simulator │ │Calculator   │                   │
│  └─────────────┘ └──────────┘ └─────────────┘                   │
└───────────────────────────────┬───────────────────────────────────┘
                                │
┌───────────────────────────────┼───────────────────────────────────┐
│                      DATA LAYER                                   │
│                         ┌─────▼─────┐                             │
│                         │  Drizzle  │                             │
│                         │    ORM    │                             │
│                         └─────┬─────┘                             │
│                               │                                   │
│                    ┌──────────▼──────────┐                        │
│                    │   PostgreSQL 16     │                        │
│                    │   (Neon-backed)     │                        │
│                    └──────────┬──────────┘                        │
│                               │                                   │
│   ┌───────────────────────────┴────────────────────────┐         │
│   │  Tables: users, orders, offers, brokers, bids,     │         │
│   │  carriers, vehicles, drivers, events, tracking,    │         │
│   │  gmail_tokens, dispatch_settings, onboarding, docs │         │
│   └─────────────────────────────────────────────────────┘         │
└───────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Google Maps  │  │ Gemini AI    │  │ Gmail API    │            │
│  │ API          │  │ (Vision/Text)│  │ (OAuth2)     │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Google Cloud │  │ SendGrid     │  │ VCB.us API   │            │
│  │ Storage      │  │ (Email)      │  │ (GPS Data)   │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
└───────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. User Authentication Flow
```
Browser → POST /api/auth/login → Express Session Middleware
   ↓
Passport Local Strategy → bcrypt.compare(password)
   ↓
Session Store (PostgreSQL) → Set Cookie
   ↓
Response with user data → React Query cache
```

### 2. Load Board Offer Flow
```
Gmail API → Email Monitor Service (60s interval)
   ↓
Email Parser (Regex + Gemini AI) → Extract offer details
   ↓
Geocoding Service (Google Maps) → Lat/Lng coordinates
   ↓
Route Distance Service (Directions API) → Calculate miles
   ↓
Database Insert → offers table
   ↓
WebSocket Broadcast → new_offer event
   ↓
React Query Invalidation → UI update
```

### 3. AI Auto-Dispatch Flow
```
User clicks "Auto-Dispatch" → POST /api/auto-dispatch
   ↓
Find available vehicles (proximity analysis)
   ↓
Economic Calculator → Calculate costs & margin
   ↓
Gemini AI Analysis → Suitability & reasoning
   ↓
Create multiple bids → bids table
   ↓
Email Service (SendGrid) → Notify broker
   ↓
WebSocket Broadcast → bid_created events
   ↓
React Query Invalidation → Bids page update
```

### 4. AI Driver Onboarding Flow
```
User uploads document → Uppy → GCS bucket
   ↓
Gemini Vision AI → Analyze document (CDL, license)
   ↓
Extract fields → firstName, lastName, licenseNumber, etc.
   ↓
Create onboarding session → driver_onboarding_sessions table
   ↓
Display in AI chat → Confirmation interface
   ↓
Dispatcher confirms → POST /api/onboarding/sessions/:id/confirm
   ↓
Create driver profile → drivers table
   ↓
Navigate to /drivers page
```

### 5. Real-time GPS Tracking Flow
```
Mobile Driver App → POST /api/v1/driver/location
   ↓
Update vehicle position → vehicles table (lat, lng)
   ↓
Create location history → tracking_locations table
   ↓
WebSocket Broadcast → vehicle_location_updated event
   ↓
Fleet Map Component → Update marker position
```

### 6. Bidding Workflow
```
Dispatcher selects offer → "Place Bid" modal
   ↓
Enter pricing & margin → Validate with Zod
   ↓
POST /api/bids → Create bid (status: pending_broker)
   ↓
WebSocket Broadcast → bid_created event
   ↓
Broker confirms → Update bid (status: pending_driver)
   ↓
Driver accepts → Update bid (driverStatus: accepted)
   ↓
Dual confirmation check → Both broker + driver confirmed
   ↓
Auto-convert to order → orders table
   ↓
WebSocket Broadcast → order_created event
```

## Directory Structure

```
falcon-tms/
├── client/                    # Frontend React application
│   ├── src/
│   │   ├── components/        # React components
│   │   │   ├── common/        # Reusable UI components
│   │   │   ├── features/      # Feature-specific components
│   │   │   └── ui/            # shadcn/ui components
│   │   ├── pages/             # Page components (routes)
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utilities & helpers
│   │   ├── services/          # API client services
│   │   ├── App.tsx            # Main app component
│   │   └── main.tsx           # Entry point
│   └── dist/                  # Build output
├── server/                    # Backend Express application
│   ├── routes/                # API route handlers
│   │   ├── auth.ts            # Authentication routes
│   │   ├── offers.ts          # Offer management
│   │   ├── bids.ts            # Bidding system
│   │   ├── carriers.ts        # Fleet management
│   │   ├── drivers.ts         # Driver management
│   │   ├── vehicles.ts        # Vehicle management
│   │   ├── tracking.ts        # GPS tracking
│   │   ├── events.ts          # System events
│   │   ├── onboarding.ts      # AI onboarding
│   │   ├── mobile-driver.ts   # Mobile API
│   │   └── gmail.ts           # Gmail OAuth
│   ├── services/              # Business logic services
│   │   ├── gemini-ai-service.ts
│   │   ├── geocoding-service.ts
│   │   ├── email-to-offer-parser.ts
│   │   ├── auto-dispatch-service.ts
│   │   ├── carrier-pricing-service.ts
│   │   ├── email-service.ts
│   │   ├── gmail-client.ts
│   │   ├── object-storage-service.ts
│   │   └── route-distance-service.ts
│   ├── websocket.ts           # WebSocket server
│   ├── storage.ts             # Database interface
│   ├── db.ts                  # Database connection
│   ├── index.ts               # Server entry point
│   └── vite.ts                # Vite middleware
├── shared/                    # Shared code (client + server)
│   └── schema.ts              # Database schema & types
├── migrations/                # Database migrations (Drizzle)
├── dist/                      # Server build output
├── package.json               # Dependencies & scripts
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite configuration
├── drizzle.config.ts          # Drizzle ORM configuration
├── tailwind.config.ts         # Tailwind CSS configuration
├── .env                       # Environment variables
└── MIGRATION.md               # This file
```

## Database Schema

### Core Tables (18 total)

#### Authentication & Users
- **users**: User accounts, roles, licenses (dispatcher, tracker, full)

#### Freight Management
- **orders**: Completed shipments
- **offers**: Available freight loads from brokers
- **bids**: Dispatcher bids on offers
- **brokers**: Broker company information

#### Fleet Management
- **carriers**: Carrier companies
- **vehicles**: Fleet vehicles with GPS (lat, lng, status)
- **drivers**: Driver profiles, licenses, assignments

#### Tracking & Events
- **tracking_orders**: Active shipment tracking
- **tracking_locations**: GPS location history (breadcrumbs)
- **events**: System event log (new_offer, bid_created, etc.)
- **shipments**: Shipment records

#### AI Onboarding
- **driver_onboarding_sessions**: AI-powered driver registration
- **driver_documents**: Driver document storage (CDL, license)
- **vehicle_onboarding_sessions**: AI-powered vehicle registration
- **vehicle_documents**: Vehicle document storage (VIN, registration)

#### Integrations
- **gmail_tokens**: Gmail OAuth2 refresh tokens
- **dispatch_settings**: Auto-dispatch configuration per user

### Key Relationships

```
users (1) → (N) orders
users (1) → (N) offers
users (1) → (N) bids
users (1) → (N) carriers

offers (1) → (1) orders (optional, after bid acceptance)
offers (1) → (N) bids

carriers (1) → (N) vehicles
vehicles (1) → (1) drivers (optional)

orders (1) → (N) shipments
shipments (1) → (1) tracking_orders
tracking_orders (1) → (N) tracking_locations
```

## API Architecture

### REST API (`/api/*`)
- **Authentication**: `/api/auth/*` (login, logout, me)
- **Offers**: `/api/offers/*` (list, get, create, update, delete)
- **Bids**: `/api/bids/*` (list, create, confirm, reject)
- **Carriers**: `/api/carriers/*` (list, create, update, delete)
- **Vehicles**: `/api/vehicles/*` (list, create, update, delete)
- **Drivers**: `/api/drivers/*` (list, create, update, delete)
- **Tracking**: `/api/tracking/*` (active orders, location history)
- **Events**: `/api/events/*` (list system events)
- **Gmail**: `/api/gmail/*` (OAuth callback, status)
- **Onboarding**: `/api/onboarding/*` (AI driver/vehicle onboarding)
- **Mobile**: `/api/v1/*` (mobile driver API)

### JSONRPC API (`/jsonrpc/brokerage`)
- **License-based API** for broker/carrier integrations
- **Methods**: submitOffer, getOfferStatus, updateOffer

### WebSocket API (`/ws`)
- **Events**: new_offer, bid_created, bid_updated, order_created
- **Real-time**: GPS updates, driver bid notifications

## Security Architecture

### Authentication
- **Session-based** with `express-session`
- **Password hashing** with bcrypt (10 rounds)
- **Secure cookies** in production (httpOnly, secure, sameSite)

### Authorization
- **Role-based**: dispatcher, tracker, full
- **Middleware**: `requireAuth`, `requireLicense`
- **Route protection**: All API routes require authentication

### Data Security
- **SQL Injection**: Prevented by Drizzle ORM (parameterized queries)
- **XSS**: React auto-escaping + CSP headers
- **CSRF**: SameSite cookies + session validation
- **Secrets**: Environment variables, never in code

### API Security
- **CORS**: Configured for allowed origins
- **Rate Limiting**: TODO (implement for production)
- **Input Validation**: Zod schemas on all API inputs
- **File Upload**: Type validation, size limits (multer)

## Performance Optimizations

### Frontend
- **Code Splitting**: Vite lazy loading
- **Query Caching**: TanStack Query (5min stale time)
- **Optimistic Updates**: Immediate UI feedback
- **Virtual Scrolling**: Large tables (8000+ offers)
- **Memoization**: React.memo, useMemo, useCallback

### Backend
- **Database Indexing**: status, created_at, posted_at, user_id, broker_id
- **Connection Pooling**: @neondatabase/serverless
- **Query Optimization**: JOIN elimination, N+1 prevention
- **Caching**: Session store (PostgreSQL)

### Database
- **Indexes**: 10-50x performance improvement on filters
- **Pagination**: Server-side with cursor/offset
- **Query Limits**: Max 100 results per request
- **Batch Inserts**: Bulk vehicle/driver creation

## Deployment Architecture

### Production Setup
```
Internet → CDN/Load Balancer → Nginx
   ↓
Node.js Process (PM2/systemd)
   ├── Express Server (port 5000)
   ├── WebSocket Server (port 5000/ws)
   └── Vite Static Files
   ↓
PostgreSQL Database (separate server/RDS)
   ↓
Google Cloud Services (Maps, AI, Storage)
```

### Scaling Strategy
1. **Horizontal**: Multiple Node.js instances (PM2 cluster mode)
2. **Load Balancing**: Nginx round-robin
3. **Database**: Read replicas for reporting queries
4. **Caching**: Redis for session store (optional)
5. **CDN**: CloudFlare/CloudFront for static assets

### High Availability
- **Health Checks**: `/health` endpoint
- **Process Manager**: PM2 with auto-restart
- **Database Failover**: Neon automatic failover
- **Monitoring**: Application logs, error tracking

---

**Last Updated**: November 3, 2025
**Architecture Version**: 2.0
**Maintainer**: Falcon AI TMS Team
