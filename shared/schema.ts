import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, real, timestamp, jsonb, unique, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Organizations table - multi-tenant support (each license = organization)
export const organizations = pgTable("organizations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 200 }).notNull(),
  emailAddress: varchar("email_address", { length: 255 }), // Primary email for Gmail OAuth
  gmailConfigured: boolean("gmail_configured").default(false), // Whether Gmail OAuth is set up
  isOfferParser: boolean("is_offer_parser").default(false), // Only orgs with this flag parse emails as offers (SelectCSA)
  logoUrl: text("logo_url"), // URL to organization's custom logo in Object Storage
  mcNumber: varchar("mc_number", { length: 20 }), // MC (Motor Carrier) Number for broker communications
  isActive: boolean("is_active").default(true),
  
  // CRM2 Integration fields
  abbreviation: varchar("abbreviation", { length: 10 }), // Short code for organization (e.g., "SLT", "DLX")
  crm2ExternalId: integer("crm2_external_id"), // External ID from CRM2 HR Platform (legacy)
  crm2ApiToken: varchar("crm2_api_token", { length: 100 }), // Token for CRM2 API access
  source: varchar("source", { length: 20 }).default("manual"), // 'manual' | 'crm2' - data source
  
  // CRM2 Owner fields
  contactFirstName: varchar("contact_first_name", { length: 100 }), // Owner contact first name
  contactLastName: varchar("contact_last_name", { length: 100 }), // Owner contact last name
  address: varchar("address", { length: 255 }), // Company address
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zip: varchar("zip", { length: 10 }),
  phones: text("phones"), // JSON array of phone numbers
  taxpayerId: varchar("taxpayer_id", { length: 20 }), // Tax ID / EIN
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const organizationsRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  offers: many(offers),
  bids: many(bids),
  orders: many(orders),
  brokers: many(brokers),
  carriers: many(carriers),
  drivers: many(drivers),
  vehicles: many(vehicles),
  units: many(units),
  events: many(events),
}));

// Users table
export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support (nullable for backward compatibility)
  username: varchar("username", { length: 100 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("carrier"), // broker, carrier, admin (legacy) or dispatcher, tracker, full (new license system)
  licenseType: varchar("license_type", { length: 20 }).default("dispatcher"), // dispatcher, tracker, full
  companyName: varchar("company_name", { length: 200 }),
  phoneNumber: varchar("phone_number", { length: 20 }),
  emailSignature: text("email_signature"), // Personal email signature (appended to organization signature)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  organization: one(organizations, {
    fields: [users.organizationId],
    references: [organizations.id],
  }),
  orders: many(orders),
  offers: many(offers),
  bids: many(bids),
  carriers: many(carriers),
  offerReads: many(userOfferReads),
  favoriteBrokers: many(favoriteBrokers),
}));

// Orders table - unified with tracking functionality
export const orders = pgTable("orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  userId: integer("user_id").notNull().references(() => users.id),
  orderNumber: varchar("order_number", { length: 50 }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull().default("new"), // new, in_progress, picked_up, in_transit, delivered, completed, cancelled
  
  // Assignment
  assignedDriverId: integer("assigned_driver_id").references(() => drivers.id),
  assignedVehicleId: integer("assigned_vehicle_id").references(() => vehicles.id),
  carrierCompany: varchar("carrier_company", { length: 200 }),
  brokerCompany: varchar("broker_company", { length: 200 }),
  
  // Pickup details
  pickupAddress: text("pickup_address").notNull(),
  pickupCity: varchar("pickup_city", { length: 100 }),
  pickupState: varchar("pickup_state", { length: 2 }),
  pickupLat: real("pickup_lat"),
  pickupLng: real("pickup_lng"),
  pickupCompany: varchar("pickup_company", { length: 200 }),
  pickupContactName: varchar("pickup_contact_name", { length: 100 }),
  pickupContactPhone: varchar("pickup_contact_phone", { length: 20 }),
  pickupContactEmail: varchar("pickup_contact_email", { length: 120 }),
  pickupZipCode: varchar("pickup_zip_code", { length: 10 }),
  pickupDate: timestamp("pickup_date"),
  pickupActualDate: timestamp("pickup_actual_date"),
  pickupNotes: text("pickup_notes"),
  
  // Delivery details
  deliveryAddress: text("delivery_address").notNull(),
  deliveryCity: varchar("delivery_city", { length: 100 }),
  deliveryState: varchar("delivery_state", { length: 2 }),
  deliveryLat: real("delivery_lat"),
  deliveryLng: real("delivery_lng"),
  deliveryCompany: varchar("delivery_company", { length: 200 }),
  deliveryContactName: varchar("delivery_contact_name", { length: 100 }),
  deliveryContactPhone: varchar("delivery_contact_phone", { length: 20 }),
  deliveryContactEmail: varchar("delivery_contact_email", { length: 120 }),
  deliveryZipCode: varchar("delivery_zip_code", { length: 10 }),
  deliveryDate: timestamp("delivery_date"),
  deliveryActualDate: timestamp("delivery_actual_date"),
  deliveryNotes: text("delivery_notes"),
  
  // Cargo details
  cargoDescription: text("cargo_description"),
  cargoWeight: real("cargo_weight"),
  cargoValue: real("cargo_value"),
  piecesCount: integer("pieces_count").default(1),
  
  // Pricing
  totalPrice: real("total_price"),
  
  // Tracking fields
  currentLat: real("current_lat"),
  currentLng: real("current_lng"),
  currentHeading: integer("current_heading"),
  currentSpeed: real("current_speed"),
  routePolyline: text("route_polyline"), // Encoded polyline from pickup to delivery
  eta: integer("eta"), // Estimated time of arrival in minutes
  distanceMiles: real("distance_miles"), // Total route distance
  distanceLeftMiles: real("distance_left_miles"), // Distance remaining to delivery
  lastLocationUpdate: timestamp("last_location_update"),
  
  // Special instructions
  specialInstructions: text("special_instructions"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  assignedDriver: one(drivers, {
    fields: [orders.assignedDriverId],
    references: [drivers.id],
  }),
  assignedVehicle: one(vehicles, {
    fields: [orders.assignedVehicleId],
    references: [vehicles.id],
  }),
  offers: many(offers),
  shipments: many(shipments),
  locations: many(orderLocations),
  documents: many(orderDocuments),
  payments: many(payments),
  history: many(orderHistory),
}));

// Order Locations - GPS history for tracking orders
export const orderLocations = pgTable("order_locations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  
  // GPS data
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  accuracy: integer("accuracy").default(10), // GPS accuracy in meters
  speed: real("speed").default(0), // Speed in mph
  heading: real("heading"), // Direction of travel in degrees (0-360), null if stationary
  
  // Location details
  zip: varchar("zip", { length: 10 }),
  state: varchar("state", { length: 2 }),
  city: varchar("city", { length: 100 }),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderLocationsRelations = relations(orderLocations, ({ one }) => ({
  order: one(orders, {
    fields: [orderLocations.orderId],
    references: [orders.id],
  }),
}));

// Order Documents - BOL, POD, Rate Confirmations, Invoices, etc.
// Also supports Bid documents by using bidId instead of orderId
export const orderDocuments = pgTable("order_documents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").references(() => orders.id), // Nullable - can be bid document instead
  bidId: integer("bid_id").references(() => bids.id), // Nullable - documents for bids before order creation
  
  // Document info
  documentType: varchar("document_type", { length: 50 }).notNull(), // BOL, POD, RateCon, Invoice, Lumper, Detention, or just "file" for bids
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: text("file_url").notNull(), // Object Storage key
  fileSize: integer("file_size"), // File size in bytes
  mimeType: varchar("mime_type", { length: 100 }),
  
  // Upload tracking
  uploadedBy: integer("uploaded_by"), // Can be userId or driverId
  uploadedByType: varchar("uploaded_by_type", { length: 20 }), // dispatcher, tracker, driver
  
  // Status and approval
  status: varchar("status", { length: 20 }).default("pending"), // pending, approved, rejected
  notes: text("notes"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const orderDocumentsRelations = relations(orderDocuments, ({ one }) => ({
  order: one(orders, {
    fields: [orderDocuments.orderId],
    references: [orders.id],
  }),
  bid: one(bids, {
    fields: [orderDocuments.bidId],
    references: [bids.id],
  }),
}));

// Payments - tracking payments to drivers, brokers, carriers
export const payments = pgTable("payments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  
  // Payment type and recipient
  paymentType: varchar("payment_type", { length: 20 }).notNull(), // driver, broker, carrier
  recipientId: integer("recipient_id"), // ID of driver/broker/carrier
  recipientName: varchar("recipient_name", { length: 200 }),
  
  // Payment details
  amount: real("amount").notNull(),
  currency: varchar("currency", { length: 3 }).default("USD"),
  paymentMethod: varchar("payment_method", { length: 50 }), // check, ach, wire, card
  
  // Status and dates
  status: varchar("status", { length: 20 }).default("pending"), // pending, scheduled, paid, overdue, cancelled
  dueDate: timestamp("due_date"),
  paidDate: timestamp("paid_date"),
  
  // Document reference
  invoiceDocumentId: integer("invoice_document_id").references(() => orderDocuments.id),
  
  // Additional info
  notes: text("notes"),
  checkNumber: varchar("check_number", { length: 50 }),
  transactionReference: varchar("transaction_reference", { length: 100 }),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
  invoiceDocument: one(orderDocuments, {
    fields: [payments.invoiceDocumentId],
    references: [orderDocuments.id],
  }),
  creator: one(users, {
    fields: [payments.createdBy],
    references: [users.id],
  }),
}));

// Order History - Audit log of all changes to orders
export const orderHistory = pgTable("order_history", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  userId: integer("user_id").references(() => users.id), // Who made the change (null for system changes)
  
  // Change details
  action: varchar("action", { length: 50 }).notNull(), // created, status_changed, pickup_updated, delivery_updated, cargo_updated, assignment_changed, document_attached, payment_created, etc.
  fieldName: varchar("field_name", { length: 100 }), // Specific field that changed (e.g., "status", "pickupDate", etc.)
  oldValue: text("old_value"), // Previous value as JSON or string
  newValue: text("new_value"), // New value as JSON or string
  description: text("description").notNull(), // Human-readable description of the change
  
  // Metadata
  ipAddress: varchar("ip_address", { length: 50 }), // IP address of user who made change
  userAgent: text("user_agent"), // Browser/client info
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderHistoryRelations = relations(orderHistory, ({ one }) => ({
  order: one(orders, {
    fields: [orderHistory.orderId],
    references: [orders.id],
  }),
  user: one(users, {
    fields: [orderHistory.userId],
    references: [users.id],
  }),
}));

// Pricing Audits - Comprehensive log of all pricing calculations
export const pricingAudits = pgTable("pricing_audits", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  offerId: integer("offer_id").references(() => offers.id),
  bidId: integer("bid_id").references(() => bids.id),
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  userId: integer("user_id").references(() => users.id), // Who triggered the calculation
  
  // Input parameters
  distanceMiles: real("distance_miles").notNull(),
  weightLbs: real("weight_lbs"),
  vehicleType: varchar("vehicle_type", { length: 50 }).notNull(),
  
  // Special requirements flags
  isFragile: boolean("is_fragile").default(false),
  isRefrigerated: boolean("is_refrigerated").default(false),
  isUrgent: boolean("is_urgent").default(false),
  isHazmat: boolean("is_hazmat").default(false),
  
  // Calculated pricing
  marketRate: real("market_rate").notNull(), // Base market rate per mile
  marketRateRange: varchar("market_rate_range", { length: 20 }), // e.g., "100-500 mi"
  weightMultiplier: real("weight_multiplier").default(1.0),
  vehicleMultiplier: real("vehicle_multiplier").default(1.0),
  specialMultiplier: real("special_multiplier").default(1.0),
  appliedSurcharges: text("applied_surcharges"), // JSON array of surcharge labels
  
  calculatedPrice: real("calculated_price").notNull(), // Market-based calculation
  minimumGuarantee: real("minimum_guarantee").notNull(), // Minimum for vehicle type
  driverCost: real("driver_cost").notNull(), // Final driver cost (MAX of calculated and minimum)
  
  ourMargin: real("our_margin").notNull(), // Our margin in dollars
  ourMarginPercent: real("our_margin_percent").notNull(), // Our margin as percentage
  ourBid: real("our_bid").notNull(), // Final bid to broker
  
  // Flags
  minimumApplied: boolean("minimum_applied").default(false), // Was minimum guarantee used?
  
  // Metadata
  calculationMethod: varchar("calculation_method", { length: 50 }).default("unified_pricing_engine_v2"),
  confidence: varchar("confidence", { length: 10 }), // HIGH, MEDIUM, LOW
  
  // AI recommendation (if applicable)
  aiRecommendedPrice: real("ai_recommended_price"),
  aiReasoning: text("ai_reasoning"),
  aiWinProbability: real("ai_win_probability"), // 0-1
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pricingAuditsRelations = relations(pricingAudits, ({ one }) => ({
  offer: one(offers, {
    fields: [pricingAudits.offerId],
    references: [offers.id],
  }),
  bid: one(bids, {
    fields: [pricingAudits.bidId],
    references: [bids.id],
  }),
  vehicle: one(vehicles, {
    fields: [pricingAudits.vehicleId],
    references: [vehicles.id],
  }),
  user: one(users, {
    fields: [pricingAudits.userId],
    references: [users.id],
  }),
}));

// Offers table - detailed schema from document
export const offers = pgTable("offers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  orderId: integer("order_id").references(() => orders.id).unique(), // Unique constraint for idempotency
  userId: integer("user_id").notNull().references(() => users.id),
  orderNumber: varchar("order_number", { length: 50 }), // Broker's order/load number from email
  
  // Pickup details
  pickupAddress: text("pickup_address").notNull(),
  pickupCity: varchar("pickup_city", { length: 100 }), // City name for filtering and display
  pickupState: varchar("pickup_state", { length: 2 }), // State code (IL, CA, TX, etc.)
  pickupLat: real("pickup_lat"), // GPS latitude for distance calculations
  pickupLng: real("pickup_lng"), // GPS longitude for distance calculations
  pickupContact: varchar("pickup_contact", { length: 100 }),
  pickupPhone: varchar("pickup_phone", { length: 20 }),
  pickupContactName: varchar("pickup_contact_name", { length: 100 }),
  pickupContactPhone: varchar("pickup_contact_phone", { length: 20 }),
  pickupContactEmail: varchar("pickup_contact_email", { length: 120 }),
  pickupZipCode: varchar("pickup_zip_code", { length: 10 }),
  pickupDate: timestamp("pickup_date"), // Requested pickup date from email
  pickupTime: varchar("pickup_time", { length: 20 }), // Pickup time window (e.g., "08:00-12:00", "14:00")
  
  // Delivery details
  deliveryAddress: text("delivery_address").notNull(),
  deliveryCity: varchar("delivery_city", { length: 100 }), // City name for filtering and display
  deliveryState: varchar("delivery_state", { length: 2 }), // State code (IL, CA, TX, etc.)
  deliveryLat: real("delivery_lat"), // GPS latitude for distance calculations
  deliveryLng: real("delivery_lng"), // GPS longitude for distance calculations
  deliveryContact: varchar("delivery_contact", { length: 100 }),
  deliveryPhone: varchar("delivery_phone", { length: 20 }),
  deliveryContactName: varchar("delivery_contact_name", { length: 100 }),
  deliveryContactPhone: varchar("delivery_contact_phone", { length: 20 }),
  deliveryContactEmail: varchar("delivery_contact_email", { length: 120 }),
  deliveryZipCode: varchar("delivery_zip_code", { length: 10 }),
  deliveryDate: timestamp("delivery_date"), // Requested delivery date from email
  deliveryTime: varchar("delivery_time", { length: 20 }), // Delivery time window (e.g., "08:00-17:00", "COB")
  
  // Cargo parameters
  cargoDescription: text("cargo_description"),
  cargoWeight: real("cargo_weight"),
  cargoDimensions: varchar("cargo_dimensions", { length: 100 }),
  cargoValue: real("cargo_value"),
  piecesCount: integer("pieces_count").default(1),
  
  // Route distance (extracted from email or calculated from coordinates)
  distanceMiles: real("distance_miles"), // Total route distance in miles
  
  // Detailed dimensions (in inches)
  exactWeightLbs: real("exact_weight_lbs"),
  dimensionsLengthIn: real("dimensions_length_in"),
  dimensionsWidthIn: real("dimensions_width_in"),
  dimensionsHeightIn: real("dimensions_height_in"),
  palletCount: integer("pallet_count"),
  boxCount: integer("box_count"),
  nmfcCode: varchar("nmfc_code", { length: 20 }),
  
  // Cargo characteristics
  isFragile: boolean("is_fragile").default(false),
  isRefrigerated: boolean("is_refrigerated").default(false),
  isUrgent: boolean("is_urgent").default(false),
  isHazmat: boolean("is_hazmat").default(false),
  hazmatClass: varchar("hazmat_class", { length: 10 }),
  
  // Service type and requirements
  serviceType: varchar("service_type", { length: 20 }).default("ftl"), // FTL/LTL/Reefer/Flatbed
  loadType: varchar("load_type", { length: 100 }), // Sprinter, CARGO VAN, LARGE STRAIGHT, etc
  vehicleRequired: varchar("vehicle_required", { length: 100 }), // CARGO VAN, SPRINTER, TRACTOR, etc
  requiresLiftgate: boolean("requires_liftgate").default(false),
  requiresWhiteGlove: boolean("requires_white_glove").default(false),
  requiresWarehousing: boolean("requires_warehousing").default(false),
  requiresCrossDocking: boolean("requires_cross_docking").default(false),
  requiresDockLevel: boolean("requires_dock_level").default(false),
  isExpedited: boolean("is_expedited").default(false),
  isStackable: boolean("is_stackable").default(false),
  isCsaFastLoad: boolean("is_csa_fast_load").default(false),
  loadingAssistance: varchar("loading_assistance", { length: 20 }), // none/basic/full/equipment
  deliveryTimePreference: varchar("delivery_time_preference", { length: 20 }), // morning/afternoon/evening/appointment
  
  // Insurance
  insuranceType: varchar("insurance_type", { length: 50 }).default("include_in_price"),
  cargoValueUsd: real("cargo_value_usd"),
  insuranceCoverage: varchar("insurance_coverage", { length: 50 }).default("carrier_liability"),
  insuranceDeductible: real("insurance_deductible"),
  insurancePolicyNumber: varchar("insurance_policy_number", { length: 100 }),
  insurancePolicyDocument: varchar("insurance_policy_document", { length: 255 }),
  insuranceDocumentPath: varchar("insurance_document_path", { length: 255 }),
  insuranceProvider: varchar("insurance_provider", { length: 100 }),
  insurancePolicy: varchar("insurance_policy", { length: 100 }),
  
  // Payment and billing
  paymentMethod: varchar("payment_method", { length: 20 }).default("invoice"), // card/invoice
  paymentTerms: varchar("payment_terms", { length: 50 }),
  entityType: varchar("entity_type", { length: 20 }).default("business"), // business/individual
  
  // Additional services
  specialServices: text("special_services"),
  specialInstructions: text("special_instructions"),
  emailNotifications: boolean("email_notifications").default(true),
  smsNotifications: boolean("sms_notifications").default(false),
  
  // Agreements and signatures
  termsAccepted: boolean("terms_accepted").default(false),
  privacyAccepted: boolean("privacy_accepted").default(false),
  electronicSignature: varchar("electronic_signature", { length: 100 }),
  
  // Progress tracking (5-step completion)
  shippingDetailsCompleted: boolean("shipping_details_completed").default(false),
  customsDocsCompleted: boolean("customs_docs_completed").default(false),
  requirementsCompleted: boolean("requirements_completed").default(false),
  insuranceCompleted: boolean("insurance_completed").default(false),
  paymentCompleted: boolean("payment_completed").default(false),
  agreementsSigned: boolean("agreements_signed").default(false),
  
  currentStep: varchar("current_step", { length: 30 }).default("shipping_details"),
  completionPercentage: integer("completion_percentage").default(0),
  
  // Timestamps
  postedAt: timestamp("posted_at"), // When the offer was originally posted (from email)
  expiresAt: timestamp("expires_at"), // When the offer expires (from email)
  detailsStartedAt: timestamp("details_started_at").defaultNow(),
  detailsCompletedAt: timestamp("details_completed_at"),
  submittedForDispatch: timestamp("submitted_for_dispatch"),
  
  // Admin fields
  internalNotes: text("internal_notes"),
  adminCarrierPrice: real("admin_carrier_price"),
  
  // Nearest Unit (for Load Board display and search)
  nearestUnitId: integer("nearest_unit_id").references(() => units.id), // Closest available unit (auto-calculated)
  nearestDistance: real("nearest_distance"), // Distance to nearest unit in miles
  
  // Offer status
  status: varchar("status", { length: 20 }).default("open"), // open, bidding, awarded, rejected
  price: real("price"),
  
  // Broker reference (normalized in brokers table)
  brokerId: integer("broker_id").references(() => brokers.id),
  brokerEmail: varchar("broker_email", { length: 150 }), // Denormalized broker email for quick access when sending bids
  brokerReplyToEmail: varchar("broker_reply_to_email", { length: 150 }), // Reply-To email from original offer (for threading)
  
  // Gmail integration (for cross-organization offer tracking)
  gmailMessageId: varchar("gmail_message_id", { length: 100 }), // Gmail message ID shared across organization copies
  originalSubject: varchar("original_subject", { length: 500 }), // Original email subject for Gmail threading (Re: prefix)
  
  // AI Economic Insights (Gemini analysis)
  aiInsights: jsonb("ai_insights"), // AI-generated economic analysis, win probability, pricing recommendations
  
  // Archive status
  isArchived: boolean("is_archived").notNull().default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const offersRelations = relations(offers, ({ one, many }) => ({
  order: one(orders, {
    fields: [offers.orderId],
    references: [orders.id],
  }),
  user: one(users, {
    fields: [offers.userId],
    references: [users.id],
  }),
  broker: one(brokers, {
    fields: [offers.brokerId],
    references: [brokers.id],
  }),
  nearestUnit: one(units, {
    fields: [offers.nearestUnitId],
    references: [units.id],
  }),
  bids: many(bids),
  userReads: many(userOfferReads),
}));

// User Offer Reads - tracks which offers have been read by which users (per-user unread status)
export const userOfferReads = pgTable("user_offer_reads", {
  userId: integer("user_id").notNull().references(() => users.id),
  offerId: integer("offer_id").notNull().references(() => offers.id),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant isolation
  readAt: timestamp("read_at").notNull().defaultNow(),
}, (table) => ({
  pk: { primaryKey: true, columns: [table.userId, table.offerId] },
}));

export const userOfferReadsRelations = relations(userOfferReads, ({ one }) => ({
  user: one(users, {
    fields: [userOfferReads.userId],
    references: [users.id],
  }),
  offer: one(offers, {
    fields: [userOfferReads.offerId],
    references: [offers.id],
  }),
}));

// Bids table - Enhanced for dispatcher workflow with driver assignment
export const bids = pgTable("bids", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  offerId: integer("offer_id").notNull().references(() => offers.id),
  carrierId: integer("carrier_id").notNull().references(() => carriers.id),
  userId: integer("user_id").notNull().references(() => users.id),
  
  // Pricing - broker and driver prices
  price: real("price").notNull(), // Legacy field (broker price)
  brokerPrice: real("broker_price"), // Price offered to broker
  driverPrice: real("driver_price"), // Price offered to driver
  margin: real("margin"), // Calculated: brokerPrice - driverPrice
  marginPercent: real("margin_percent"), // Calculated: (margin / brokerPrice) * 100
  
  // Driver/Vehicle assignment
  assignedDriverId: integer("assigned_driver_id").references(() => drivers.id), // Assigned driver (directly references drivers table)
  assignedVehicleId: integer("assigned_vehicle_id").references(() => vehicles.id), // Assigned vehicle
  
  // Confirmation statuses
  brokerStatus: varchar("broker_status", { length: 20 }).default("pending"), // pending, confirmed, rejected
  driverStatus: varchar("driver_status", { length: 20 }).default("pending"), // pending, accepted, rejected
  orderId: integer("order_id").references(() => orders.id).unique(), // Order created from this bid (unique for idempotency)
  
  // Approval workflow (for semi-auto mode)
  approvalStatus: varchar("approval_status", { length: 20 }).default("approved"), // pending_approval, approved, rejected (legacy bids = approved)
  approvedAt: timestamp("approved_at"), // When dispatcher approved the bid
  approvedByUserId: integer("approved_by_user_id").references(() => users.id), // Who approved
  
  // Structured price history for AI training (dispatcher corrections)
  originalPrice: real("original_price"), // Price before dispatcher approval/correction
  approvedPrice: real("approved_price"), // Final price after dispatcher approval
  priceDelta: real("price_delta"), // Difference: approvedPrice - originalPrice (can be negative)
  
  // Pricing breakdown (for transparency and AI training)
  baseRatePerMile: real("base_rate_per_mile"), // Base $/mile rate used
  distanceMiles: real("distance_miles"), // Total distance
  deadheadMiles: real("deadhead_miles"), // Empty miles to pickup
  weightMultiplier: real("weight_multiplier"), // Weight-based multiplier
  vehicleTypeMultiplier: real("vehicle_type_multiplier"), // Equipment multiplier
  specialPremium: real("special_premium"), // Urgent/hazmat/etc premium
  deadheadCost: real("deadhead_cost"), // Deadhead compensation
  aiConfidence: real("ai_confidence"), // AI confidence score 0-100
  aiWinProbability: real("ai_win_probability"), // AI predicted win probability 0-100
  
  // Outcome feedback (for AI training)
  outcome: varchar("outcome", { length: 20 }), // won, lost, no_response, withdrawn
  finalPrice: real("final_price"), // Actual agreed price (if negotiated)
  lossReason: varchar("loss_reason", { length: 50 }), // price_too_high, slow_response, equipment_mismatch, other
  competitorPrice: real("competitor_price"), // Competitor's winning price (if known)
  loadQuality: integer("load_quality"), // 1-5 rating
  brokerTags: text("broker_tags"), // JSON array: quick_response, negotiated, repeat_customer, ghost
  dispatcherFeedback: text("dispatcher_feedback"), // Free text notes for AI context
  feedbackAt: timestamp("feedback_at"), // When feedback was submitted
  
  equipmentType: varchar("equipment_type", { length: 50 }),
  notes: text("notes"),
  status: varchar("status", { length: 20 }).default("pending"), // pending, accepted, rejected
  
  // Email tracking - which email address sent this bid (for consistent reply-to)
  sentFromEmail: varchar("sent_from_email", { length: 255 }),
  
  // Auto-bid flag - true if bid was created by auto-dispatch system (not manually by dispatcher)
  isAutoBid: boolean("is_auto_bid").default(false),
  
  // Context analysis for semi-auto dispatch approval (JSON with detailed breakdown)
  contextAnalysis: text("context_analysis"), // JSON DispatchContextAnalysis
  
  // v2.1 Pricing fields
  marketRateRange: text("market_rate_range"), // e.g. "$1.50-$2.00/mi"
  minimumApplied: boolean("minimum_applied"), // Was minimum guarantee triggered?
  minimumGuarantee: real("minimum_guarantee"), // Minimum price guarantee
  calculationMethod: varchar("calculation_method", { length: 50 }), // e.g. "unified_pricing_engine_v2.1"
  confidence: varchar("confidence", { length: 20 }), // HIGH, MEDIUM, LOW
  weightRange: varchar("weight_range", { length: 50 }), // e.g. "5,001-10,000 lbs"
  specialMultiplier: real("special_multiplier"), // Combined special requirements multiplier
  appliedSurcharges: text("applied_surcharges"), // JSON array of surcharge labels
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const bidsRelations = relations(bids, ({ one }) => ({
  offer: one(offers, {
    fields: [bids.offerId],
    references: [offers.id],
  }),
  carrier: one(carriers, {
    fields: [bids.carrierId],
    references: [carriers.id],
  }),
  user: one(users, {
    fields: [bids.userId],
    references: [users.id],
  }),
  assignedDriver: one(drivers, {
    fields: [bids.assignedDriverId],
    references: [drivers.id],
  }),
  assignedVehicle: one(vehicles, {
    fields: [bids.assignedVehicleId],
    references: [vehicles.id],
  }),
  order: one(orders, {
    fields: [bids.orderId],
    references: [orders.id],
  }),
}));

// Carriers table
export const carriers = pgTable("carriers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  userId: integer("user_id").notNull().references(() => users.id),
  companyName: varchar("company_name", { length: 200 }).notNull(),
  dotNumber: varchar("dot_number", { length: 50 }),
  mcNumber: varchar("mc_number", { length: 50 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  equipmentTypes: text("equipment_types"), // JSON array stored as text
  insuranceExpiry: timestamp("insurance_expiry"),
  rating: real("rating"),
  status: varchar("status", { length: 20 }).default("active"), // active, inactive, suspended
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const carriersRelations = relations(carriers, ({ one, many }) => ({
  user: one(users, {
    fields: [carriers.userId],
    references: [users.id],
  }),
  bids: many(bids),
  shipments: many(shipments),
  vehicles: many(vehicles),
}));

// Brokers table - normalized broker information from freight emails
export const brokers = pgTable("brokers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  name: varchar("name", { length: 300 }), // Broker/agent name (e.g., "Andrew B")
  email: varchar("email", { length: 150 }).notNull().unique(), // Primary identifier for deduplication
  replyToEmail: varchar("reply_to_email", { length: 150 }), // Reply-To email for threading (if different from email)
  phone: varchar("phone", { length: 30 }), // Broker phone number
  company: varchar("company", { length: 300 }), // Company name (e.g., "MMM EXPRESS, INC.")
  notes: text("notes"), // Dispatcher notes about the broker
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const brokersRelations = relations(brokers, ({ many, one }) => ({
  organization: one(organizations, {
    fields: [brokers.organizationId],
    references: [organizations.id],
  }),
  offers: many(offers),
  favoritedBy: many(favoriteBrokers),
}));

// Favorite Brokers table - personal lists for dispatchers
export const favoriteBrokers = pgTable("favorite_brokers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").notNull().references(() => users.id),
  brokerId: integer("broker_id").notNull().references(() => brokers.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  // Unique constraint: user can only favorite a broker once
  uniqueUserBroker: sql`UNIQUE(user_id, broker_id)`,
}));

export const favoriteBrokersRelations = relations(favoriteBrokers, ({ one }) => ({
  user: one(users, {
    fields: [favoriteBrokers.userId],
    references: [users.id],
  }),
  broker: one(brokers, {
    fields: [favoriteBrokers.brokerId],
    references: [brokers.id],
  }),
}));

// Broker Messages table - unified communication history with brokers via Gmail
export const brokerMessages = pgTable("broker_messages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  
  // Context linkage - what this message is about
  bidId: integer("bid_id").references(() => bids.id), // Link to bid (for outgoing bid emails)
  orderId: integer("order_id").references(() => orders.id), // Link to order (filled after conversion)
  offerId: integer("offer_id").references(() => offers.id), // Link to original offer (for incoming emails)
  brokerId: integer("broker_id").references(() => brokers.id), // Link to broker
  
  // Message direction and delivery
  direction: varchar("direction", { length: 20 }).notNull(), // 'outgoing' (we sent) or 'incoming' (broker sent)
  sentVia: varchar("sent_via", { length: 20 }).notNull().default("gmail"), // 'gmail' (always for now)
  
  // Email metadata
  fromEmail: varchar("from_email", { length: 255 }).notNull(),
  toEmail: varchar("to_email", { length: 255 }).notNull(),
  subject: text("subject"),
  body: text("body").notNull(), // Email body (HTML or plain text)
  
  // Attachments - array of file metadata [{fileName, fileUrl, fileSize, mimeType, uploadedAt}]
  attachments: jsonb("attachments"), // Array of attachment objects stored in Object Storage
  
  // Gmail-specific tracking
  gmailMessageId: varchar("gmail_message_id", { length: 255 }), // Gmail message ID for threading
  inReplyTo: varchar("in_reply_to", { length: 255 }), // In-Reply-To header for threading
  
  // Additional metadata
  metadata: jsonb("metadata"), // Extra data: headers, etc.
  
  // Read status for incoming messages
  isRead: boolean("is_read").notNull().default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const brokerMessagesRelations = relations(brokerMessages, ({ one }) => ({
  organization: one(organizations, {
    fields: [brokerMessages.organizationId],
    references: [organizations.id],
  }),
  bid: one(bids, {
    fields: [brokerMessages.bidId],
    references: [bids.id],
  }),
  order: one(orders, {
    fields: [brokerMessages.orderId],
    references: [orders.id],
  }),
  offer: one(offers, {
    fields: [brokerMessages.offerId],
    references: [offers.id],
  }),
  broker: one(brokers, {
    fields: [brokerMessages.brokerId],
    references: [brokers.id],
  }),
}));

// Driver Messages table - communication between drivers and dispatchers
export const driverMessages = pgTable("driver_messages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id),
  
  // Participants
  driverId: integer("driver_id").notNull().references(() => drivers.id),
  dispatcherId: integer("dispatcher_id").references(() => users.id), // Can be null for system messages
  
  // Message content
  senderType: varchar("sender_type", { length: 20 }).notNull(), // 'driver' or 'dispatcher'
  senderId: integer("sender_id").notNull(), // userId of sender
  message: text("message").notNull(),
  
  // Optional context linkage
  orderId: integer("order_id").references(() => orders.id),
  bidId: integer("bid_id").references(() => bids.id),
  
  // Read status
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const driverMessagesRelations = relations(driverMessages, ({ one }) => ({
  organization: one(organizations, {
    fields: [driverMessages.organizationId],
    references: [organizations.id],
  }),
  driver: one(drivers, {
    fields: [driverMessages.driverId],
    references: [drivers.id],
  }),
  dispatcher: one(users, {
    fields: [driverMessages.dispatcherId],
    references: [users.id],
  }),
  order: one(orders, {
    fields: [driverMessages.orderId],
    references: [orders.id],
  }),
  bid: one(bids, {
    fields: [driverMessages.bidId],
    references: [bids.id],
  }),
}));

// Shipments table
export const shipments = pgTable("shipments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  carrierId: integer("carrier_id").notNull().references(() => carriers.id),
  trackingNumber: varchar("tracking_number", { length: 100 }),
  status: varchar("status", { length: 20 }).default("pending"), // pending, in_transit, delivered, cancelled
  pickupDate: timestamp("pickup_date"),
  deliveryDate: timestamp("delivery_date"),
  actualDeliveryDate: timestamp("actual_delivery_date"),
  currentLocation: text("current_location"),
  estimatedArrival: timestamp("estimated_arrival"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const shipmentsRelations = relations(shipments, ({ one }) => ({
  order: one(orders, {
    fields: [shipments.orderId],
    references: [orders.id],
  }),
  carrier: one(carriers, {
    fields: [shipments.carrierId],
    references: [carriers.id],
  }),
}));

// Owners table - vehicle proprietors (separate from carriers/organizations)
export const owners = pgTable("owners", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  
  // Owner details (from CRM2 API spec)
  companyName: varchar("company_name", { length: 200 }).notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }),
  address: varchar("address", { length: 255 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zip: varchar("zip", { length: 10 }),
  email: varchar("email", { length: 255 }),
  phones: text("phones"), // JSON array of phone numbers
  taxpayerId: varchar("taxpayer_id", { length: 20 }), // Tax ID / EIN
  
  // CRM2 Integration fields
  crm2ExternalId: integer("crm2_external_id"), // External ID from CRM2 HR Platform
  source: varchar("source", { length: 20 }).default("manual"), // 'manual' | 'crm2' - data source
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ownersRelations = relations(owners, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [owners.organizationId],
    references: [organizations.id],
  }),
  vehicles: many(vehicles),
}));

// Vehicles table - individual trucks/transport units
export const vehicles = pgTable("vehicles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  carrierId: integer("carrier_id").notNull().references(() => carriers.id),
  ownerId: integer("owner_id").references(() => owners.id), // Link to vehicle proprietor
  vin: varchar("vin", { length: 17 }).notNull(), // Unique per organization (composite index)
  company: varchar("company", { length: 200 }).notNull(),
  
  // CRM2 Integration fields
  code: varchar("code", { length: 20 }), // Human-readable ID from CRM2 (e.g., "SLT-V001")
  crm2ExternalId: integer("crm2_external_id"), // External ID from CRM2 HR Platform (legacy)
  source: varchar("source", { length: 20 }).default("manual"), // 'manual' | 'crm2' - data source
  
  // GPS Location
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  location: varchar("location", { length: 200 }), // e.g., "Chicago, IL"
  speedMph: real("speed_mph").default(0),
  headingDegrees: integer("heading_degrees").default(0), // 0-360
  
  // Status
  status: varchar("status", { length: 20 }).default("available"), // in_service, out_of_service, busy, available, retired
  availableDate: timestamp("available_date"),
  lastUpdate: timestamp("last_update").notNull().defaultNow(),
  
  // Vehicle Specs
  vehicleType: varchar("vehicle_type", { length: 50 }).notNull(), // cargo_van, small_straight, large_straight, tractor_trailer, flatbed, refrigerated, tanker
  size: varchar("size", { length: 50 }), // e.g., "630x110x130" (inches)
  door: varchar("door", { length: 50 }), // Door dimensions e.g., "160x52"
  payloadLbs: integer("payload_lbs"), // up to 80,000 lbs
  equipment: text("equipment"), // JSON array: ["Straps", "Blankets"]
  makeModel: varchar("make_model", { length: 100 }), // e.g., "Freightliner Cascadia" (legacy)
  make: varchar("make", { length: 50 }), // Manufacturer e.g., "Ram"
  model: varchar("model", { length: 50 }), // Model e.g., "Promaster 3500"
  year: integer("year"), // 2015-2024
  
  // License and registration
  licensePlate: varchar("license_plate", { length: 20 }),
  licenseState: varchar("license_state", { length: 2 }), // State code
  licenseExpiryDate: timestamp("license_expiry_date"),
  insuranceExpires: timestamp("insurance_expires"),
  
  // Current unit assignment
  currentUnitId: integer("current_unit_id").references(() => units.id),
  
  // Dock capabilities
  isDockHigh: boolean("is_dock_high").default(false), // Vehicle has dock-high capability
  
  // GPS API optimization - skip VINs not found in brokerage API
  gpsApiNotFound: boolean("gps_api_not_found").default(false),
  gpsApiLastCheck: timestamp("gps_api_last_check"),
  
  // Soft delete
  isDeleted: boolean("is_deleted").default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  carrier: one(carriers, {
    fields: [vehicles.carrierId],
    references: [carriers.id],
  }),
  owner: one(owners, {
    fields: [vehicles.ownerId],
    references: [owners.id],
  }),
  currentUnit: one(units, {
    fields: [vehicles.currentUnitId],
    references: [units.id],
  }),
  drivers: many(drivers),
}));

// Drivers table - individual drivers for carrier companies
export const drivers = pgTable("drivers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  carrierId: integer("carrier_id").references(() => carriers.id),
  userId: integer("user_id").references(() => users.id), // Optional link to users table for unified auth
  
  // CRM2 Integration fields
  code: varchar("code", { length: 20 }), // Human-readable ID from CRM2 (e.g., "SLT-00001")
  crm2ExternalId: integer("crm2_external_id"), // External ID from CRM2 HR Platform (legacy)
  source: varchar("source", { length: 20 }).default("manual"), // 'manual' | 'crm2' - data source
  
  // Personal information
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  phones: text("phones"), // JSON array of phone numbers from CRM2
  password: text("password"), // Hashed password for mobile app login
  gender: varchar("gender", { length: 10 }), // male, female
  hiredAt: timestamp("hired_at"), // Hire date from CRM2
  
  // Driver status
  status: varchar("status", { length: 20 }).default("out_of_service"), // in_service, out_of_service, on_break, busy, active (for newly onboarded)
  
  // Driver type for HOS calculations
  driverType: varchar("driver_type", { length: 10 }).default("solo"), // solo, team
  driverNotes: text("driver_notes"), // Dispatcher notes about driver preferences, restrictions
  
  // License information
  licenseNumber: varchar("license_number", { length: 50 }),
  licenseExpiry: timestamp("license_expiry"),
  licenseState: varchar("license_state", { length: 2 }), // State code (IL, CA, TX, etc.)
  licenseClass: varchar("license_class", { length: 10 }), // License class
  cdlClass: varchar("cdl_class", { length: 10 }), // A, B, C (deprecated, use licenseClass)
  endorsements: text("endorsements"), // JSON array: ["Hazmat", "Tanker", "Doubles/Triples"]
  
  // Personal details (for onboarding)
  dateOfBirth: timestamp("date_of_birth"),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 10 }),
  
  // Current vehicle assignment
  currentVehicleId: integer("current_vehicle_id").references(() => vehicles.id),
  
  // Current unit assignment
  currentUnitId: integer("current_unit_id").references(() => units.id),
  
  // Dispatcher team assignment
  assignedDispatcherId: integer("assigned_dispatcher_id").references(() => users.id),
  
  // Documents
  licenseDocumentUrl: varchar("license_document_url", { length: 255 }),
  medicalCertUrl: varchar("medical_cert_url", { length: 255 }),
  dotMedicalExpiry: timestamp("dot_medical_expiry"), // DOT medical certificate expiration
  
  // Statistics
  totalTrips: integer("total_trips").default(0),
  completedTrips: integer("completed_trips").default(0),
  rating: real("rating").default(5.0),
  
  // Authentication token for mobile app
  authToken: varchar("auth_token", { length: 500 }), // JWT token
  lastLoginAt: timestamp("last_login_at"),
  
  // Soft delete
  isDeleted: boolean("is_deleted").default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const driversRelations = relations(drivers, ({ one }) => ({
  carrier: one(carriers, {
    fields: [drivers.carrierId],
    references: [carriers.id],
  }),
  user: one(users, {
    fields: [drivers.userId],
    references: [users.id],
  }),
  currentVehicle: one(vehicles, {
    fields: [drivers.currentVehicleId],
    references: [vehicles.id],
  }),
  currentUnit: one(units, {
    fields: [drivers.currentUnitId],
    references: [units.id],
  }),
  assignedDispatcher: one(users, {
    fields: [drivers.assignedDispatcherId],
    references: [users.id],
  }),
}));

export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
});

export const selectDriverSchema = createSelectSchema(drivers);

// Units table - fleet management units (driver + vehicle pairs)
export const units = pgTable("units", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  
  // CRM2 Integration fields
  code: varchar("code", { length: 20 }), // Human-readable ID from CRM2 (e.g., "SLT-U001")
  crm2ExternalId: integer("crm2_external_id"), // External ID from CRM2 HR Platform (Vehicle ID in CRM2, legacy)
  source: varchar("source", { length: 20 }).default("manual"), // 'manual' | 'crm2' - data source
  
  // Unit identifier
  unitNumber: varchar("unit_number", { length: 20 }).notNull(), // "126", "A1", etc. (1-20 chars, any symbols)
  
  // Current assignments (nullable - can be unassigned)
  currentDriverId: integer("current_driver_id").references(() => drivers.id),
  secondDriverId: integer("second_driver_id").references(() => drivers.id), // Team driver (second driver)
  currentVehicleId: integer("current_vehicle_id").references(() => vehicles.id),
  
  // Status
  status: varchar("status", { length: 20 }).notNull().default("available"), // available, not_available, in_bid, on_load, locked
  lastBidAt: timestamp("last_bid_at"), // For "In bid" 15-minute indicator
  
  // Notes and responsible dispatcher
  notes: varchar("notes", { length: 120 }), // Dispatcher notes (0-120 chars)
  notesUpdatedAt: timestamp("notes_updated_at"), // For showing last edit time
  responsibleDispatcherId: integer("responsible_dispatcher_id").references(() => users.id),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  uniqueUnitNumber: unique().on(table.organizationId, table.unitNumber),
}));

export const unitsRelations = relations(units, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [units.organizationId],
    references: [organizations.id],
  }),
  currentDriver: one(drivers, {
    fields: [units.currentDriverId],
    references: [drivers.id],
  }),
  secondDriver: one(drivers, {
    fields: [units.secondDriverId],
    references: [drivers.id],
  }),
  currentVehicle: one(vehicles, {
    fields: [units.currentVehicleId],
    references: [vehicles.id],
  }),
  responsibleDispatcher: one(users, {
    fields: [units.responsibleDispatcherId],
    references: [users.id],
  }),
  history: many(unitHistory),
}));

// Unit History table - audit log for unit changes
export const unitHistory = pgTable("unit_history", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  unitId: integer("unit_id").notNull().references(() => units.id),
  userId: integer("user_id").references(() => users.id), // Nullable for driver actions
  
  // Change details
  action: varchar("action", { length: 50 }).notNull(), // status_changed, driver_assigned, vehicle_assigned, notes_updated, etc
  fieldName: varchar("field_name", { length: 50 }),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  description: text("description"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const unitHistoryRelations = relations(unitHistory, ({ one }) => ({
  unit: one(units, {
    fields: [unitHistory.unitId],
    references: [units.id],
  }),
  user: one(users, {
    fields: [unitHistory.userId],
    references: [users.id],
  }),
}));

export const insertUnitSchema = createInsertSchema(units).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectUnitSchema = createSelectSchema(units);

export const insertUnitHistorySchema = createInsertSchema(unitHistory).omit({
  id: true,
  createdAt: true,
});

export const selectUnitHistorySchema = createSelectSchema(unitHistory);

// Events table - system event stream for real-time notifications
export const events = pgTable("events", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  type: varchar("type", { length: 50 }).notNull(), // new_offer, driver_assigned, vehicle_alert, user_bid, status_change
  entityType: varchar("entity_type", { length: 50 }), // offer, order, vehicle, bid
  entityId: integer("entity_id"), // ID of related entity
  userId: integer("user_id").references(() => users.id), // User who triggered event (nullable for system events)
  data: jsonb("data").notNull(), // Event-specific data (offer details, alert info, etc)
  isArchived: boolean("is_archived").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const eventsRelations = relations(events, ({ one }) => ({
  organization: one(organizations, {
    fields: [events.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [events.userId],
    references: [users.id],
  }),
}));

// Notifications table - user notifications for bids, orders, and messages
export const notifications = pgTable("notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id).notNull(), // Multi-tenant isolation
  userId: integer("user_id").references(() => users.id).notNull(), // Target user
  
  // Notification type and content
  type: varchar("type", { length: 50 }).notNull(), // bid_status, order_status, broker_message, driver_message
  category: varchar("category", { length: 50 }), // For future filtering: broker_reply, new_offer, bid_status, etc.
  title: varchar("title", { length: 255 }).notNull(), // "New message from broker"
  message: text("message").notNull(), // "XYZ Logistics replied to bid #123"
  
  // Links to related entities
  bidId: integer("bid_id").references(() => bids.id),
  orderId: integer("order_id").references(() => orders.id),
  offerId: integer("offer_id").references(() => offers.id),
  brokerMessageId: integer("broker_message_id").references(() => brokerMessages.id),
  
  // Navigation URL (optional, for quick links)
  actionUrl: varchar("action_url", { length: 500 }),
  
  // Read status
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  organization: one(organizations, {
    fields: [notifications.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  bid: one(bids, {
    fields: [notifications.bidId],
    references: [bids.id],
  }),
  order: one(orders, {
    fields: [notifications.orderId],
    references: [orders.id],
  }),
  offer: one(offers, {
    fields: [notifications.offerId],
    references: [offers.id],
  }),
  brokerMessage: one(brokerMessages, {
    fields: [notifications.brokerMessageId],
    references: [brokerMessages.id],
  }),
}));

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const selectNotificationSchema = createSelectSchema(notifications);

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

// Notification Reads table - tracks individual read status for multi-user notifications (auto-bids)
export const notificationReads = pgTable("notification_reads", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").references(() => users.id).notNull(), // User who read the notification
  brokerMessageId: integer("broker_message_id").references(() => brokerMessages.id).notNull(), // The broker message that was read
  readAt: timestamp("read_at").notNull().defaultNow(),
}, (table) => ({
  userMessageUnique: unique().on(table.userId, table.brokerMessageId), // Prevent duplicate read entries
}));

export const notificationReadsRelations = relations(notificationReads, ({ one }) => ({
  user: one(users, {
    fields: [notificationReads.userId],
    references: [users.id],
  }),
  brokerMessage: one(brokerMessages, {
    fields: [notificationReads.brokerMessageId],
    references: [brokerMessages.id],
  }),
}));

export const insertNotificationReadSchema = createInsertSchema(notificationReads).omit({
  id: true,
  readAt: true,
});

export type NotificationRead = typeof notificationReads.$inferSelect;
export type InsertNotificationRead = z.infer<typeof insertNotificationReadSchema>;

// Loads table - for Brokerage API postLoad/getLoad compatibility
export const loads = pgTable("loads", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  
  // Pickup information
  pickUpAt: text("pick_up_at").notNull(),
  pickUpAtGeo: real("pick_up_at_geo").array(), // [lat, lon]
  asap: boolean("asap").notNull().default(false),
  pickUpDate: timestamp("pick_up_date"),
  
  // Delivery information
  deliverTo: text("deliver_to").notNull(),
  deliverToGeo: real("deliver_to_geo").array(), // [lat, lon]
  direct: boolean("direct").notNull().default(false),
  deliveryDate: timestamp("delivery_date"),
  
  // Cargo details
  pieces: integer("pieces").default(0),
  weight: integer("weight").default(0),
  hazardous: boolean("hazardous").notNull().default(false),
  stackable: boolean("stackable").notNull().default(false),
  dockLevel: boolean("dock_level").notNull().default(false),
  
  // Vehicle and pricing
  vehicleType: varchar("vehicle_type", { length: 50 }).notNull(), // SMALL STRAIGHT, LARGE STRAIGHT, CARGO VAN
  pays: integer("pays"), // Payment amount
  
  // Customer contact
  company: varchar("company", { length: 200 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  contactName: varchar("contact_name", { length: 100 }),
  contactPhone: varchar("contact_phone", { length: 20 }),
  contactEmail: varchar("contact_email", { length: 255 }),
  
  // Additional info
  notes: text("notes"),
  miles: integer("miles"), // Distance in miles
  dims: real("dims").array(), // [length, width, height] in inches
  suggestedTruck: varchar("suggested_truck", { length: 50 }),
  fastLoad: boolean("fast_load").default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const loadsRelations = relations(loads, ({ many }) => ({
  loadBids: many(loadBids),
}));

// Load Bids - bids on loads from Brokerage API
export const loadBids = pgTable("load_bids", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  loadId: integer("load_id").notNull().references(() => loads.id),
  brokerPrice: integer("broker_price").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const loadBidsRelations = relations(loadBids, ({ one }) => ({
  load: one(loads, {
    fields: [loadBids.loadId],
    references: [loads.id],
  }),
}));

// Zod schemas for validation
export const insertOrganizationSchema = createInsertSchema(organizations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}) as any;

export const insertBrokerMessageSchema = createInsertSchema(brokerMessages).omit({
  id: true,
  createdAt: true,
}) as any;

export const insertDriverMessageSchema = createInsertSchema(driverMessages).omit({
  id: true,
  createdAt: true,
  readAt: true,
}) as any;

export const insertUserSchema = createInsertSchema(users, {
  email: z.string().email(),
  password: z.string().min(6),
}) as any;

export const insertOrderSchema = createInsertSchema(orders) as any;
export const insertOrderLocationSchema = createInsertSchema(orderLocations) as any;
export const insertOrderDocumentSchema = createInsertSchema(orderDocuments) as any;

export const insertOfferSchema = createInsertSchema(offers) as any;

// Manual offer creation schema (dispatcher creates offers manually)
export const createManualOfferSchema = z.object({
  // Required fields
  pickupAddress: z.string().min(1, "Pickup address is required"),
  deliveryAddress: z.string().min(1, "Delivery address is required"),
  pickupDate: z.string().min(1, "Pickup date is required"),
  deliveryDate: z.string().min(1, "Delivery date is required"),
  vehicleRequired: z.string().min(1, "Vehicle type is required"),
  
  // Optional pickup/delivery geo data
  pickupLat: z.number().optional(),
  pickupLng: z.number().optional(),
  pickupCity: z.string().optional(),
  pickupState: z.string().optional(),
  deliveryLat: z.number().optional(),
  deliveryLng: z.number().optional(),
  deliveryCity: z.string().optional(),
  deliveryState: z.string().optional(),
  
  // Cargo details (optional)
  cargoDescription: z.string().optional(),
  cargoWeight: z.number().positive("Weight must be positive").optional(),
  cargoDimensions: z.string().optional(),
  palletCount: z.number().int().positive("Pallet count must be positive").optional(),
  
  // Pricing (optional)
  price: z.number().positive("Price must be positive").optional(),
  distanceMiles: z.number().positive().optional(),
  
  // Broker info - either existing broker ID or new broker details
  brokerId: z.number().optional(),
  brokerName: z.string().optional(),
  brokerEmail: z.string().email("Invalid email").optional(),
  brokerPhone: z.string().optional(),
  brokerCompany: z.string().optional(),
}).refine(
  (data) => data.brokerId || data.brokerEmail,
  {
    message: "Either select an existing broker or provide broker email",
    path: ["brokerEmail"],
  }
);

export const insertBidSchema = createInsertSchema(bids) as any;

export const insertCarrierSchema = createInsertSchema(carriers) as any;

export const insertBrokerSchema = createInsertSchema(brokers, {
  email: z.string().email(),
}) as any;

export const insertFavoriteBrokerSchema = createInsertSchema(favoriteBrokers).omit({
  id: true,
  createdAt: true,
}) as any;

export const insertShipmentSchema = createInsertSchema(shipments) as any;

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
}) as any;

export const insertOwnerSchema = createInsertSchema(owners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}) as any;

export const insertEventSchema = createInsertSchema(events) as any;

export const insertLoadSchema = createInsertSchema(loads) as any;
export const insertLoadBidSchema = createInsertSchema(loadBids) as any;

// Select schemas
export const selectOrganizationSchema = createSelectSchema(organizations);
export const selectBrokerMessageSchema = createSelectSchema(brokerMessages);
export const selectUserSchema = createSelectSchema(users);
export const selectOrderSchema = createSelectSchema(orders);
export const selectOrderLocationSchema = createSelectSchema(orderLocations);
export const selectOrderDocumentSchema = createSelectSchema(orderDocuments);
export const selectOfferSchema = createSelectSchema(offers);
export const selectBidSchema = createSelectSchema(bids);
export const selectCarrierSchema = createSelectSchema(carriers);
export const selectBrokerSchema = createSelectSchema(brokers);
export const selectShipmentSchema = createSelectSchema(shipments);
export const selectVehicleSchema = createSelectSchema(vehicles);
export const selectOwnerSchema = createSelectSchema(owners);
export const selectEventSchema = createSelectSchema(events);
export const selectLoadSchema = createSelectSchema(loads);
export const selectLoadBidSchema = createSelectSchema(loadBids);

// Gmail tokens table for OAuth2
export const gmailTokens = pgTable("gmail_tokens", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").references(() => organizations.id), // Multi-tenant support
  userId: integer("user_id").notNull().references(() => users.id),
  email: text("email"), // Gmail email address of the authorized account
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  scope: text("scope").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  
  // Auto-dispatch pool rotation fields
  isAutoDispatchPool: boolean("is_auto_dispatch_pool").default(false), // Part of rotation pool
  isPrimaryReplyEmail: boolean("is_primary_reply_email").default(false), // Main email for replies
  dailySentCount: integer("daily_sent_count").default(0), // Emails sent today
  dailySentResetAt: timestamp("daily_sent_reset_at"), // When to reset counter
  tokenStatus: varchar("token_status", { length: 20 }).default("active"), // 'active' | 'expired' | 'invalid'
  lastError: text("last_error"), // Last error message for debugging
});

export const gmailTokensRelations = relations(gmailTokens, ({ one }) => ({
  user: one(users, {
    fields: [gmailTokens.userId],
    references: [users.id],
  }),
}));

export const insertGmailTokenSchema = createInsertSchema(gmailTokens) as any;

export const selectGmailTokenSchema = createSelectSchema(gmailTokens);

// Dispatch Settings table - auto-dispatch configuration per organization
export const dispatchSettings = pgTable("dispatch_settings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").notNull().unique().references(() => organizations.id),
  
  // Auto-dispatch mode
  autoMode: varchar("auto_mode", { length: 20 }).notNull().default("manual"), // 'full', 'semi', 'manual'
  
  // Distance filter for vehicle selection (in miles)
  distanceFilterMiles: integer("distance_filter_miles").notNull().default(200),
  
  // Unified Pricing Engine v2.0 - Dispatcher margin (10-15%)
  dispatcherMarginPercent: real("dispatcher_margin_percent").notNull().default(12.0), // Our dispatcher margin (10-15%)
  
  // Email settings
  sendEmailImmediately: boolean("send_email_immediately").notNull().default(true), // Send email to broker immediately with bid
  emailSignature: text("email_signature").notNull().default("Best regards,\nFalcon AI TMS Dispatch Team"), // Organization-specific email signature
  
  // Auto-dispatch user ID - all auto-dispatch emails will be sent from this user's Gmail account
  // This ensures consistent email threading for automated bids
  autoDispatchUserId: integer("auto_dispatch_user_id").references(() => users.id),
  
  // Email pool rotation settings
  enablePoolRotation: boolean("enable_pool_rotation").default(false), // Enable rotation between multiple Gmail accounts
  poolDailyLimit: integer("pool_daily_limit").default(450), // Max emails per account before switching (reserve 50 for replies)
  notifyOnTokenExpiry: boolean("notify_on_token_expiry").default(true), // Send email notification when token expires
  bccArchiveEmail: text("bcc_archive_email"), // Optional BCC for all auto-dispatch emails
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const dispatchSettingsRelations = relations(dispatchSettings, ({ one }) => ({
  organization: one(organizations, {
    fields: [dispatchSettings.organizationId],
    references: [organizations.id],
  }),
  autoDispatchUser: one(users, {
    fields: [dispatchSettings.autoDispatchUserId],
    references: [users.id],
  }),
}));

export const insertDispatchSettingsSchema = createInsertSchema(dispatchSettings) as any;

export const selectDispatchSettingsSchema = createSelectSchema(dispatchSettings);

// Email Notifications table - system notifications for admins about auto-dispatch issues
export const emailNotifications = pgTable("email_notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  type: varchar("type", { length: 50 }).notNull(), // 'token_expired' | 'all_tokens_invalid' | 'pool_limit_reached' | 'daily_summary'
  title: text("title").notNull(),
  message: text("message").notNull(),
  metadata: jsonb("metadata"), // Additional data (tokenId, email, etc.)
  isRead: boolean("is_read").default(false),
  emailSentAt: timestamp("email_sent_at"), // When email notification was sent (null if not sent)
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const emailNotificationsRelations = relations(emailNotifications, ({ one }) => ({
  organization: one(organizations, {
    fields: [emailNotifications.organizationId],
    references: [organizations.id],
  }),
}));

export const insertEmailNotificationSchema = createInsertSchema(emailNotifications) as any;
export const selectEmailNotificationSchema = createSelectSchema(emailNotifications);

// Driver Onboarding Sessions - tracks AI-assisted driver registration process
export const driverOnboardingSessions = pgTable("driver_onboarding_sessions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  sessionId: varchar("session_id", { length: 100 }).notNull().unique(),
  dispatcherId: integer("dispatcher_id").notNull().references(() => users.id),
  carrierId: integer("carrier_id").references(() => carriers.id),
  
  // Driver reference - null for new driver creation, set for supplementing existing profiles
  driverId: integer("driver_id").references(() => drivers.id),
  
  // Extracted structured data from documents (stored as JSON)
  structuredDraft: jsonb("structured_draft"), // Partial driver data being collected
  
  // Session status
  status: varchar("status", { length: 20 }).notNull().default("uploading"), // uploading, analyzing, confirming, completed, cancelled
  
  // Conversation history with AI agent
  conversationHistory: jsonb("conversation_history").default(sql`'[]'::jsonb`),
  
  // Created driver ID (set when onboarding completes - only for new driver sessions)
  createdDriverId: integer("created_driver_id").references(() => drivers.id),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const driverOnboardingSessionsRelations = relations(driverOnboardingSessions, ({ one, many }) => ({
  dispatcher: one(users, {
    fields: [driverOnboardingSessions.dispatcherId],
    references: [users.id],
  }),
  carrier: one(carriers, {
    fields: [driverOnboardingSessions.carrierId],
    references: [carriers.id],
  }),
  driver: one(drivers, {
    fields: [driverOnboardingSessions.driverId],
    references: [drivers.id],
  }),
  createdDriver: one(drivers, {
    fields: [driverOnboardingSessions.createdDriverId],
    references: [drivers.id],
  }),
  documents: many(driverDocuments),
}));

export const insertDriverOnboardingSessionSchema = createInsertSchema(driverOnboardingSessions).omit({ id: true, createdAt: true, updatedAt: true });
export const selectDriverOnboardingSessionSchema = createSelectSchema(driverOnboardingSessions);

// Driver Documents - stores metadata for uploaded driver documents
export const driverDocuments = pgTable("driver_documents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  
  // Links to driver (nullable until onboarding completes)
  driverId: integer("driver_id").references(() => drivers.id),
  
  // Links to onboarding session
  sessionId: integer("session_id").references(() => driverOnboardingSessions.id),
  
  // Document type
  documentType: varchar("document_type", { length: 50 }).notNull(), // cdl, medical_certificate, passport, background_check, photo_id, vehicle_registration
  
  // Storage location (path in Object Storage)
  storageKey: varchar("storage_key", { length: 500 }).notNull(),
  
  // File metadata
  fileName: varchar("file_name", { length: 255 }),
  fileSize: integer("file_size"), // bytes
  mimeType: varchar("mime_type", { length: 100 }),
  
  // Verification status
  verified: boolean("verified").default(false),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: integer("verified_by").references(() => users.id),
  
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const driverDocumentsRelations = relations(driverDocuments, ({ one }) => ({
  driver: one(drivers, {
    fields: [driverDocuments.driverId],
    references: [drivers.id],
  }),
  session: one(driverOnboardingSessions, {
    fields: [driverDocuments.sessionId],
    references: [driverOnboardingSessions.id],
  }),
  verifier: one(users, {
    fields: [driverDocuments.verifiedBy],
    references: [users.id],
  }),
}));

export const insertDriverDocumentSchema = createInsertSchema(driverDocuments).omit({ id: true, uploadedAt: true });
export const selectDriverDocumentSchema = createSelectSchema(driverDocuments);

// Validation schema for draft driver data (used during onboarding)
export const driverOnboardingDraftSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().max(150).optional(),
  phone: z.string().max(20).optional(),
  licenseNumber: z.string().max(50).optional(),
  licenseState: z.string().length(2).optional(),
  licenseClass: z.string().max(10).optional(),
  licenseExpiryDate: z.string().or(z.date()).optional(),
  dateOfBirth: z.string().or(z.date()).optional(),
  address: z.string().optional(),
  city: z.string().max(100).optional(),
  state: z.string().length(2).optional(),
  zipCode: z.string().max(10).optional(),
  dotMedicalExpiry: z.string().or(z.date()).optional(),
  confidence: z.record(z.number().min(0).max(1)).optional(), // Field-level confidence scores
  missingFields: z.array(z.string()).optional(), // List of required fields not extracted
});

// TypeScript types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type Offer = typeof offers.$inferSelect;

// Extended type for offers with joined broker data
export type OfferWithBroker = Offer & {
  broker?: Broker | null;
};

export type InsertBid = z.infer<typeof insertBidSchema>;
export type Bid = typeof bids.$inferSelect;

export type InsertCarrier = z.infer<typeof insertCarrierSchema>;
export type Carrier = typeof carriers.$inferSelect;

export type InsertBroker = z.infer<typeof insertBrokerSchema>;
export type Broker = typeof brokers.$inferSelect;

export type InsertFavoriteBroker = z.infer<typeof insertFavoriteBrokerSchema>;
export type FavoriteBroker = typeof favoriteBrokers.$inferSelect;

export type InsertShipment = z.infer<typeof insertShipmentSchema>;
export type Shipment = typeof shipments.$inferSelect;

export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Vehicle = typeof vehicles.$inferSelect;

export type InsertOwner = z.infer<typeof insertOwnerSchema>;
export type Owner = typeof owners.$inferSelect;

export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type Driver = typeof drivers.$inferSelect;

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

export type InsertOrderLocation = z.infer<typeof insertOrderLocationSchema>;
export type OrderLocation = typeof orderLocations.$inferSelect;

export type InsertOrderDocument = z.infer<typeof insertOrderDocumentSchema>;
export type OrderDocument = typeof orderDocuments.$inferSelect;

export type InsertLoad = z.infer<typeof insertLoadSchema>;
export type Load = typeof loads.$inferSelect;

export type InsertLoadBid = z.infer<typeof insertLoadBidSchema>;
export type LoadBid = typeof loadBids.$inferSelect;

export type InsertGmailToken = z.infer<typeof insertGmailTokenSchema>;
export type GmailToken = typeof gmailTokens.$inferSelect;

export type InsertDispatchSettings = z.infer<typeof insertDispatchSettingsSchema>;
export type DispatchSettings = typeof dispatchSettings.$inferSelect;

export type InsertEmailNotification = z.infer<typeof insertEmailNotificationSchema>;
export type EmailNotification = typeof emailNotifications.$inferSelect;

export type InsertDriverOnboardingSession = z.infer<typeof insertDriverOnboardingSessionSchema>;
export type DriverOnboardingSession = typeof driverOnboardingSessions.$inferSelect;

export type InsertDriverDocument = z.infer<typeof insertDriverDocumentSchema>;
export type DriverDocument = typeof driverDocuments.$inferSelect;

export type DriverOnboardingDraft = z.infer<typeof driverOnboardingDraftSchema>;

// Vehicle Onboarding Sessions - tracks AI-assisted vehicle registration process
export const vehicleOnboardingSessions = pgTable("vehicle_onboarding_sessions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  sessionId: varchar("session_id", { length: 100 }).notNull().unique(),
  dispatcherId: integer("dispatcher_id").notNull().references(() => users.id),
  carrierId: integer("carrier_id").references(() => carriers.id),
  
  // Vehicle reference - null for new vehicle creation, set for supplementing existing vehicles
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  
  // Extracted structured data from documents (stored as JSON)
  structuredDraft: jsonb("structured_draft"), // Partial vehicle data being collected
  
  // Session status
  status: varchar("status", { length: 20 }).notNull().default("uploading"), // uploading, analyzing, confirming, completed, cancelled
  
  // Conversation history with AI agent
  conversationHistory: jsonb("conversation_history").default(sql`'[]'::jsonb`),
  
  // Created vehicle ID (set when onboarding completes - only for new vehicle sessions)
  createdVehicleId: integer("created_vehicle_id").references(() => vehicles.id),
  
  // Assigned driver ID (for connecting driver during vehicle creation)
  assignedDriverId: integer("assigned_driver_id").references(() => drivers.id),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const vehicleOnboardingSessionsRelations = relations(vehicleOnboardingSessions, ({ one, many }) => ({
  dispatcher: one(users, {
    fields: [vehicleOnboardingSessions.dispatcherId],
    references: [users.id],
  }),
  carrier: one(carriers, {
    fields: [vehicleOnboardingSessions.carrierId],
    references: [carriers.id],
  }),
  vehicle: one(vehicles, {
    fields: [vehicleOnboardingSessions.vehicleId],
    references: [vehicles.id],
  }),
  createdVehicle: one(vehicles, {
    fields: [vehicleOnboardingSessions.createdVehicleId],
    references: [vehicles.id],
  }),
  assignedDriver: one(drivers, {
    fields: [vehicleOnboardingSessions.assignedDriverId],
    references: [drivers.id],
  }),
  documents: many(vehicleDocuments),
}));

export const insertVehicleOnboardingSessionSchema = createInsertSchema(vehicleOnboardingSessions).omit({ id: true, createdAt: true, updatedAt: true });
export const selectVehicleOnboardingSessionSchema = createSelectSchema(vehicleOnboardingSessions);

// Vehicle Documents - stores metadata for uploaded vehicle documents
export const vehicleDocuments = pgTable("vehicle_documents", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  
  // Links to vehicle (nullable until onboarding completes)
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  
  // Links to onboarding session
  sessionId: integer("session_id").references(() => vehicleOnboardingSessions.id),
  
  // Document type
  documentType: varchar("document_type", { length: 50 }).notNull(), // registration, insurance, vin_photo, dot_inspection, title, lease_agreement
  
  // Storage location (path in Object Storage)
  storageKey: varchar("storage_key", { length: 500 }).notNull(),
  
  // File metadata
  fileName: varchar("file_name", { length: 255 }),
  fileSize: integer("file_size"), // bytes
  mimeType: varchar("mime_type", { length: 100 }),
  
  // Verification status
  verified: boolean("verified").default(false),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: integer("verified_by").references(() => users.id),
  
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const vehicleDocumentsRelations = relations(vehicleDocuments, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleDocuments.vehicleId],
    references: [vehicles.id],
  }),
  session: one(vehicleOnboardingSessions, {
    fields: [vehicleDocuments.sessionId],
    references: [vehicleOnboardingSessions.id],
  }),
  verifier: one(users, {
    fields: [vehicleDocuments.verifiedBy],
    references: [users.id],
  }),
}));

export const insertVehicleDocumentSchema = createInsertSchema(vehicleDocuments).omit({ id: true, uploadedAt: true });
export const selectVehicleDocumentSchema = createSelectSchema(vehicleDocuments);

// Validation schema for draft vehicle data (used during onboarding)
export const vehicleOnboardingDraftSchema = z.object({
  vin: z.string().min(1).max(50).optional(),
  make: z.string().max(50).optional(),
  model: z.string().max(100).optional(),
  year: z.number().int().min(1900).max(2100).optional(),
  licensePlate: z.string().max(20).optional(),
  licensePlateState: z.string().length(2).optional(),
  color: z.string().max(50).optional(),
  
  // Insurance information
  insuranceCompany: z.string().max(200).optional(),
  insurancePolicy: z.string().max(100).optional(),
  insuranceExpiry: z.string().or(z.date()).optional(),
  
  // Registration information
  registrationNumber: z.string().max(100).optional(),
  registrationState: z.string().length(2).optional(),
  registrationExpiry: z.string().or(z.date()).optional(),
  
  // DOT inspection
  dotInspectionDate: z.string().or(z.date()).optional(),
  dotInspectionExpiry: z.string().or(z.date()).optional(),
  
  // Vehicle specifications
  vehicleType: z.string().max(50).optional(), // cargo_van, sprinter, box_truck, etc
  payloadLbs: z.number().optional(),
  
  // Driver assignment
  assignedDriverId: z.number().int().positive().optional(),
  
  // AI metadata
  confidence: z.record(z.number().min(0).max(1)).optional(), // Field-level confidence scores
  missingFields: z.array(z.string()).optional(), // List of required fields not extracted
});

export type InsertVehicleOnboardingSession = z.infer<typeof insertVehicleOnboardingSessionSchema>;
export type VehicleOnboardingSession = typeof vehicleOnboardingSessions.$inferSelect;

export type InsertVehicleDocument = z.infer<typeof insertVehicleDocumentSchema>;
export type VehicleDocument = typeof vehicleDocuments.$inferSelect;

export type VehicleOnboardingDraft = z.infer<typeof vehicleOnboardingDraftSchema>;

// Payments Zod schemas
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, updatedAt: true });
export const selectPaymentSchema = createSelectSchema(payments);

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Order History Zod schemas
export const insertOrderHistorySchema = createInsertSchema(orderHistory).omit({ id: true, createdAt: true });
export const selectOrderHistorySchema = createSelectSchema(orderHistory);

export type InsertOrderHistory = z.infer<typeof insertOrderHistorySchema>;
export type OrderHistory = typeof orderHistory.$inferSelect;

// Pricing Audits Zod schemas
export const insertPricingAuditSchema = createInsertSchema(pricingAudits).omit({ id: true, createdAt: true });
export const selectPricingAuditSchema = createSelectSchema(pricingAudits);

export type InsertPricingAudit = z.infer<typeof insertPricingAuditSchema>;
export type PricingAudit = typeof pricingAudits.$inferSelect;

// Organizations types
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;
export type Organization = typeof organizations.$inferSelect;

// Broker Messages types
export type InsertBrokerMessage = z.infer<typeof insertBrokerMessageSchema>;
export type BrokerMessage = typeof brokerMessages.$inferSelect;

// Driver Messages types
export type InsertDriverMessage = z.infer<typeof insertDriverMessageSchema>;
export type DriverMessage = typeof driverMessages.$inferSelect;

// Units types
export type InsertUnit = z.infer<typeof insertUnitSchema>;
export type Unit = typeof units.$inferSelect;

// Unit History types
export type InsertUnitHistory = z.infer<typeof insertUnitHistorySchema>;
export type UnitHistory = typeof unitHistory.$inferSelect;

// Geocode Cache - persistent cache for Google Geocoding API results
export const geocodeCache = pgTable("geocode_cache", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 10 }).notNull(),
  zip: varchar("zip", { length: 10 }),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  formattedAddress: text("formatted_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  cityStateUnique: unique("geocode_cache_city_state_unique").on(table.city, table.state),
}));

export const insertGeocodeCacheSchema = createInsertSchema(geocodeCache).omit({ id: true, createdAt: true });
export type InsertGeocodeCache = z.infer<typeof insertGeocodeCacheSchema>;
export type GeocodeCache = typeof geocodeCache.$inferSelect;

// ============================================================================
// ACCOUNTING RECORDS - Financial records for completed orders (accounting integration)
// ============================================================================
export const accountingRecords = pgTable("accounting_records", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  
  // Status: 0 = pending, 1 = sent to accounting, 2 = paid
  status: integer("status").notNull().default(0),
  
  // External identifiers
  sylNumber: varchar("syl_number", { length: 50 }),
  rNumber: integer("r_number"),
  netSuite: varchar("net_suite", { length: 100 }),
  
  // Dates
  regDate: date("reg_date").notNull(),
  week: date("week").notNull(), // Monday of the delivery week for grouping
  
  // Load info
  loadCount: integer("load_count").default(1),
  comment: text("comment"),
  
  // Dispatcher info
  dispatcherId: integer("dispatcher_id").references(() => users.id),
  dispatcherPercentage: real("dispatcher_percentage"),
  
  // Payment terms
  isFactoring: boolean("is_factoring").default(false),
  quickPay: boolean("quick_pay").default(false),
  directPayment: boolean("direct_payment").default(false),
  
  // Unit and driver info (denormalized for accounting)
  unitNumber: varchar("unit_number", { length: 50 }),
  driverName: varchar("driver_name", { length: 200 }),
  ownerOperatorBusinessName: varchar("owner_operator_business_name", { length: 200 }),
  
  // Brokerage
  brokerageName: varchar("brokerage_name", { length: 200 }),
  
  // Route info (denormalized)
  fromAddress: text("from_address"),
  fromState: varchar("from_state", { length: 10 }),
  fromDate: timestamp("from_date"),
  toAddress: text("to_address"),
  toState: varchar("to_state", { length: 10 }),
  toDate: timestamp("to_date"),
  
  // Financial
  miles: real("miles"),
  gross: real("gross"), // Broker price
  driverCost: real("driver_cost"),
  
  // Payment status
  driverIsPayed: boolean("driver_is_payed").default(false),
  
  // External finance system integration
  externalId: integer("external_id"), // ID from lolbackend.falcontmc.ai
  syncedAt: timestamp("synced_at"), // When synced to external system
  
  // Timestamps
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAccountingRecordSchema = createInsertSchema(accountingRecords).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAccountingRecord = z.infer<typeof insertAccountingRecordSchema>;
export type AccountingRecord = typeof accountingRecords.$inferSelect;

// ============================================================================
// SAVED FILTERS
// For saving Load Board filter presets per user
// ============================================================================

export const savedFilters = pgTable("saved_filters", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").notNull().references(() => users.id),
  organizationId: integer("organization_id").notNull().references(() => organizations.id),
  
  name: varchar("name", { length: 100 }).notNull(),
  filterData: jsonb("filter_data").notNull(), // JSON with all filter values
  isDefault: boolean("is_default").default(false), // Auto-load on page open
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSavedFilterSchema = createInsertSchema(savedFilters).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSavedFilter = z.infer<typeof insertSavedFilterSchema>;
export type SavedFilter = typeof savedFilters.$inferSelect;

// ============================================================================
// DISPATCH CONTEXT ANALYSIS TYPES
// Used for semi-auto dispatch approval to provide transparent decision rationale
// ============================================================================

/** Driver/Vehicle selection analysis */
export interface DriverSelectionAnalysis {
  vehicleId: number;
  vehicleNumber: string;
  vehicleType: string;
  driverId: number | null;
  driverName: string;
  driverType: 'solo' | 'team' | null;
  driverNotes: string | null;
  
  // Location analysis
  currentLocation: string | null;
  deadheadMiles: number;
  isMoving: boolean; // Based on recent GPS movement
  lastGpsUpdate: string | null;
  
  // Vehicle-cargo match
  vehicleTypeMatch: boolean;
  vehicleTypePriceImpact: string | null; // e.g. "+10% for heavy cargo"
  
  // Driver-load compatibility
  driverNotesMatch: string | null; // How driver notes relate to load notes
}

/** Cargo/Load fit analysis */
export interface LoadSuitabilityAnalysis {
  // Dimensions check
  cargoFits: boolean;
  cargoFitMargins: { length: number; width: number; height: number } | null;
  cargoFitIssues: string[];
  tightFit: boolean; // ≤2" margin
  wouldFitWithStackingDisabled: boolean | null;
  wouldFitWith2InchLess: boolean | null;
  
  // Weight check  
  weightFits: boolean;
  weightUtilization: number | null; // % of capacity
  weightMargin: number | null; // lbs remaining
  weightIssue: string | null;
  
  // Load notes breakdown
  loadNotesBreakdown: string[];
}

/** Timing and feasibility checks */
export interface TimingVerificationAnalysis {
  // PU/DEL timing
  pickupDate: string | null;
  deliveryDate: string | null;
  pickupTime: string | null;
  deliveryTime: string | null;
  isSameDay: boolean;
  isTodayOrTomorrow: 'today' | 'tomorrow' | 'future' | null;
  
  // ASAP/Direct check
  isAsapDirect: boolean;
  timeWindowHours: number | null;
  
  // HOS feasibility
  driveTimeHours: number;
  soloDriverCanComplete: boolean;
  soloDriverIssue: string | null;
  
  // Buffer timing
  canMakeDeliveryWith1HourBuffer: boolean;
  arrivalTimeEstimate: string | null;
  deliveryDeadline: string | null;
  bufferTimingIssue: string | null;
  
  // Airport detection
  pickupIsAirport: boolean;
  deliveryIsAirport: boolean;
  airportPremiumApplied: boolean;
}

/** Price breakdown for transparency */
export interface PricingBreakdownAnalysis {
  baseRatePerMile: number;
  distanceMiles: number;
  deadheadMiles: number;
  deadheadCost: number;
  
  // Multipliers
  weightMultiplier: number;
  vehicleTypeMultiplier: number;
  specialMultiplier: number;
  
  // Surcharges applied
  appliedSurcharges: string[];
  
  // Final prices
  driverCost: number;
  ourMargin: number;
  ourMarginPercent: number;
  brokerPrice: number;
  
  // Minimum guarantee
  minimumApplied: boolean;
  minimumGuarantee: number;
}

/** Complete dispatch context analysis */
export interface DispatchContextAnalysis {
  version: '2.1';
  generatedAt: string;
  
  driverSelection: DriverSelectionAnalysis;
  loadSuitability: LoadSuitabilityAnalysis;
  timing: TimingVerificationAnalysis;
  pricing: PricingBreakdownAnalysis;
  
  // Summary flags for quick review
  flags: {
    hasWarnings: boolean;
    hasBlockingIssues: boolean;
    warnings: string[];
    blockingIssues: string[];
  };
}
