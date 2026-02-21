# Falcon AI TMS - Transportation Management System

### Overview
Falcon AI TMS is a professional Transportation Management System for the American logistics market. Its core purpose is to streamline freight logistics through intelligent automation and real-time data visualization, specifically tailored for the US market. The system provides a comprehensive platform for managing freight operations, including load boards, carriers, brokers, and real-time shipment tracking, leveraging advanced AI for logistics assistance, detailed mapping, and efficient load board management with nearest unit calculations. It aims to improve efficiency in dispatch, order management, and financial tracking.

### User Preferences
The user prefers detailed explanations when discussing functionalities, especially regarding AI integration and complex algorithms. They also prefer an iterative development approach, where features are introduced incrementally. The user wants to be asked before major architectural changes are made.

### System Architecture

#### Multi-Tenant Architecture
The system features a fully migrated multi-tenant architecture with complete data and WebSocket isolation per organization using `organizationId`, supporting up to 14 organizations with individual Gmail configurations.

#### UI/UX Decisions
The frontend uses React 18, TypeScript, and Joy UI (MUI v5) with Emotion for styling, featuring a deep blue and orange color scheme. It is fully responsive, supports dark mode, and includes a two-column layout with a collapsible AI sidebar. All AI chat interfaces and system events are localized in English for the US market. Recent UI enhancements include a 3-column detail layout for BidDetail and OrderDetail pages (route map, accordion group for details/documents/history, messages panel) and a 2-column OfferDetailSidebar for improved manual bidding workflows with a VehicleSelectorTable.

#### Technical Implementations
- **AI Logistics Agent / General Chatbot**: Utilizes `@google/generative-ai` (Gemini-2.0-flash-exp) for intent parsing, vehicle ranking, AI reasoning, and Web Speech API. Includes a full Gemini Chatbot Mode with TMS context and a Dispatcher Business Knowledge Base.
- **Gmail Integration & Auto-Offer Creation**: OAuth2 integration with Gmail API for parsing freight offers, automatic pricing, geocoding, and route distance calculation via Google Maps Directions API. Supports multi-tenant Gmail, intelligent email organization detection, and a two-tier email parsing system (regex with Gemini AI fallback). Includes comprehensive Reply-To header support and intelligent sender logic. Parses broker notes/special instructions from emails and stores in `offers.specialInstructions` field for display in OfferDetailSidebar.
- **Email Consistency System**: Bids track the `sentFromEmail` address used for initial email send. All subsequent replies to that bid are sent from the same email address, ensuring proper Gmail threading and broker communication continuity regardless of which dispatcher handles the follow-up. The system looks up the original sender's Gmail token for consistent authentication.
- **Broker Messaging System**: Tracks communication history via `broker_messages` table with Gmail threading and multi-tenant isolation. Enforces strict organization isolation for broker reply matching. Database-level unique constraint (`idx_broker_messages_gmail_bid_unique` on gmail_message_id + bid_id) prevents duplicate message entries.
- **Real-Time Event Stream**: WebSocket-based system for broadcasting system events with `organizationId` for multi-tenant filtering.
- **Fleet Map Visualization**: Displays real-time GPS locations of vehicles on Google Maps.
- **Load Board - Nearest Unit**: Calculates distance to the closest available unit using the Haversine formula.
- **Enhanced Bidding System**: Supports dispatcher bid workflow with margin management, driver assignment, automatic order conversion, and real-time WebSocket notifications.
- **Unified Pricing Engine v2.1**: Advanced context-aware pricing algorithm based on historical data, incorporating market rates, various multipliers (weight, vehicle type, special requirements), time-based adjustments, and discounts. Includes unit context features for intelligent multipliers based on vehicle and driver info, cargo fit/weight validation, HOS compliance, and timing feasibility.
- **Automated Intelligent Dispatch System**: Orchestrates auto-dispatch for shared offers across active organizations, performing proximity analysis, vehicle matching, pricing with full context, Gemini AI analysis, and multi-bid creation.
- **Bid Approval Workflow (Semi-Auto Mode)**: Allows organizations with `autoMode='semi'` to create bids automatically but require dispatcher approval before sending, featuring a BidDetailSidebar with price breakdown, approval/rejection actions, and a Dispatch Context Analysis Panel.
- **AI-Powered Onboarding**: AI-driven workflows for driver and vehicle onboarding using Gemini Vision for document analysis.
- **AI Agent Driver-Vehicle Assignment**: Natural language commands via AI chat for driver/vehicle assignments.
- **Mobile Driver Bid Management API**: REST API for drivers to manage bids.
- **Driver-Dispatcher Messaging System**: Complete messaging API with WebSocket real-time notifications, history, and context linking.
- **HTML Email Signature Templates**: Rich HTML email signatures with dynamic variables.
- **GPS History Visualization**: Real-time GPS tracking with visual history.
- **Order History Tracking**: Audit logging of all order changes.
- **Units System**: Advanced fleet position management system for persistent "slots" in the fleet, integrated with the Load Board.
- **Performance Optimizations**: Minimal modes for API endpoints, aggressive React Query caching, optimistic UI, and a persistent two-level geocode cache.

#### Feature Specifications
- **Dispatcher Module**: Includes Load Board, Bidding Management, Dashboard, Orders Management, Order Detail, Fleet Tracking, Driver Management, Vehicle Management, Dispatch Settings, and Organization Settings.
- **Tracker Module**: Cargo Tracking with MapView and ListView.
- **Mobile Driver API**: Complete REST API for iOS/Android driver apps with authentication, GPS tracking, bid/offer management, order status updates, document uploads, and driver-dispatcher messaging. Full documentation: `docs/Mobile_Driver_API.md`. GPS interval: 10 minutes.

#### System Design Choices
- **Frontend**: React 18, TypeScript, Joy UI, Wouter, Axios, Vite, WebSocket.
- **Backend**: Express.js, TypeScript, PostgreSQL (Neon-backed) with Drizzle ORM, WebSocket server.
- **Database Schema**: Comprehensive schema including `users`, `orders`, `offers`, `bids`, `vehicles`, `drivers`, `organizations`, `broker_messages`, `order_history`.
- **Role Hierarchy**: Granular permissions (admin > full > dispatcher/tracker_full/accountant > tracker).
- **API Architecture**: REST API (`/api/*`) and JSONRPC API (`/jsonrpc/brokerage`, `/jsonrpc/crm2`) with license middleware.

#### Owners Entity (Vehicle Proprietors)
The system includes a dedicated `owners` table for managing vehicle proprietors, separate from organizations. Owners represent the business entities that own vehicles in the fleet.

**Schema**: `owners` table with fields: `id`, `organizationId`, `crm2ExternalId`, `companyName`, `abbreviation`, `firstName`, `lastName`, `address`, `city`, `state`, `zip`, `email`, `phones` (JSON array), `taxpayerId`, `source` ('manual'|'crm2'), timestamps.

**Vehicle Ownership**: Vehicles have an `ownerId` foreign key linking to the owners table, enabling tracking of which business entity owns each vehicle.

**REST API**: Full CRUD at `/api/owners` with multi-tenant isolation via `organizationId`.

#### CRM2 HR Platform Integration
The system integrates with an external CRM2 HR Platform for fleet management synchronization via JSONRPC API at `/jsonrpc/crm2`:

**Authentication**: Bearer token (base64url, 32 bytes) stored in `organizations.crm2ApiToken`. Token generation via `POST /api/organizations/:id/crm2-token`.

**Entity Mapping**:
- CRM2 Owners → TMS Owners (new records in dedicated `owners` table with `source='crm2'`)
- CRM2 Drivers → TMS Drivers (new records with `source='crm2'`)
- CRM2 Vehicles → TMS Vehicles + Units (one Vehicle creates both Vehicle and Unit records)

**Data Isolation**:
- Records with `source='crm2'` are read-only in TMS UI (managed by CRM2)
- Records with `source='manual'` are invisible to CRM2 API (TMS-only data)

**Team Driver Support**: Units support `secondDriverId` for dual-driver assignments (CRM2 `drivers[0]` → `currentDriverId`, `drivers[1]` → `secondDriverId`).

**Available Methods**: `createOwner`, `updateOwner`, `rejectOwner`, `getOwner`, `getOwnersList`, `createDriver`, `updateDriver`, `rejectDriver`, `getDriver`, `getDriversList`, `createVehicle`, `updateVehicle`, `rejectVehicle`, `getVehicle`, `getVehiclesList`.

**Reject Methods**:
- `rejectDriver`: Marks driver as `isDeleted=true`, `status='inactive'`, removes from all assigned Units (sets `currentDriverId`/`secondDriverId` to null)
- `rejectOwner`: Marks owner as `isDeleted=true`, removes ownership from associated vehicles (sets `ownerId` to null)
- `rejectVehicle`: Marks vehicle as `isDeleted=true`, `status='retired'`, updates associated Unit to `status='not_available'`

### External Dependencies
- **Google Maps API**: Fleet tracking, geocoding, geographic calculations.
- **Google Gemini API**: AI agent functionalities, economic analysis, email parsing, AI Vision.
- **Gmail API**: OAuth2-based email reading and sending.
- **VCB.us API**: Real-time GPS coordinates for fleet vehicles.
- **PostgreSQL (Neon-backed)**: Primary database solution.
- **Axios**: HTTP client for frontend.
- **Wouter**: Client-side routing library.
- **Drizzle ORM**: Database interactions.
- **Express Session**: Session-based authentication.
- **Bcrypt**: Password hashing.
- **Zod**: API schema validation.
- **Web Speech API**: Voice input in AI chat interfaces.
- **Joy UI (MUI v5)**: Frontend UI component library.
- **Emotion**: CSS-in-JS library for styling.
- **Inter (Google Fonts)**: Typography.
- **WebSocket (ws)**: Real-time event streaming.