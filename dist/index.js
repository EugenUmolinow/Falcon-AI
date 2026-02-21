var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  bids: () => bids,
  bidsRelations: () => bidsRelations,
  brokerMessages: () => brokerMessages,
  brokerMessagesRelations: () => brokerMessagesRelations,
  brokers: () => brokers,
  brokersRelations: () => brokersRelations,
  carriers: () => carriers,
  carriersRelations: () => carriersRelations,
  dispatchSettings: () => dispatchSettings,
  dispatchSettingsRelations: () => dispatchSettingsRelations,
  driverDocuments: () => driverDocuments,
  driverDocumentsRelations: () => driverDocumentsRelations,
  driverOnboardingDraftSchema: () => driverOnboardingDraftSchema,
  driverOnboardingSessions: () => driverOnboardingSessions,
  driverOnboardingSessionsRelations: () => driverOnboardingSessionsRelations,
  drivers: () => drivers,
  driversRelations: () => driversRelations,
  events: () => events,
  eventsRelations: () => eventsRelations,
  gmailTokens: () => gmailTokens,
  gmailTokensRelations: () => gmailTokensRelations,
  insertBidSchema: () => insertBidSchema,
  insertBrokerMessageSchema: () => insertBrokerMessageSchema,
  insertBrokerSchema: () => insertBrokerSchema,
  insertCarrierSchema: () => insertCarrierSchema,
  insertDispatchSettingsSchema: () => insertDispatchSettingsSchema,
  insertDriverDocumentSchema: () => insertDriverDocumentSchema,
  insertDriverOnboardingSessionSchema: () => insertDriverOnboardingSessionSchema,
  insertDriverSchema: () => insertDriverSchema,
  insertEventSchema: () => insertEventSchema,
  insertGmailTokenSchema: () => insertGmailTokenSchema,
  insertLoadBidSchema: () => insertLoadBidSchema,
  insertLoadSchema: () => insertLoadSchema,
  insertOfferSchema: () => insertOfferSchema,
  insertOrderDocumentSchema: () => insertOrderDocumentSchema,
  insertOrderHistorySchema: () => insertOrderHistorySchema,
  insertOrderLocationSchema: () => insertOrderLocationSchema,
  insertOrderSchema: () => insertOrderSchema,
  insertOrganizationSchema: () => insertOrganizationSchema,
  insertPaymentSchema: () => insertPaymentSchema,
  insertShipmentSchema: () => insertShipmentSchema,
  insertUserSchema: () => insertUserSchema,
  insertVehicleDocumentSchema: () => insertVehicleDocumentSchema,
  insertVehicleOnboardingSessionSchema: () => insertVehicleOnboardingSessionSchema,
  insertVehicleSchema: () => insertVehicleSchema,
  loadBids: () => loadBids,
  loadBidsRelations: () => loadBidsRelations,
  loads: () => loads,
  loadsRelations: () => loadsRelations,
  offers: () => offers,
  offersRelations: () => offersRelations,
  orderDocuments: () => orderDocuments,
  orderDocumentsRelations: () => orderDocumentsRelations,
  orderHistory: () => orderHistory,
  orderHistoryRelations: () => orderHistoryRelations,
  orderLocations: () => orderLocations,
  orderLocationsRelations: () => orderLocationsRelations,
  orders: () => orders,
  ordersRelations: () => ordersRelations,
  organizations: () => organizations,
  organizationsRelations: () => organizationsRelations,
  payments: () => payments,
  paymentsRelations: () => paymentsRelations,
  selectBidSchema: () => selectBidSchema,
  selectBrokerMessageSchema: () => selectBrokerMessageSchema,
  selectBrokerSchema: () => selectBrokerSchema,
  selectCarrierSchema: () => selectCarrierSchema,
  selectDispatchSettingsSchema: () => selectDispatchSettingsSchema,
  selectDriverDocumentSchema: () => selectDriverDocumentSchema,
  selectDriverOnboardingSessionSchema: () => selectDriverOnboardingSessionSchema,
  selectDriverSchema: () => selectDriverSchema,
  selectEventSchema: () => selectEventSchema,
  selectGmailTokenSchema: () => selectGmailTokenSchema,
  selectLoadBidSchema: () => selectLoadBidSchema,
  selectLoadSchema: () => selectLoadSchema,
  selectOfferSchema: () => selectOfferSchema,
  selectOrderDocumentSchema: () => selectOrderDocumentSchema,
  selectOrderHistorySchema: () => selectOrderHistorySchema,
  selectOrderLocationSchema: () => selectOrderLocationSchema,
  selectOrderSchema: () => selectOrderSchema,
  selectOrganizationSchema: () => selectOrganizationSchema,
  selectPaymentSchema: () => selectPaymentSchema,
  selectShipmentSchema: () => selectShipmentSchema,
  selectUserSchema: () => selectUserSchema,
  selectVehicleDocumentSchema: () => selectVehicleDocumentSchema,
  selectVehicleOnboardingSessionSchema: () => selectVehicleOnboardingSessionSchema,
  selectVehicleSchema: () => selectVehicleSchema,
  shipments: () => shipments,
  shipmentsRelations: () => shipmentsRelations,
  users: () => users,
  usersRelations: () => usersRelations,
  vehicleDocuments: () => vehicleDocuments,
  vehicleDocumentsRelations: () => vehicleDocumentsRelations,
  vehicleOnboardingDraftSchema: () => vehicleOnboardingDraftSchema,
  vehicleOnboardingSessions: () => vehicleOnboardingSessions,
  vehicleOnboardingSessionsRelations: () => vehicleOnboardingSessionsRelations,
  vehicles: () => vehicles,
  vehiclesRelations: () => vehiclesRelations
});
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
var organizations, organizationsRelations, users, usersRelations, orders, ordersRelations, orderLocations, orderLocationsRelations, orderDocuments, orderDocumentsRelations, payments, paymentsRelations, orderHistory, orderHistoryRelations, offers, offersRelations, bids, bidsRelations, carriers, carriersRelations, brokers, brokersRelations, brokerMessages, brokerMessagesRelations, shipments, shipmentsRelations, vehicles, vehiclesRelations, drivers, driversRelations, insertDriverSchema, selectDriverSchema, events, eventsRelations, loads, loadsRelations, loadBids, loadBidsRelations, insertOrganizationSchema, insertBrokerMessageSchema, insertUserSchema, insertOrderSchema, insertOrderLocationSchema, insertOrderDocumentSchema, insertOfferSchema, insertBidSchema, insertCarrierSchema, insertBrokerSchema, insertShipmentSchema, insertVehicleSchema, insertEventSchema, insertLoadSchema, insertLoadBidSchema, selectOrganizationSchema, selectBrokerMessageSchema, selectUserSchema, selectOrderSchema, selectOrderLocationSchema, selectOrderDocumentSchema, selectOfferSchema, selectBidSchema, selectCarrierSchema, selectBrokerSchema, selectShipmentSchema, selectVehicleSchema, selectEventSchema, selectLoadSchema, selectLoadBidSchema, gmailTokens, gmailTokensRelations, insertGmailTokenSchema, selectGmailTokenSchema, dispatchSettings, dispatchSettingsRelations, insertDispatchSettingsSchema, selectDispatchSettingsSchema, driverOnboardingSessions, driverOnboardingSessionsRelations, insertDriverOnboardingSessionSchema, selectDriverOnboardingSessionSchema, driverDocuments, driverDocumentsRelations, insertDriverDocumentSchema, selectDriverDocumentSchema, driverOnboardingDraftSchema, vehicleOnboardingSessions, vehicleOnboardingSessionsRelations, insertVehicleOnboardingSessionSchema, selectVehicleOnboardingSessionSchema, vehicleDocuments, vehicleDocumentsRelations, insertVehicleDocumentSchema, selectVehicleDocumentSchema, vehicleOnboardingDraftSchema, insertPaymentSchema, selectPaymentSchema, insertOrderHistorySchema, selectOrderHistorySchema;
var init_schema = __esm({
  "shared/schema.ts"() {
    "use strict";
    organizations = pgTable("organizations", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      name: varchar("name", { length: 200 }).notNull(),
      emailAddress: varchar("email_address", { length: 255 }),
      // Primary email for Gmail OAuth
      gmailConfigured: boolean("gmail_configured").default(false),
      // Whether Gmail OAuth is set up
      isActive: boolean("is_active").default(true),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    organizationsRelations = relations(organizations, ({ many }) => ({
      users: many(users),
      offers: many(offers),
      bids: many(bids),
      orders: many(orders),
      brokers: many(brokers),
      carriers: many(carriers),
      drivers: many(drivers),
      vehicles: many(vehicles)
    }));
    users = pgTable("users", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support (nullable for backward compatibility)
      username: varchar("username", { length: 100 }).notNull().unique(),
      email: varchar("email", { length: 255 }).notNull().unique(),
      password: text("password").notNull(),
      role: varchar("role", { length: 20 }).notNull().default("carrier"),
      // broker, carrier, admin (legacy) or dispatcher, tracker, full (new license system)
      licenseType: varchar("license_type", { length: 20 }).default("dispatcher"),
      // dispatcher, tracker, full
      companyName: varchar("company_name", { length: 200 }),
      phoneNumber: varchar("phone_number", { length: 20 }),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    usersRelations = relations(users, ({ many }) => ({
      orders: many(orders),
      offers: many(offers),
      bids: many(bids),
      carriers: many(carriers)
    }));
    orders = pgTable("orders", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      userId: integer("user_id").notNull().references(() => users.id),
      orderNumber: varchar("order_number", { length: 50 }).notNull().unique(),
      status: varchar("status", { length: 20 }).notNull().default("new"),
      // new, in_progress, picked_up, in_transit, delivered, completed, cancelled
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
      routePolyline: text("route_polyline"),
      // Encoded polyline from pickup to delivery
      eta: integer("eta"),
      // Estimated time of arrival in minutes
      distanceMiles: real("distance_miles"),
      // Total route distance
      distanceLeftMiles: real("distance_left_miles"),
      // Distance remaining to delivery
      lastLocationUpdate: timestamp("last_location_update"),
      // Special instructions
      specialInstructions: text("special_instructions"),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    ordersRelations = relations(orders, ({ one, many }) => ({
      user: one(users, {
        fields: [orders.userId],
        references: [users.id]
      }),
      assignedDriver: one(drivers, {
        fields: [orders.assignedDriverId],
        references: [drivers.id]
      }),
      assignedVehicle: one(vehicles, {
        fields: [orders.assignedVehicleId],
        references: [vehicles.id]
      }),
      offers: many(offers),
      shipments: many(shipments),
      locations: many(orderLocations),
      documents: many(orderDocuments),
      payments: many(payments),
      history: many(orderHistory)
    }));
    orderLocations = pgTable("order_locations", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      orderId: integer("order_id").notNull().references(() => orders.id),
      // GPS data
      lat: real("lat").notNull(),
      lng: real("lng").notNull(),
      accuracy: integer("accuracy").default(10),
      // GPS accuracy in meters
      speed: real("speed").default(0),
      // Speed in mph
      heading: real("heading"),
      // Direction of travel in degrees (0-360), null if stationary
      // Location details
      zip: varchar("zip", { length: 10 }),
      state: varchar("state", { length: 2 }),
      city: varchar("city", { length: 100 }),
      createdAt: timestamp("created_at").notNull().defaultNow()
    });
    orderLocationsRelations = relations(orderLocations, ({ one }) => ({
      order: one(orders, {
        fields: [orderLocations.orderId],
        references: [orders.id]
      })
    }));
    orderDocuments = pgTable("order_documents", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      orderId: integer("order_id").notNull().references(() => orders.id),
      // Document info
      documentType: varchar("document_type", { length: 50 }).notNull(),
      // BOL, POD, RateCon, Invoice, Lumper, Detention
      fileName: varchar("file_name", { length: 255 }).notNull(),
      fileUrl: text("file_url").notNull(),
      // Google Cloud Storage URL
      fileSize: integer("file_size"),
      // File size in bytes
      mimeType: varchar("mime_type", { length: 100 }),
      // Upload tracking
      uploadedBy: integer("uploaded_by"),
      // Can be userId or driverId
      uploadedByType: varchar("uploaded_by_type", { length: 20 }),
      // dispatcher, tracker, driver
      // Status and approval
      status: varchar("status", { length: 20 }).default("pending"),
      // pending, approved, rejected
      notes: text("notes"),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    orderDocumentsRelations = relations(orderDocuments, ({ one }) => ({
      order: one(orders, {
        fields: [orderDocuments.orderId],
        references: [orders.id]
      })
    }));
    payments = pgTable("payments", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      orderId: integer("order_id").notNull().references(() => orders.id),
      // Payment type and recipient
      paymentType: varchar("payment_type", { length: 20 }).notNull(),
      // driver, broker, carrier
      recipientId: integer("recipient_id"),
      // ID of driver/broker/carrier
      recipientName: varchar("recipient_name", { length: 200 }),
      // Payment details
      amount: real("amount").notNull(),
      currency: varchar("currency", { length: 3 }).default("USD"),
      paymentMethod: varchar("payment_method", { length: 50 }),
      // check, ach, wire, card
      // Status and dates
      status: varchar("status", { length: 20 }).default("pending"),
      // pending, scheduled, paid, overdue, cancelled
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
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    paymentsRelations = relations(payments, ({ one }) => ({
      order: one(orders, {
        fields: [payments.orderId],
        references: [orders.id]
      }),
      invoiceDocument: one(orderDocuments, {
        fields: [payments.invoiceDocumentId],
        references: [orderDocuments.id]
      }),
      creator: one(users, {
        fields: [payments.createdBy],
        references: [users.id]
      })
    }));
    orderHistory = pgTable("order_history", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      orderId: integer("order_id").notNull().references(() => orders.id),
      userId: integer("user_id").references(() => users.id),
      // Who made the change (null for system changes)
      // Change details
      action: varchar("action", { length: 50 }).notNull(),
      // created, status_changed, pickup_updated, delivery_updated, cargo_updated, assignment_changed, document_attached, payment_created, etc.
      fieldName: varchar("field_name", { length: 100 }),
      // Specific field that changed (e.g., "status", "pickupDate", etc.)
      oldValue: text("old_value"),
      // Previous value as JSON or string
      newValue: text("new_value"),
      // New value as JSON or string
      description: text("description").notNull(),
      // Human-readable description of the change
      // Metadata
      ipAddress: varchar("ip_address", { length: 50 }),
      // IP address of user who made change
      userAgent: text("user_agent"),
      // Browser/client info
      createdAt: timestamp("created_at").notNull().defaultNow()
    });
    orderHistoryRelations = relations(orderHistory, ({ one }) => ({
      order: one(orders, {
        fields: [orderHistory.orderId],
        references: [orders.id]
      }),
      user: one(users, {
        fields: [orderHistory.userId],
        references: [users.id]
      })
    }));
    offers = pgTable("offers", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      orderId: integer("order_id").references(() => orders.id).unique(),
      // Unique constraint for idempotency
      userId: integer("user_id").notNull().references(() => users.id),
      // Pickup details
      pickupAddress: text("pickup_address").notNull(),
      pickupCity: varchar("pickup_city", { length: 100 }),
      // City name for filtering and display
      pickupState: varchar("pickup_state", { length: 2 }),
      // State code (IL, CA, TX, etc.)
      pickupLat: real("pickup_lat"),
      // GPS latitude for distance calculations
      pickupLng: real("pickup_lng"),
      // GPS longitude for distance calculations
      pickupContact: varchar("pickup_contact", { length: 100 }),
      pickupPhone: varchar("pickup_phone", { length: 20 }),
      pickupContactName: varchar("pickup_contact_name", { length: 100 }),
      pickupContactPhone: varchar("pickup_contact_phone", { length: 20 }),
      pickupContactEmail: varchar("pickup_contact_email", { length: 120 }),
      pickupZipCode: varchar("pickup_zip_code", { length: 10 }),
      pickupDate: timestamp("pickup_date"),
      // Requested pickup date from email
      // Delivery details
      deliveryAddress: text("delivery_address").notNull(),
      deliveryCity: varchar("delivery_city", { length: 100 }),
      // City name for filtering and display
      deliveryState: varchar("delivery_state", { length: 2 }),
      // State code (IL, CA, TX, etc.)
      deliveryLat: real("delivery_lat"),
      // GPS latitude for distance calculations
      deliveryLng: real("delivery_lng"),
      // GPS longitude for distance calculations
      deliveryContact: varchar("delivery_contact", { length: 100 }),
      deliveryPhone: varchar("delivery_phone", { length: 20 }),
      deliveryContactName: varchar("delivery_contact_name", { length: 100 }),
      deliveryContactPhone: varchar("delivery_contact_phone", { length: 20 }),
      deliveryContactEmail: varchar("delivery_contact_email", { length: 120 }),
      deliveryZipCode: varchar("delivery_zip_code", { length: 10 }),
      deliveryDate: timestamp("delivery_date"),
      // Requested delivery date from email
      // Cargo parameters
      cargoDescription: text("cargo_description"),
      cargoWeight: real("cargo_weight"),
      cargoDimensions: varchar("cargo_dimensions", { length: 100 }),
      cargoValue: real("cargo_value"),
      piecesCount: integer("pieces_count").default(1),
      // Route distance (extracted from email or calculated from coordinates)
      distanceMiles: real("distance_miles"),
      // Total route distance in miles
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
      serviceType: varchar("service_type", { length: 20 }).default("ftl"),
      // FTL/LTL/Reefer/Flatbed
      loadType: varchar("load_type", { length: 100 }),
      // Sprinter, CARGO VAN, LARGE STRAIGHT, etc
      vehicleRequired: varchar("vehicle_required", { length: 100 }),
      // CARGO VAN, SPRINTER, TRACTOR, etc
      requiresLiftgate: boolean("requires_liftgate").default(false),
      requiresWhiteGlove: boolean("requires_white_glove").default(false),
      requiresWarehousing: boolean("requires_warehousing").default(false),
      requiresCrossDocking: boolean("requires_cross_docking").default(false),
      requiresDockLevel: boolean("requires_dock_level").default(false),
      isExpedited: boolean("is_expedited").default(false),
      isStackable: boolean("is_stackable").default(false),
      isCsaFastLoad: boolean("is_csa_fast_load").default(false),
      loadingAssistance: varchar("loading_assistance", { length: 20 }),
      // none/basic/full/equipment
      deliveryTimePreference: varchar("delivery_time_preference", { length: 20 }),
      // morning/afternoon/evening/appointment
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
      paymentMethod: varchar("payment_method", { length: 20 }).default("invoice"),
      // card/invoice
      paymentTerms: varchar("payment_terms", { length: 50 }),
      entityType: varchar("entity_type", { length: 20 }).default("business"),
      // business/individual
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
      postedAt: timestamp("posted_at"),
      // When the offer was originally posted (from email)
      expiresAt: timestamp("expires_at"),
      // When the offer expires (from email)
      detailsStartedAt: timestamp("details_started_at").defaultNow(),
      detailsCompletedAt: timestamp("details_completed_at"),
      submittedForDispatch: timestamp("submitted_for_dispatch"),
      // Admin fields
      internalNotes: text("internal_notes"),
      adminCarrierPrice: real("admin_carrier_price"),
      // Offer status
      status: varchar("status", { length: 20 }).default("open"),
      // open, bidding, awarded, rejected
      price: real("price"),
      // Broker reference (normalized in brokers table)
      brokerId: integer("broker_id").references(() => brokers.id),
      // Gmail integration (for deduplication)
      gmailMessageId: varchar("gmail_message_id", { length: 100 }).unique(),
      // Unique Gmail message ID to prevent duplicates
      // AI Economic Insights (Gemini analysis)
      aiInsights: jsonb("ai_insights"),
      // AI-generated economic analysis, win probability, pricing recommendations
      // Archive status
      isArchived: boolean("is_archived").notNull().default(false),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    offersRelations = relations(offers, ({ one, many }) => ({
      order: one(orders, {
        fields: [offers.orderId],
        references: [orders.id]
      }),
      user: one(users, {
        fields: [offers.userId],
        references: [users.id]
      }),
      broker: one(brokers, {
        fields: [offers.brokerId],
        references: [brokers.id]
      }),
      bids: many(bids)
    }));
    bids = pgTable("bids", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      offerId: integer("offer_id").notNull().references(() => offers.id),
      carrierId: integer("carrier_id").notNull().references(() => carriers.id),
      userId: integer("user_id").notNull().references(() => users.id),
      // Pricing - broker and driver prices
      price: real("price").notNull(),
      // Legacy field (broker price)
      brokerPrice: real("broker_price"),
      // Price offered to broker
      driverPrice: real("driver_price"),
      // Price offered to driver
      margin: real("margin"),
      // Calculated: brokerPrice - driverPrice
      marginPercent: real("margin_percent"),
      // Calculated: (margin / brokerPrice) * 100
      // Driver/Vehicle assignment
      assignedDriverId: integer("assigned_driver_id").references(() => drivers.id),
      // Assigned driver (directly references drivers table)
      assignedVehicleId: integer("assigned_vehicle_id").references(() => vehicles.id),
      // Assigned vehicle
      // Confirmation statuses
      brokerStatus: varchar("broker_status", { length: 20 }).default("pending"),
      // pending, confirmed, rejected
      driverStatus: varchar("driver_status", { length: 20 }).default("pending"),
      // pending, accepted, rejected
      orderId: integer("order_id").references(() => orders.id).unique(),
      // Order created from this bid (unique for idempotency)
      equipmentType: varchar("equipment_type", { length: 50 }),
      notes: text("notes"),
      status: varchar("status", { length: 20 }).default("pending"),
      // pending, accepted, rejected
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    bidsRelations = relations(bids, ({ one }) => ({
      offer: one(offers, {
        fields: [bids.offerId],
        references: [offers.id]
      }),
      carrier: one(carriers, {
        fields: [bids.carrierId],
        references: [carriers.id]
      }),
      user: one(users, {
        fields: [bids.userId],
        references: [users.id]
      }),
      assignedDriver: one(drivers, {
        fields: [bids.assignedDriverId],
        references: [drivers.id]
      }),
      assignedVehicle: one(vehicles, {
        fields: [bids.assignedVehicleId],
        references: [vehicles.id]
      }),
      order: one(orders, {
        fields: [bids.orderId],
        references: [orders.id]
      })
    }));
    carriers = pgTable("carriers", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      userId: integer("user_id").notNull().references(() => users.id),
      companyName: varchar("company_name", { length: 200 }).notNull(),
      dotNumber: varchar("dot_number", { length: 50 }),
      mcNumber: varchar("mc_number", { length: 50 }),
      email: varchar("email", { length: 255 }),
      phone: varchar("phone", { length: 20 }),
      address: text("address"),
      equipmentTypes: text("equipment_types"),
      // JSON array stored as text
      insuranceExpiry: timestamp("insurance_expiry"),
      rating: real("rating"),
      status: varchar("status", { length: 20 }).default("active"),
      // active, inactive, suspended
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    carriersRelations = relations(carriers, ({ one, many }) => ({
      user: one(users, {
        fields: [carriers.userId],
        references: [users.id]
      }),
      bids: many(bids),
      shipments: many(shipments),
      vehicles: many(vehicles)
    }));
    brokers = pgTable("brokers", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      name: varchar("name", { length: 300 }),
      // Broker/agent name (e.g., "Andrew B")
      email: varchar("email", { length: 150 }).notNull().unique(),
      // Primary identifier for deduplication
      phone: varchar("phone", { length: 30 }),
      // Broker phone number
      company: varchar("company", { length: 300 }),
      // Company name (e.g., "MMM EXPRESS, INC.")
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    brokersRelations = relations(brokers, ({ many }) => ({
      offers: many(offers)
    }));
    brokerMessages = pgTable("broker_messages", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      // Context linkage - what this message is about
      bidId: integer("bid_id").references(() => bids.id),
      // Link to bid (for outgoing bid emails)
      orderId: integer("order_id").references(() => orders.id),
      // Link to order (filled after conversion)
      offerId: integer("offer_id").references(() => offers.id),
      // Link to original offer (for incoming emails)
      brokerId: integer("broker_id").references(() => brokers.id),
      // Link to broker
      // Message direction and delivery
      direction: varchar("direction", { length: 20 }).notNull(),
      // 'outgoing' (we sent) or 'incoming' (broker sent)
      sentVia: varchar("sent_via", { length: 20 }).notNull().default("gmail"),
      // 'gmail' (always for now)
      // Email metadata
      fromEmail: varchar("from_email", { length: 255 }).notNull(),
      toEmail: varchar("to_email", { length: 255 }).notNull(),
      subject: text("subject"),
      body: text("body").notNull(),
      // Email body (HTML or plain text)
      // Gmail-specific tracking
      gmailMessageId: varchar("gmail_message_id", { length: 255 }),
      // Gmail message ID for threading
      inReplyTo: varchar("in_reply_to", { length: 255 }),
      // In-Reply-To header for threading
      // Additional metadata
      metadata: jsonb("metadata"),
      // Extra data: attachments, headers, etc.
      createdAt: timestamp("created_at").notNull().defaultNow()
    });
    brokerMessagesRelations = relations(brokerMessages, ({ one }) => ({
      organization: one(organizations, {
        fields: [brokerMessages.organizationId],
        references: [organizations.id]
      }),
      bid: one(bids, {
        fields: [brokerMessages.bidId],
        references: [bids.id]
      }),
      order: one(orders, {
        fields: [brokerMessages.orderId],
        references: [orders.id]
      }),
      offer: one(offers, {
        fields: [brokerMessages.offerId],
        references: [offers.id]
      }),
      broker: one(brokers, {
        fields: [brokerMessages.brokerId],
        references: [brokers.id]
      })
    }));
    shipments = pgTable("shipments", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      orderId: integer("order_id").notNull().references(() => orders.id),
      carrierId: integer("carrier_id").notNull().references(() => carriers.id),
      trackingNumber: varchar("tracking_number", { length: 100 }),
      status: varchar("status", { length: 20 }).default("pending"),
      // pending, in_transit, delivered, cancelled
      pickupDate: timestamp("pickup_date"),
      deliveryDate: timestamp("delivery_date"),
      actualDeliveryDate: timestamp("actual_delivery_date"),
      currentLocation: text("current_location"),
      estimatedArrival: timestamp("estimated_arrival"),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    shipmentsRelations = relations(shipments, ({ one }) => ({
      order: one(orders, {
        fields: [shipments.orderId],
        references: [orders.id]
      }),
      carrier: one(carriers, {
        fields: [shipments.carrierId],
        references: [carriers.id]
      })
    }));
    vehicles = pgTable("vehicles", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      carrierId: integer("carrier_id").notNull().references(() => carriers.id),
      vin: varchar("vin", { length: 17 }).notNull().unique(),
      company: varchar("company", { length: 200 }).notNull(),
      // GPS Location
      lat: real("lat").notNull(),
      lng: real("lng").notNull(),
      location: varchar("location", { length: 200 }),
      // e.g., "Chicago, IL"
      speedMph: real("speed_mph").default(0),
      headingDegrees: integer("heading_degrees").default(0),
      // 0-360
      // Status
      status: varchar("status", { length: 20 }).default("available"),
      // in_service, out_of_service, busy, available
      availableDate: timestamp("available_date"),
      lastUpdate: timestamp("last_update").notNull().defaultNow(),
      // Vehicle Specs
      vehicleType: varchar("vehicle_type", { length: 50 }).notNull(),
      // cargo_van, small_straight, large_straight, tractor_trailer, flatbed, refrigerated, tanker
      size: varchar("size", { length: 50 }),
      // e.g., "630x110x130" (inches)
      payloadLbs: integer("payload_lbs"),
      // up to 80,000 lbs
      makeModel: varchar("make_model", { length: 100 }),
      // e.g., "Freightliner Cascadia"
      year: integer("year"),
      // 2015-2024
      // Soft delete
      isDeleted: boolean("is_deleted").default(false),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    vehiclesRelations = relations(vehicles, ({ one, many }) => ({
      carrier: one(carriers, {
        fields: [vehicles.carrierId],
        references: [carriers.id]
      }),
      drivers: many(drivers)
    }));
    drivers = pgTable("drivers", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      carrierId: integer("carrier_id").references(() => carriers.id),
      userId: integer("user_id").references(() => users.id),
      // Optional link to users table for unified auth
      // Personal information
      firstName: varchar("first_name", { length: 100 }).notNull(),
      lastName: varchar("last_name", { length: 100 }).notNull(),
      email: varchar("email", { length: 255 }),
      phone: varchar("phone", { length: 20 }),
      password: text("password"),
      // Hashed password for mobile app login
      // Driver status
      status: varchar("status", { length: 20 }).default("out_of_service"),
      // in_service, out_of_service, on_break, busy, active (for newly onboarded)
      // License information
      licenseNumber: varchar("license_number", { length: 50 }),
      licenseExpiry: timestamp("license_expiry"),
      licenseState: varchar("license_state", { length: 2 }),
      // State code (IL, CA, TX, etc.)
      licenseClass: varchar("license_class", { length: 10 }),
      // License class
      cdlClass: varchar("cdl_class", { length: 10 }),
      // A, B, C (deprecated, use licenseClass)
      endorsements: text("endorsements"),
      // JSON array: ["Hazmat", "Tanker", "Doubles/Triples"]
      // Personal details (for onboarding)
      dateOfBirth: timestamp("date_of_birth"),
      address: text("address"),
      city: varchar("city", { length: 100 }),
      state: varchar("state", { length: 2 }),
      zipCode: varchar("zip_code", { length: 10 }),
      // Current vehicle assignment
      currentVehicleId: integer("current_vehicle_id").references(() => vehicles.id),
      // Documents
      licenseDocumentUrl: varchar("license_document_url", { length: 255 }),
      medicalCertUrl: varchar("medical_cert_url", { length: 255 }),
      dotMedicalExpiry: timestamp("dot_medical_expiry"),
      // DOT medical certificate expiration
      // Statistics
      totalTrips: integer("total_trips").default(0),
      completedTrips: integer("completed_trips").default(0),
      rating: real("rating").default(5),
      // Authentication token for mobile app
      authToken: varchar("auth_token", { length: 500 }),
      // JWT token
      lastLoginAt: timestamp("last_login_at"),
      // Soft delete
      isDeleted: boolean("is_deleted").default(false),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    driversRelations = relations(drivers, ({ one }) => ({
      carrier: one(carriers, {
        fields: [drivers.carrierId],
        references: [carriers.id]
      }),
      user: one(users, {
        fields: [drivers.userId],
        references: [users.id]
      }),
      currentVehicle: one(vehicles, {
        fields: [drivers.currentVehicleId],
        references: [vehicles.id]
      })
    }));
    insertDriverSchema = createInsertSchema(drivers).omit({
      id: true,
      isDeleted: true,
      createdAt: true,
      updatedAt: true
    });
    selectDriverSchema = createSelectSchema(drivers);
    events = pgTable("events", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      type: varchar("type", { length: 50 }).notNull(),
      // new_offer, driver_assigned, vehicle_alert, user_bid, status_change
      entityType: varchar("entity_type", { length: 50 }),
      // offer, order, vehicle, bid
      entityId: integer("entity_id"),
      // ID of related entity
      userId: integer("user_id").references(() => users.id),
      // User who triggered event (nullable for system events)
      data: jsonb("data").notNull(),
      // Event-specific data (offer details, alert info, etc)
      isArchived: boolean("is_archived").default(false),
      createdAt: timestamp("created_at").notNull().defaultNow()
    });
    eventsRelations = relations(events, ({ one }) => ({
      user: one(users, {
        fields: [events.userId],
        references: [users.id]
      })
    }));
    loads = pgTable("loads", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      // Pickup information
      pickUpAt: text("pick_up_at").notNull(),
      pickUpAtGeo: real("pick_up_at_geo").array(),
      // [lat, lon]
      asap: boolean("asap").notNull().default(false),
      pickUpDate: timestamp("pick_up_date"),
      // Delivery information
      deliverTo: text("deliver_to").notNull(),
      deliverToGeo: real("deliver_to_geo").array(),
      // [lat, lon]
      direct: boolean("direct").notNull().default(false),
      deliveryDate: timestamp("delivery_date"),
      // Cargo details
      pieces: integer("pieces").default(0),
      weight: integer("weight").default(0),
      hazardous: boolean("hazardous").notNull().default(false),
      stackable: boolean("stackable").notNull().default(false),
      dockLevel: boolean("dock_level").notNull().default(false),
      // Vehicle and pricing
      vehicleType: varchar("vehicle_type", { length: 50 }).notNull(),
      // SMALL STRAIGHT, LARGE STRAIGHT, CARGO VAN
      pays: integer("pays"),
      // Payment amount
      // Customer contact
      company: varchar("company", { length: 200 }).notNull(),
      email: varchar("email", { length: 255 }).notNull(),
      phone: varchar("phone", { length: 20 }).notNull(),
      contactName: varchar("contact_name", { length: 100 }),
      contactPhone: varchar("contact_phone", { length: 20 }),
      contactEmail: varchar("contact_email", { length: 255 }),
      // Additional info
      notes: text("notes"),
      miles: integer("miles"),
      // Distance in miles
      dims: real("dims").array(),
      // [length, width, height] in inches
      suggestedTruck: varchar("suggested_truck", { length: 50 }),
      fastLoad: boolean("fast_load").default(false),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    loadsRelations = relations(loads, ({ many }) => ({
      loadBids: many(loadBids)
    }));
    loadBids = pgTable("load_bids", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      loadId: integer("load_id").notNull().references(() => loads.id),
      brokerPrice: integer("broker_price").notNull(),
      createdAt: timestamp("created_at").notNull().defaultNow()
    });
    loadBidsRelations = relations(loadBids, ({ one }) => ({
      load: one(loads, {
        fields: [loadBids.loadId],
        references: [loads.id]
      })
    }));
    insertOrganizationSchema = createInsertSchema(organizations).omit({
      id: true,
      createdAt: true,
      updatedAt: true
    });
    insertBrokerMessageSchema = createInsertSchema(brokerMessages).omit({
      id: true,
      createdAt: true
    });
    insertUserSchema = createInsertSchema(users, {
      email: z.string().email(),
      password: z.string().min(6)
    });
    insertOrderSchema = createInsertSchema(orders);
    insertOrderLocationSchema = createInsertSchema(orderLocations);
    insertOrderDocumentSchema = createInsertSchema(orderDocuments);
    insertOfferSchema = createInsertSchema(offers);
    insertBidSchema = createInsertSchema(bids);
    insertCarrierSchema = createInsertSchema(carriers);
    insertBrokerSchema = createInsertSchema(brokers, {
      email: z.string().email()
    });
    insertShipmentSchema = createInsertSchema(shipments);
    insertVehicleSchema = createInsertSchema(vehicles).omit({
      id: true,
      isDeleted: true,
      createdAt: true,
      updatedAt: true
    });
    insertEventSchema = createInsertSchema(events);
    insertLoadSchema = createInsertSchema(loads);
    insertLoadBidSchema = createInsertSchema(loadBids);
    selectOrganizationSchema = createSelectSchema(organizations);
    selectBrokerMessageSchema = createSelectSchema(brokerMessages);
    selectUserSchema = createSelectSchema(users);
    selectOrderSchema = createSelectSchema(orders);
    selectOrderLocationSchema = createSelectSchema(orderLocations);
    selectOrderDocumentSchema = createSelectSchema(orderDocuments);
    selectOfferSchema = createSelectSchema(offers);
    selectBidSchema = createSelectSchema(bids);
    selectCarrierSchema = createSelectSchema(carriers);
    selectBrokerSchema = createSelectSchema(brokers);
    selectShipmentSchema = createSelectSchema(shipments);
    selectVehicleSchema = createSelectSchema(vehicles);
    selectEventSchema = createSelectSchema(events);
    selectLoadSchema = createSelectSchema(loads);
    selectLoadBidSchema = createSelectSchema(loadBids);
    gmailTokens = pgTable("gmail_tokens", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      organizationId: integer("organization_id").references(() => organizations.id),
      // Multi-tenant support
      userId: integer("user_id").notNull().references(() => users.id),
      accessToken: text("access_token").notNull(),
      refreshToken: text("refresh_token").notNull(),
      expiresAt: timestamp("expires_at").notNull(),
      scope: text("scope").notNull(),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    gmailTokensRelations = relations(gmailTokens, ({ one }) => ({
      user: one(users, {
        fields: [gmailTokens.userId],
        references: [users.id]
      })
    }));
    insertGmailTokenSchema = createInsertSchema(gmailTokens);
    selectGmailTokenSchema = createSelectSchema(gmailTokens);
    dispatchSettings = pgTable("dispatch_settings", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      userId: integer("user_id").notNull().unique().references(() => users.id),
      // Auto-dispatch mode
      autoMode: varchar("auto_mode", { length: 20 }).notNull().default("manual"),
      // 'full', 'semi', 'manual'
      // Distance filter for vehicle selection (in miles)
      distanceFilterMiles: integer("distance_filter_miles").notNull().default(200),
      // Margin settings
      defaultMarginPercent: real("default_margin_percent").notNull().default(5),
      // Default margin percentage (5-20%)
      minMarginPercent: real("min_margin_percent").notNull().default(5),
      // Minimum allowed margin
      maxMarginPercent: real("max_margin_percent").notNull().default(20),
      // Maximum allowed margin
      // Email settings
      sendEmailImmediately: boolean("send_email_immediately").notNull().default(true),
      // Send email to broker immediately with bid
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    dispatchSettingsRelations = relations(dispatchSettings, ({ one }) => ({
      user: one(users, {
        fields: [dispatchSettings.userId],
        references: [users.id]
      })
    }));
    insertDispatchSettingsSchema = createInsertSchema(dispatchSettings);
    selectDispatchSettingsSchema = createSelectSchema(dispatchSettings);
    driverOnboardingSessions = pgTable("driver_onboarding_sessions", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      sessionId: varchar("session_id", { length: 100 }).notNull().unique(),
      dispatcherId: integer("dispatcher_id").notNull().references(() => users.id),
      carrierId: integer("carrier_id").references(() => carriers.id),
      // Driver reference - null for new driver creation, set for supplementing existing profiles
      driverId: integer("driver_id").references(() => drivers.id),
      // Extracted structured data from documents (stored as JSON)
      structuredDraft: jsonb("structured_draft"),
      // Partial driver data being collected
      // Session status
      status: varchar("status", { length: 20 }).notNull().default("uploading"),
      // uploading, analyzing, confirming, completed, cancelled
      // Conversation history with AI agent
      conversationHistory: jsonb("conversation_history").default(sql`'[]'::jsonb`),
      // Created driver ID (set when onboarding completes - only for new driver sessions)
      createdDriverId: integer("created_driver_id").references(() => drivers.id),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    driverOnboardingSessionsRelations = relations(driverOnboardingSessions, ({ one, many }) => ({
      dispatcher: one(users, {
        fields: [driverOnboardingSessions.dispatcherId],
        references: [users.id]
      }),
      carrier: one(carriers, {
        fields: [driverOnboardingSessions.carrierId],
        references: [carriers.id]
      }),
      driver: one(drivers, {
        fields: [driverOnboardingSessions.driverId],
        references: [drivers.id]
      }),
      createdDriver: one(drivers, {
        fields: [driverOnboardingSessions.createdDriverId],
        references: [drivers.id]
      }),
      documents: many(driverDocuments)
    }));
    insertDriverOnboardingSessionSchema = createInsertSchema(driverOnboardingSessions).omit({ id: true, createdAt: true, updatedAt: true });
    selectDriverOnboardingSessionSchema = createSelectSchema(driverOnboardingSessions);
    driverDocuments = pgTable("driver_documents", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      // Links to driver (nullable until onboarding completes)
      driverId: integer("driver_id").references(() => drivers.id),
      // Links to onboarding session
      sessionId: integer("session_id").references(() => driverOnboardingSessions.id),
      // Document type
      documentType: varchar("document_type", { length: 50 }).notNull(),
      // cdl, medical_certificate, passport, background_check, photo_id, vehicle_registration
      // Storage location (path in Object Storage)
      storageKey: varchar("storage_key", { length: 500 }).notNull(),
      // File metadata
      fileName: varchar("file_name", { length: 255 }),
      fileSize: integer("file_size"),
      // bytes
      mimeType: varchar("mime_type", { length: 100 }),
      // Verification status
      verified: boolean("verified").default(false),
      verifiedAt: timestamp("verified_at"),
      verifiedBy: integer("verified_by").references(() => users.id),
      uploadedAt: timestamp("uploaded_at").notNull().defaultNow()
    });
    driverDocumentsRelations = relations(driverDocuments, ({ one }) => ({
      driver: one(drivers, {
        fields: [driverDocuments.driverId],
        references: [drivers.id]
      }),
      session: one(driverOnboardingSessions, {
        fields: [driverDocuments.sessionId],
        references: [driverOnboardingSessions.id]
      }),
      verifier: one(users, {
        fields: [driverDocuments.verifiedBy],
        references: [users.id]
      })
    }));
    insertDriverDocumentSchema = createInsertSchema(driverDocuments).omit({ id: true, uploadedAt: true });
    selectDriverDocumentSchema = createSelectSchema(driverDocuments);
    driverOnboardingDraftSchema = z.object({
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
      confidence: z.record(z.number().min(0).max(1)).optional(),
      // Field-level confidence scores
      missingFields: z.array(z.string()).optional()
      // List of required fields not extracted
    });
    vehicleOnboardingSessions = pgTable("vehicle_onboarding_sessions", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      sessionId: varchar("session_id", { length: 100 }).notNull().unique(),
      dispatcherId: integer("dispatcher_id").notNull().references(() => users.id),
      carrierId: integer("carrier_id").references(() => carriers.id),
      // Vehicle reference - null for new vehicle creation, set for supplementing existing vehicles
      vehicleId: integer("vehicle_id").references(() => vehicles.id),
      // Extracted structured data from documents (stored as JSON)
      structuredDraft: jsonb("structured_draft"),
      // Partial vehicle data being collected
      // Session status
      status: varchar("status", { length: 20 }).notNull().default("uploading"),
      // uploading, analyzing, confirming, completed, cancelled
      // Conversation history with AI agent
      conversationHistory: jsonb("conversation_history").default(sql`'[]'::jsonb`),
      // Created vehicle ID (set when onboarding completes - only for new vehicle sessions)
      createdVehicleId: integer("created_vehicle_id").references(() => vehicles.id),
      // Assigned driver ID (for connecting driver during vehicle creation)
      assignedDriverId: integer("assigned_driver_id").references(() => drivers.id),
      createdAt: timestamp("created_at").notNull().defaultNow(),
      updatedAt: timestamp("updated_at").notNull().defaultNow()
    });
    vehicleOnboardingSessionsRelations = relations(vehicleOnboardingSessions, ({ one, many }) => ({
      dispatcher: one(users, {
        fields: [vehicleOnboardingSessions.dispatcherId],
        references: [users.id]
      }),
      carrier: one(carriers, {
        fields: [vehicleOnboardingSessions.carrierId],
        references: [carriers.id]
      }),
      vehicle: one(vehicles, {
        fields: [vehicleOnboardingSessions.vehicleId],
        references: [vehicles.id]
      }),
      createdVehicle: one(vehicles, {
        fields: [vehicleOnboardingSessions.createdVehicleId],
        references: [vehicles.id]
      }),
      assignedDriver: one(drivers, {
        fields: [vehicleOnboardingSessions.assignedDriverId],
        references: [drivers.id]
      }),
      documents: many(vehicleDocuments)
    }));
    insertVehicleOnboardingSessionSchema = createInsertSchema(vehicleOnboardingSessions).omit({ id: true, createdAt: true, updatedAt: true });
    selectVehicleOnboardingSessionSchema = createSelectSchema(vehicleOnboardingSessions);
    vehicleDocuments = pgTable("vehicle_documents", {
      id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
      // Links to vehicle (nullable until onboarding completes)
      vehicleId: integer("vehicle_id").references(() => vehicles.id),
      // Links to onboarding session
      sessionId: integer("session_id").references(() => vehicleOnboardingSessions.id),
      // Document type
      documentType: varchar("document_type", { length: 50 }).notNull(),
      // registration, insurance, vin_photo, dot_inspection, title, lease_agreement
      // Storage location (path in Object Storage)
      storageKey: varchar("storage_key", { length: 500 }).notNull(),
      // File metadata
      fileName: varchar("file_name", { length: 255 }),
      fileSize: integer("file_size"),
      // bytes
      mimeType: varchar("mime_type", { length: 100 }),
      // Verification status
      verified: boolean("verified").default(false),
      verifiedAt: timestamp("verified_at"),
      verifiedBy: integer("verified_by").references(() => users.id),
      uploadedAt: timestamp("uploaded_at").notNull().defaultNow()
    });
    vehicleDocumentsRelations = relations(vehicleDocuments, ({ one }) => ({
      vehicle: one(vehicles, {
        fields: [vehicleDocuments.vehicleId],
        references: [vehicles.id]
      }),
      session: one(vehicleOnboardingSessions, {
        fields: [vehicleDocuments.sessionId],
        references: [vehicleOnboardingSessions.id]
      }),
      verifier: one(users, {
        fields: [vehicleDocuments.verifiedBy],
        references: [users.id]
      })
    }));
    insertVehicleDocumentSchema = createInsertSchema(vehicleDocuments).omit({ id: true, uploadedAt: true });
    selectVehicleDocumentSchema = createSelectSchema(vehicleDocuments);
    vehicleOnboardingDraftSchema = z.object({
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
      vehicleType: z.string().max(50).optional(),
      // cargo_van, sprinter, box_truck, etc
      payloadLbs: z.number().optional(),
      // Driver assignment
      assignedDriverId: z.number().int().positive().optional(),
      // AI metadata
      confidence: z.record(z.number().min(0).max(1)).optional(),
      // Field-level confidence scores
      missingFields: z.array(z.string()).optional()
      // List of required fields not extracted
    });
    insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, updatedAt: true });
    selectPaymentSchema = createSelectSchema(payments);
    insertOrderHistorySchema = createInsertSchema(orderHistory).omit({ id: true, createdAt: true });
    selectOrderHistorySchema = createSelectSchema(orderHistory);
  }
});

// server/db.ts
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
var pool, db;
var init_db = __esm({
  "server/db.ts"() {
    "use strict";
    init_schema();
    neonConfig.webSocketConstructor = ws;
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL must be set. Did you forget to provision a database?"
      );
    }
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle({ client: pool, schema: schema_exports });
  }
});

// server/storage.ts
import { eq, desc, and, or, like, sql as sql2 } from "drizzle-orm";
var DatabaseStorage, storage;
var init_storage = __esm({
  "server/storage.ts"() {
    "use strict";
    init_schema();
    init_db();
    DatabaseStorage = class {
      // Users
      async getUsers(role) {
        if (role) {
          return await db.select().from(users).where(eq(users.role, role));
        }
        return await db.select().from(users);
      }
      async getUser(id) {
        const [user] = await db.select().from(users).where(eq(users.id, id));
        return user || void 0;
      }
      async getUserByUsername(username) {
        const [user] = await db.select().from(users).where(eq(users.username, username));
        return user || void 0;
      }
      async getUserByEmail(email) {
        const [user] = await db.select().from(users).where(eq(users.email, email));
        return user || void 0;
      }
      async createUser(insertUser) {
        const [user] = await db.insert(users).values(insertUser).returning();
        return user;
      }
      async updateUser(id, updateData) {
        const [user] = await db.update(users).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(users.id, id)).returning();
        return user || void 0;
      }
      // Orders
      async getOrders(userId, organizationId) {
        const baseQuery = db.select({
          order: orders,
          driver: {
            firstName: drivers.firstName,
            lastName: drivers.lastName,
            phone: drivers.phone,
            email: drivers.email
          },
          vehicle: {
            vin: vehicles.vin,
            makeModel: vehicles.makeModel
          }
        }).from(orders).leftJoin(drivers, eq(orders.assignedDriverId, drivers.id)).leftJoin(vehicles, eq(orders.assignedVehicleId, vehicles.id)).$dynamic();
        const conditions = [];
        if (userId) conditions.push(eq(orders.userId, userId));
        if (organizationId !== void 0) conditions.push(eq(orders.organizationId, organizationId));
        const query = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
        const results = await query.orderBy(desc(orders.createdAt));
        return results.map((row) => ({
          ...row.order,
          driverFirstName: row.driver?.firstName ?? null,
          driverLastName: row.driver?.lastName ?? null,
          driverPhone: row.driver?.phone ?? null,
          driverEmail: row.driver?.email ?? null,
          vehicleVin: row.vehicle?.vin ?? null,
          vehicleMakeModel: row.vehicle?.makeModel ?? null
        }));
      }
      async getOrder(id, organizationId) {
        const conditions = [eq(orders.id, id)];
        if (organizationId !== void 0) conditions.push(eq(orders.organizationId, organizationId));
        const [order] = await db.select().from(orders).where(and(...conditions));
        return order || void 0;
      }
      async getOrdersByDriver(driverId, organizationId) {
        const conditions = [
          eq(orders.assignedDriverId, driverId),
          or(
            eq(orders.status, "new"),
            eq(orders.status, "in_progress"),
            eq(orders.status, "picked_up"),
            eq(orders.status, "in_transit")
          )
        ];
        if (organizationId !== void 0) conditions.push(eq(orders.organizationId, organizationId));
        const activeOrders = await db.select().from(orders).where(and(...conditions)).orderBy(desc(orders.createdAt));
        return activeOrders;
      }
      async createOrder(insertOrder) {
        const [order] = await db.insert(orders).values(insertOrder).returning();
        return order;
      }
      async updateOrder(id, updateData) {
        const [order] = await db.update(orders).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(orders.id, id)).returning();
        return order || void 0;
      }
      async deleteOrder(id) {
        const result = await db.delete(orders).where(eq(orders.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Offers
      async getOffers(filters) {
        const page = filters?.page || 1;
        const limit = filters?.limit || 50;
        const sortBy = filters?.sortBy || "createdAt";
        const sortOrder = filters?.sortOrder || "desc";
        const offset = (page - 1) * limit;
        const conditions = [];
        if (filters?.organizationId !== void 0) {
          conditions.push(eq(offers.organizationId, filters.organizationId));
        }
        if (filters?.status) conditions.push(eq(offers.status, filters.status));
        if (filters?.userId) conditions.push(eq(offers.userId, filters.userId));
        if (filters?.brokerId) conditions.push(eq(offers.brokerId, filters.brokerId));
        if (filters?.pickupState) conditions.push(eq(offers.pickupState, filters.pickupState));
        if (!filters?.includeArchived) conditions.push(eq(offers.isArchived, false));
        if (filters?.searchQuery && filters.searchQuery.trim()) {
          const searchTerm = `%${filters.searchQuery.trim()}%`;
          conditions.push(sql2`(
        pickup_city ILIKE ${searchTerm} OR
        delivery_city ILIKE ${searchTerm} OR
        pickup_state ILIKE ${searchTerm} OR
        delivery_state ILIKE ${searchTerm} OR
        equipment_type ILIKE ${searchTerm}
      )`);
        }
        let countQuery = db.select({ count: sql2`count(*)::int` }).from(offers);
        if (conditions.length === 1) {
          countQuery = countQuery.where(conditions[0]);
        } else if (conditions.length > 1) {
          countQuery = countQuery.where(and(...conditions));
        }
        const [{ count: total }] = await countQuery;
        let query = db.select({
          offer: offers,
          broker: brokers
        }).from(offers).leftJoin(brokers, eq(offers.brokerId, brokers.id));
        if (conditions.length === 1) {
          query = query.where(conditions[0]);
        } else if (conditions.length > 1) {
          query = query.where(and(...conditions));
        }
        const sortColumn = sortBy === "postedAt" ? offers.postedAt : offers.createdAt;
        query = query.orderBy(sortOrder === "asc" ? sortColumn : desc(sortColumn));
        query = query.limit(limit).offset(offset);
        const results = await query;
        const offersData = results.map((row) => ({
          ...row.offer,
          broker: row.broker
        }));
        return {
          offers: offersData,
          total,
          page,
          pageSize: limit,
          totalPages: Math.ceil(total / limit)
        };
      }
      async getOffer(id, organizationId) {
        const conditions = [eq(offers.id, id)];
        if (organizationId !== void 0) {
          conditions.push(eq(offers.organizationId, organizationId));
        }
        const [result] = await db.select({
          offer: offers,
          broker: brokers
        }).from(offers).leftJoin(brokers, eq(offers.brokerId, brokers.id)).where(and(...conditions));
        if (!result) return void 0;
        return {
          ...result.offer,
          broker: result.broker
        };
      }
      async createOffer(insertOffer) {
        const [offer] = await db.insert(offers).values(insertOffer).returning();
        return offer;
      }
      async updateOffer(id, updateData) {
        const [offer] = await db.update(offers).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(offers.id, id)).returning();
        return offer || void 0;
      }
      async atomicSetOfferOrder(offerId, orderId) {
        const result = await db.update(offers).set({
          orderId,
          status: "awarded",
          updatedAt: /* @__PURE__ */ new Date()
        }).where(and(
          eq(offers.id, offerId),
          sql2`${offers.orderId} IS NULL`
        )).returning();
        return result.length > 0;
      }
      async archiveOldOffers(daysOld) {
        const cutoffDate = /* @__PURE__ */ new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);
        const result = await db.update(offers).set({
          isArchived: true,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(and(
          eq(offers.isArchived, false),
          sql2`${offers.createdAt} < ${cutoffDate}`
        )).returning();
        return result.length;
      }
      async deleteOffer(id) {
        const result = await db.delete(offers).where(eq(offers.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      async searchOffers(searchTerm, organizationId) {
        const conditions = [
          or(
            like(offers.pickupAddress, `%${searchTerm}%`),
            like(offers.deliveryAddress, `%${searchTerm}%`),
            like(offers.cargoDescription, `%${searchTerm}%`)
          )
        ];
        if (organizationId !== void 0) {
          conditions.push(eq(offers.organizationId, organizationId));
        }
        const results = await db.select({
          offer: offers,
          broker: brokers
        }).from(offers).leftJoin(brokers, eq(offers.brokerId, brokers.id)).where(and(...conditions)).orderBy(desc(offers.createdAt));
        return results.map((row) => ({
          ...row.offer,
          broker: row.broker
        }));
      }
      // Bids
      async getBids(offerId, carrierId, organizationId) {
        const conditions = [];
        if (offerId) conditions.push(eq(bids.offerId, offerId));
        if (carrierId) conditions.push(eq(bids.carrierId, carrierId));
        if (organizationId !== void 0) conditions.push(eq(bids.organizationId, organizationId));
        let query = db.select().from(bids);
        if (conditions.length === 1) {
          query = query.where(conditions[0]);
        } else if (conditions.length > 1) {
          query = query.where(and(...conditions));
        }
        return await query.orderBy(desc(bids.createdAt));
      }
      async getBidsByDriverId(driverId, organizationId) {
        const conditions = [eq(bids.assignedDriverId, driverId)];
        if (organizationId !== void 0) conditions.push(eq(bids.organizationId, organizationId));
        return await db.select().from(bids).where(and(...conditions)).orderBy(desc(bids.createdAt));
      }
      // Get bids with full offer details for a driver (Mobile Driver API)
      // driverId parameter is drivers.id - bids.assignedDriverId now references drivers table directly
      async getBidsWithOffersForDriver(driverId, organizationId) {
        const conditions = [eq(bids.assignedDriverId, driverId)];
        if (organizationId !== void 0) conditions.push(eq(bids.organizationId, organizationId));
        const results = await db.select({
          bid: bids,
          offer: offers
        }).from(bids).leftJoin(offers, eq(bids.offerId, offers.id)).where(and(...conditions)).orderBy(desc(bids.createdAt));
        return results.map((row) => ({
          ...row.bid,
          offer: row.offer || null
        }));
      }
      async getBid(id, organizationId) {
        const conditions = [eq(bids.id, id)];
        if (organizationId !== void 0) conditions.push(eq(bids.organizationId, organizationId));
        const [bid] = await db.select().from(bids).where(and(...conditions));
        return bid || void 0;
      }
      async createBid(insertBid) {
        const [bid] = await db.insert(bids).values(insertBid).returning();
        return bid;
      }
      async updateBid(id, updateData) {
        const [bid] = await db.update(bids).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(bids.id, id)).returning();
        return bid || void 0;
      }
      async deleteBid(id) {
        const result = await db.delete(bids).where(eq(bids.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Carriers
      async getCarriers(userId, organizationId) {
        const conditions = [];
        if (userId) conditions.push(eq(carriers.userId, userId));
        if (organizationId !== void 0) conditions.push(eq(carriers.organizationId, organizationId));
        if (conditions.length === 0) {
          return await db.select().from(carriers).orderBy(desc(carriers.createdAt));
        } else if (conditions.length === 1) {
          return await db.select().from(carriers).where(conditions[0]).orderBy(desc(carriers.createdAt));
        } else {
          return await db.select().from(carriers).where(and(...conditions)).orderBy(desc(carriers.createdAt));
        }
      }
      async getCarrier(id, organizationId) {
        const conditions = [eq(carriers.id, id)];
        if (organizationId !== void 0) conditions.push(eq(carriers.organizationId, organizationId));
        const [carrier] = await db.select().from(carriers).where(and(...conditions));
        return carrier || void 0;
      }
      async createCarrier(insertCarrier) {
        const [carrier] = await db.insert(carriers).values(insertCarrier).returning();
        return carrier;
      }
      async updateCarrier(id, updateData) {
        const [carrier] = await db.update(carriers).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(carriers.id, id)).returning();
        return carrier || void 0;
      }
      async deleteCarrier(id) {
        const result = await db.delete(carriers).where(eq(carriers.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Brokers
      async getBrokerByEmail(email) {
        const [broker] = await db.select().from(brokers).where(eq(brokers.email, email));
        return broker || void 0;
      }
      async createBroker(insertBroker) {
        const [broker] = await db.insert(brokers).values(insertBroker).returning();
        return broker;
      }
      async updateBroker(id, updateData) {
        const [broker] = await db.update(brokers).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(brokers.id, id)).returning();
        return broker || void 0;
      }
      // Shipments
      async getShipments(orderId, carrierId) {
        let query = db.select().from(shipments);
        if (orderId || carrierId) {
          const conditions = [];
          if (orderId) conditions.push(eq(shipments.orderId, orderId));
          if (carrierId) conditions.push(eq(shipments.carrierId, carrierId));
          if (conditions.length === 1) {
            query = query.where(conditions[0]);
          } else if (conditions.length > 1) {
            query = query.where(and(...conditions));
          }
        }
        return await query.orderBy(desc(shipments.createdAt));
      }
      async getShipment(id) {
        const [shipment] = await db.select().from(shipments).where(eq(shipments.id, id));
        return shipment || void 0;
      }
      async createShipment(insertShipment) {
        const [shipment] = await db.insert(shipments).values(insertShipment).returning();
        return shipment;
      }
      async updateShipment(id, updateData) {
        const [shipment] = await db.update(shipments).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(shipments.id, id)).returning();
        return shipment || void 0;
      }
      async deleteShipment(id) {
        const result = await db.delete(shipments).where(eq(shipments.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Vehicles
      async getVehicles(carrierId, status, organizationId) {
        const conditions = [];
        conditions.push(eq(vehicles.isDeleted, false));
        if (carrierId) conditions.push(eq(vehicles.carrierId, carrierId));
        if (status) conditions.push(eq(vehicles.status, status));
        if (organizationId !== void 0) conditions.push(eq(vehicles.organizationId, organizationId));
        if (conditions.length === 1) {
          return await db.select().from(vehicles).where(conditions[0]).orderBy(desc(vehicles.lastUpdate));
        } else {
          return await db.select().from(vehicles).where(and(...conditions)).orderBy(desc(vehicles.lastUpdate));
        }
      }
      async getVehicle(id, organizationId) {
        const conditions = [
          eq(vehicles.id, id),
          eq(vehicles.isDeleted, false)
        ];
        if (organizationId !== void 0) conditions.push(eq(vehicles.organizationId, organizationId));
        const [vehicle] = await db.select().from(vehicles).where(and(...conditions));
        return vehicle || void 0;
      }
      async createVehicle(insertVehicle) {
        const [vehicle] = await db.insert(vehicles).values(insertVehicle).returning();
        return vehicle;
      }
      async updateVehicle(id, updateData) {
        console.log(`\u{1F6A8} [STORAGE] updateVehicle called for vehicle ID ${id}`);
        console.log(`\u{1F6A8} [STORAGE] Update data:`, JSON.stringify(updateData));
        console.log(`\u{1F6A8} [STORAGE] Stack trace:`, new Error().stack?.split("\n").slice(1, 4).join("\n"));
        const [vehicle] = await db.update(vehicles).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(vehicles.id, id)).returning();
        console.log(`\u{1F6A8} [STORAGE] Vehicle updated: ${vehicle ? `VIN ${vehicle.vin}` : "NOT FOUND"}`);
        return vehicle || void 0;
      }
      async deleteVehicle(id) {
        const result = await db.update(vehicles).set({ isDeleted: true, updatedAt: /* @__PURE__ */ new Date() }).where(eq(vehicles.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Drivers
      async getDrivers(filters) {
        const conditions = [];
        conditions.push(eq(drivers.isDeleted, false));
        if (filters?.carrierId) {
          conditions.push(eq(drivers.carrierId, filters.carrierId));
        }
        if (filters?.status) {
          conditions.push(eq(drivers.status, filters.status));
        }
        if (filters?.organizationId !== void 0) {
          conditions.push(eq(drivers.organizationId, filters.organizationId));
        }
        if (filters?.search) {
          const searchTerm = `%${filters.search.toLowerCase()}%`;
          conditions.push(
            or(
              sql2`LOWER(${drivers.firstName}) LIKE ${searchTerm}`,
              sql2`LOWER(${drivers.lastName}) LIKE ${searchTerm}`,
              sql2`LOWER(${drivers.email}) LIKE ${searchTerm}`,
              sql2`${drivers.phone} LIKE ${searchTerm}`
            )
          );
        }
        if (conditions.length === 1) {
          return await db.select().from(drivers).where(conditions[0]).orderBy(desc(drivers.createdAt));
        } else {
          return await db.select().from(drivers).where(and(...conditions)).orderBy(desc(drivers.createdAt));
        }
      }
      async getDriver(id, organizationId) {
        const conditions = [
          eq(drivers.id, id),
          eq(drivers.isDeleted, false)
        ];
        if (organizationId !== void 0) conditions.push(eq(drivers.organizationId, organizationId));
        const [driver] = await db.select().from(drivers).where(and(...conditions));
        return driver || void 0;
      }
      async getDriverByEmail(email, organizationId) {
        const conditions = [
          eq(drivers.email, email),
          eq(drivers.isDeleted, false)
        ];
        if (organizationId !== void 0) conditions.push(eq(drivers.organizationId, organizationId));
        const [driver] = await db.select().from(drivers).where(and(...conditions));
        return driver || void 0;
      }
      async getDriverByToken(token) {
        const [driver] = await db.select().from(drivers).where(
          and(
            eq(drivers.authToken, token),
            eq(drivers.isDeleted, false)
          )
        );
        return driver || void 0;
      }
      async getDriverByVehicleId(vehicleId, organizationId) {
        const conditions = [
          eq(drivers.currentVehicleId, vehicleId),
          eq(drivers.isDeleted, false)
        ];
        if (organizationId !== void 0) conditions.push(eq(drivers.organizationId, organizationId));
        const [driver] = await db.select().from(drivers).where(and(...conditions));
        return driver || void 0;
      }
      async createDriver(insertDriver) {
        const [driver] = await db.insert(drivers).values(insertDriver).returning();
        return driver;
      }
      async updateDriver(id, updateData) {
        const [driver] = await db.update(drivers).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(drivers.id, id)).returning();
        return driver || void 0;
      }
      async deleteDriver(id) {
        const result = await db.update(drivers).set({ isDeleted: true, updatedAt: /* @__PURE__ */ new Date() }).where(eq(drivers.id, id));
        return result.rowCount ? result.rowCount > 0 : false;
      }
      // Dispatch Settings
      async getDispatchSettings(userId) {
        const [settings] = await db.select().from(dispatchSettings).where(eq(dispatchSettings.userId, userId));
        return settings || void 0;
      }
      async createDispatchSettings(insertSettings) {
        const [settings] = await db.insert(dispatchSettings).values(insertSettings).returning();
        return settings;
      }
      async updateDispatchSettings(userId, updateData) {
        const [settings] = await db.update(dispatchSettings).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(dispatchSettings.userId, userId)).returning();
        return settings || void 0;
      }
      // Order Locations (GPS History)
      async createOrderLocation(insertLocation) {
        const [location] = await db.insert(orderLocations).values(insertLocation).returning();
        return location;
      }
      async getOrderLocations(orderId, organizationId) {
        if (organizationId !== void 0) {
          const order = await this.getOrder(orderId, organizationId);
          if (!order) {
            return [];
          }
        }
        return await db.select().from(orderLocations).where(eq(orderLocations.orderId, orderId)).orderBy(desc(orderLocations.createdAt));
      }
      async getActiveOrderForDriver(driverId) {
        const [order] = await db.select().from(orders).where(
          and(
            eq(orders.assignedDriverId, driverId),
            or(
              eq(orders.status, "new"),
              eq(orders.status, "in_progress"),
              eq(orders.status, "picked_up"),
              eq(orders.status, "in_transit")
            )
          )
        ).limit(1);
        return order || void 0;
      }
      async getActiveOrdersForDriver(driverId, organizationId) {
        const conditions = [
          eq(orders.assignedDriverId, driverId),
          or(
            eq(orders.status, "new"),
            eq(orders.status, "in_progress"),
            eq(orders.status, "picked_up"),
            eq(orders.status, "in_transit")
          )
        ];
        if (organizationId !== void 0) conditions.push(eq(orders.organizationId, organizationId));
        const activeOrders = await db.select().from(orders).where(and(...conditions)).orderBy(desc(orders.createdAt));
        return activeOrders;
      }
      // Order History (Audit Log)
      async createOrderHistory(insertHistory) {
        const [history] = await db.insert(orderHistory).values(insertHistory).returning();
        return history;
      }
      async getOrderHistory(orderId, organizationId) {
        if (organizationId !== void 0) {
          const order = await this.getOrder(orderId, organizationId);
          if (!order) {
            return [];
          }
        }
        return await db.select({
          history: orderHistory,
          user: {
            id: users.id,
            username: users.username,
            email: users.email
          }
        }).from(orderHistory).leftJoin(users, eq(orderHistory.userId, users.id)).where(eq(orderHistory.orderId, orderId)).orderBy(desc(orderHistory.createdAt));
      }
      // Order Documents
      async createOrderDocument(insertDocument) {
        const [document] = await db.insert(orderDocuments).values(insertDocument).returning();
        return document;
      }
      async getOrderDocuments(orderId, organizationId) {
        if (organizationId !== void 0) {
          const order = await this.getOrder(orderId, organizationId);
          if (!order) {
            return [];
          }
        }
        return await db.select().from(orderDocuments).where(eq(orderDocuments.orderId, orderId)).orderBy(desc(orderDocuments.createdAt));
      }
      async getOrderDocument(id, organizationId) {
        const [document] = await db.select().from(orderDocuments).where(eq(orderDocuments.id, id)).limit(1);
        if (document && organizationId !== void 0) {
          const order = await this.getOrder(document.orderId, organizationId);
          if (!order) {
            return void 0;
          }
        }
        return document || void 0;
      }
      async deleteOrderDocument(id, organizationId) {
        if (organizationId !== void 0) {
          const document = await this.getOrderDocument(id, organizationId);
          if (!document) {
            return false;
          }
        }
        const result = await db.delete(orderDocuments).where(eq(orderDocuments.id, id)).returning();
        return result.length > 0;
      }
      // Organizations
      async getOrganizations() {
        return await db.select().from(organizations).orderBy(organizations.name);
      }
      async getOrganization(id) {
        const [organization] = await db.select().from(organizations).where(eq(organizations.id, id)).limit(1);
        return organization || void 0;
      }
      async createOrganization(insertOrganization) {
        const [organization] = await db.insert(organizations).values(insertOrganization).returning();
        return organization;
      }
      async updateOrganization(id, updateData) {
        const [organization] = await db.update(organizations).set({ ...updateData, updatedAt: /* @__PURE__ */ new Date() }).where(eq(organizations.id, id)).returning();
        return organization || void 0;
      }
      // Broker Messages
      async createBrokerMessage(insertMessage) {
        const [message] = await db.insert(brokerMessages).values(insertMessage).returning();
        return message;
      }
      async getBrokerMessages(filters) {
        let query = db.select().from(brokerMessages);
        if (filters) {
          const conditions = [];
          if (filters.orderId !== void 0) {
            conditions.push(eq(brokerMessages.orderId, filters.orderId));
          }
          if (filters.bidId !== void 0) {
            conditions.push(eq(brokerMessages.bidId, filters.bidId));
          }
          if (filters.offerId !== void 0) {
            conditions.push(eq(brokerMessages.offerId, filters.offerId));
          }
          if (filters.brokerId !== void 0) {
            conditions.push(eq(brokerMessages.brokerId, filters.brokerId));
          }
          if (filters.direction) {
            conditions.push(eq(brokerMessages.direction, filters.direction));
          }
          if (conditions.length > 0) {
            query = query.where(and(...conditions));
          }
        }
        return await query.orderBy(brokerMessages.createdAt);
      }
      async getBrokerMessage(id) {
        const [message] = await db.select().from(brokerMessages).where(eq(brokerMessages.id, id)).limit(1);
        return message || void 0;
      }
      async linkMessageToOrder(messageId, orderId) {
        const result = await db.update(brokerMessages).set({ orderId }).where(eq(brokerMessages.id, messageId)).returning();
        return result.length > 0;
      }
      async linkMessagesToOrder(bidId, orderId) {
        const result = await db.update(brokerMessages).set({ orderId }).where(eq(brokerMessages.bidId, bidId)).returning();
        return result.length;
      }
    };
    storage = new DatabaseStorage();
  }
});

// server/middleware/validation.ts
import { fromZodError } from "zod-validation-error";
function validateRequest(schema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      const validationError = fromZodError(error);
      res.status(400).json({
        error: "Validation error",
        details: validationError.toString()
      });
    }
  };
}
var init_validation = __esm({
  "server/middleware/validation.ts"() {
    "use strict";
  }
});

// server/middleware/auth.ts
async function authMiddleware(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    if (req.session && user.organizationId && !req.session.organizationId) {
      req.session.organizationId = user.organizationId;
    }
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId || null
    };
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
var init_auth = __esm({
  "server/middleware/auth.ts"() {
    "use strict";
    init_storage();
  }
});

// server/routes/auth.ts
import { Router } from "express";
import bcrypt from "bcrypt";
import { z as z2 } from "zod";
var router, loginSchema, registerSchema, auth_default;
var init_auth2 = __esm({
  "server/routes/auth.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    router = Router();
    loginSchema = z2.object({
      email: z2.string().email(),
      password: z2.string().min(6)
    });
    registerSchema = insertUserSchema.pick({
      username: true,
      email: true,
      password: true,
      role: true,
      companyName: true,
      phoneNumber: true
    });
    router.post("/register", validateRequest(registerSchema), async (req, res) => {
      try {
        const { email, username, password, ...rest } = req.body;
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          return res.status(400).json({ error: "User already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await storage.createUser({
          username,
          email,
          password: hashedPassword,
          organizationId: 1,
          // Default Organization
          ...rest
        });
        if (req.session) {
          req.session.userId = user.id;
          req.session.organizationId = user.organizationId || null;
        }
        const { password: _, ...userWithoutPassword } = user;
        res.status(201).json({ user: userWithoutPassword });
      } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ error: "Failed to register user" });
      }
    });
    router.post("/login", validateRequest(loginSchema), async (req, res) => {
      try {
        const { email, password } = req.body;
        const user = await storage.getUserByEmail(email);
        if (!user) {
          return res.status(401).json({ error: "Invalid credentials" });
        }
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
          return res.status(401).json({ error: "Invalid credentials" });
        }
        if (req.session) {
          req.session.userId = user.id;
          req.session.organizationId = user.organizationId || null;
        }
        const { password: _, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword });
      } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: "Failed to login" });
      }
    });
    router.post("/logout", (req, res) => {
      if (req.session) {
        req.session.destroy((err) => {
          if (err) {
            return res.status(500).json({ error: "Failed to logout" });
          }
          res.json({ message: "Logged out successfully" });
        });
      } else {
        res.json({ message: "No active session" });
      }
    });
    router.get("/me", authMiddleware, async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Not authenticated" });
        }
        const user = await storage.getUser(req.user.id);
        if (!user) {
          return res.status(404).json({ error: "User not found" });
        }
        const { password: _, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword });
      } catch (error) {
        console.error("Get current user error:", error);
        res.status(500).json({ error: "Failed to get user" });
      }
    });
    auth_default = router;
  }
});

// server/middleware/license.ts
function requireLicense(requiredLicense) {
  return (req, res, next) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user;
    const userLicense = user.licenseType || "dispatcher";
    if (userLicense === "admin" || userLicense === "full") {
      return next();
    }
    const licenses = Array.isArray(requiredLicense) ? requiredLicense : [requiredLicense];
    if (licenses.includes(userLicense)) {
      return next();
    }
    return res.status(403).json({
      message: "Access denied. Required license: " + (Array.isArray(requiredLicense) ? requiredLicense.join(" or ") : requiredLicense),
      userLicense,
      requiredLicense
    });
  };
}
function canManageDocuments(licenseType) {
  return licenseType === "admin" || licenseType === "full" || licenseType === "dispatcher" || licenseType === "tracker" || licenseType === "tracker_full";
}
var init_license = __esm({
  "server/middleware/license.ts"() {
    "use strict";
  }
});

// server/utils/directions.ts
import axios from "axios";
async function getDirectionsRoute(originLat, originLng, destLat, destLng) {
  const apiKey2 = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey2) {
    console.error("GOOGLE_MAPS_API_KEY not found");
    return null;
  }
  try {
    const url = "https://maps.googleapis.com/maps/api/directions/json";
    const response = await axios.get(url, {
      params: {
        origin: `${originLat},${originLng}`,
        destination: `${destLat},${destLng}`,
        key: apiKey2,
        mode: "driving"
      }
    });
    if (response.data.status !== "OK" || !response.data.routes?.length) {
      console.error("Google Directions API error:", response.data.status);
      return null;
    }
    const route = response.data.routes[0];
    const leg = route.legs[0];
    return {
      routePolyline: route.overview_polyline.points,
      distanceMiles: Math.round(leg.distance.value / 1609.34 * 10) / 10,
      // meters to miles
      durationMinutes: Math.round(leg.duration.value / 60)
      // seconds to minutes
    };
  } catch (error) {
    console.error("Error calling Google Directions API:", error);
    return null;
  }
}
var init_directions = __esm({
  "server/utils/directions.ts"() {
    "use strict";
  }
});

// server/utils/update-order-route.ts
async function updateOrderRoute(orderId) {
  const order = await storage.getOrder(orderId);
  if (!order) {
    console.error(`[Update Route] Order ${orderId} not found`);
    return false;
  }
  if (!order.pickupLat || !order.pickupLng || !order.deliveryLat || !order.deliveryLng) {
    console.error(`[Update Route] Order ${orderId} missing coordinates`);
    return false;
  }
  console.log(`[Update Route] Fetching route for Order ${order.orderNumber}...`);
  const directionsResult = await getDirectionsRoute(
    order.pickupLat,
    order.pickupLng,
    order.deliveryLat,
    order.deliveryLng
  );
  if (!directionsResult) {
    console.error(`[Update Route] Failed to get directions for Order ${orderId}`);
    return false;
  }
  await storage.updateOrder(orderId, {
    routePolyline: directionsResult.routePolyline,
    distanceMiles: directionsResult.distanceMiles,
    distanceLeftMiles: directionsResult.distanceMiles
    // Reset to full distance
  });
  console.log(`[Update Route] \u2713 Updated Order ${order.orderNumber}: ${directionsResult.distanceMiles} mi`);
  return true;
}
var init_update_order_route = __esm({
  "server/utils/update-order-route.ts"() {
    "use strict";
    init_storage();
    init_directions();
  }
});

// server/services/gmail-client.ts
import { google } from "googleapis";
import { eq as eq2 } from "drizzle-orm";
function getOAuth2Client() {
  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    REDIRECT_URI
  );
}
function getAuthUrl() {
  const oauth2Client = getOAuth2Client();
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent"
    // Force consent screen to get refresh token
  });
  console.log("[Gmail OAuth] Generated auth URL:", authUrl);
  console.log("[Gmail OAuth] Auth URL contains client_id with leading space:", authUrl.includes("client_id=+") || authUrl.includes("client_id=%20"));
  return authUrl;
}
async function handleOAuthCallback(code, userId) {
  const oauth2Client = getOAuth2Client();
  try {
    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error("Missing tokens from OAuth response");
    }
    const expiresAt = tokens.expiry_date ? new Date(tokens.expiry_date) : new Date(Date.now() + 3600 * 1e3);
    const existingToken = await db.query.gmailTokens.findFirst({
      where: eq2(gmailTokens.userId, userId)
    });
    if (existingToken) {
      await db.update(gmailTokens).set({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
        scope: tokens.scope || SCOPES.join(" "),
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq2(gmailTokens.userId, userId));
    } else {
      await db.insert(gmailTokens).values({
        userId,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
        scope: tokens.scope || SCOPES.join(" ")
      });
    }
    console.log("[Gmail OAuth] Tokens saved successfully for user:", userId);
    return true;
  } catch (error) {
    console.error("[Gmail OAuth] Error exchanging code for tokens:", error);
    throw error;
  }
}
async function getValidAccessToken(userId) {
  const tokenRecord = await db.query.gmailTokens.findFirst({
    where: eq2(gmailTokens.userId, userId)
  });
  if (!tokenRecord) {
    throw new Error("Gmail not connected. Please authorize Gmail access first.");
  }
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: tokenRecord.accessToken,
    refresh_token: tokenRecord.refreshToken,
    expiry_date: new Date(tokenRecord.expiresAt).getTime()
  });
  const needsRefresh = new Date(tokenRecord.expiresAt).getTime() <= Date.now() + 5 * 60 * 1e3;
  if (needsRefresh) {
    console.log("[Gmail Client] Token expired, refreshing...");
    try {
      const { credentials } = await oauth2Client.refreshAccessToken();
      if (!credentials.access_token) {
        throw new Error("Failed to refresh access token");
      }
      const newExpiresAt = credentials.expiry_date ? new Date(credentials.expiry_date) : new Date(Date.now() + 3600 * 1e3);
      await db.update(gmailTokens).set({
        accessToken: credentials.access_token,
        expiresAt: newExpiresAt,
        updatedAt: /* @__PURE__ */ new Date()
      }).where(eq2(gmailTokens.userId, userId));
      console.log("[Gmail Client] Access token refreshed successfully");
      return credentials.access_token;
    } catch (error) {
      console.error("[Gmail Client] Error refreshing token:", error);
      throw new Error("Failed to refresh Gmail access token. Please re-authorize.");
    }
  }
  return tokenRecord.accessToken;
}
async function getGmailClient(userId = 1) {
  const accessToken = await getValidAccessToken(userId);
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });
  return google.gmail({ version: "v1", auth: oauth2Client });
}
async function isGmailConnected(userId) {
  const tokenRecord = await db.query.gmailTokens.findFirst({
    where: eq2(gmailTokens.userId, userId)
  });
  return !!tokenRecord;
}
var GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, REDIRECT_URI, SCOPES;
var init_gmail_client = __esm({
  "server/services/gmail-client.ts"() {
    "use strict";
    init_db();
    init_schema();
    GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `https://${process.env.REPLIT_DEV_DOMAIN}/api/gmail/callback`;
    SCOPES = [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send"
    ];
    console.log("[Gmail OAuth] Configuration loaded:");
    console.log("[Gmail OAuth] Client ID length:", GOOGLE_CLIENT_ID?.length || 0);
    console.log("[Gmail OAuth] Client ID first 20 chars:", GOOGLE_CLIENT_ID?.substring(0, 20) || "MISSING");
    console.log("[Gmail OAuth] Client ID has leading space:", GOOGLE_CLIENT_ID?.startsWith(" "));
    console.log("[Gmail OAuth] Client ID has trailing space:", GOOGLE_CLIENT_ID?.endsWith(" "));
    console.log("[Gmail OAuth] Client Secret length:", GOOGLE_CLIENT_SECRET?.length || 0);
    console.log("[Gmail OAuth] Redirect URI:", REDIRECT_URI);
  }
});

// server/services/gmail-send-service.ts
import { eq as eq3 } from "drizzle-orm";
async function sendEmailViaBroker(params) {
  try {
    const {
      userId,
      organizationId,
      toEmail,
      subject,
      body,
      inReplyTo,
      bidId,
      offerId,
      orderId,
      brokerId
    } = params;
    let fromEmail = "noreply@example.com";
    if (organizationId) {
      const org = await db.query.organizations.findFirst({
        where: eq3(organizations.id, organizationId)
      });
      if (org?.emailAddress) {
        fromEmail = org.emailAddress;
      }
    }
    const gmail = await getGmailClient(userId);
    const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString("base64")}?=`;
    const messageParts = [
      `From: ${fromEmail}`,
      `To: ${toEmail}`,
      `Subject: ${utf8Subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/html; charset=utf-8`,
      `Content-Transfer-Encoding: base64`
    ];
    if (inReplyTo) {
      messageParts.push(`In-Reply-To: ${inReplyTo}`);
      messageParts.push(`References: ${inReplyTo}`);
    }
    messageParts.push("");
    messageParts.push(Buffer.from(body).toString("base64"));
    const message = messageParts.join("\r\n");
    const encodedMessage = Buffer.from(message).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const response = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedMessage
      }
    });
    const gmailMessageId = response.data.id || null;
    console.log("[Gmail Send] Email sent successfully:", {
      to: toEmail,
      subject,
      gmailMessageId
    });
    const [savedMessage] = await db.insert(brokerMessages).values({
      organizationId: organizationId || null,
      bidId: bidId || null,
      orderId: orderId || null,
      offerId: offerId || null,
      brokerId: brokerId || null,
      direction: "outgoing",
      sentVia: "gmail",
      fromEmail,
      toEmail,
      subject,
      body,
      gmailMessageId,
      inReplyTo: inReplyTo || null,
      metadata: {
        userId,
        sentAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    }).returning();
    return {
      success: true,
      messageId: gmailMessageId,
      brokerMessageId: savedMessage.id
    };
  } catch (error) {
    console.error("[Gmail Send] Error sending email:", error);
    return {
      success: false,
      messageId: null,
      brokerMessageId: null,
      error: error.message || "Failed to send email"
    };
  }
}
async function sendBidEmailToBroker(params) {
  const {
    userId,
    organizationId,
    bidId,
    brokerId,
    brokerEmail,
    brokerName,
    offerDetails,
    bidDetails,
    inReplyTo
  } = params;
  const subject = `Bid Offer: ${offerDetails.pickupCity}, ${offerDetails.pickupState} \u2192 ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}`;
  const body = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1976d2; color: white; padding: 15px; text-align: center; border-radius: 5px; }
    .content { padding: 20px; background: #f5f5f5; margin-top: 10px; border-radius: 5px; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #666; }
    .value { color: #333; }
    .price { font-size: 24px; color: #1976d2; font-weight: bold; }
    .footer { margin-top: 20px; font-size: 12px; color: #999; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Bid Offer from Falcon AI TMS</h2>
    </div>
    <div class="content">
      ${brokerName ? `<p>Dear ${brokerName},</p>` : "<p>Hello,</p>"}
      
      <p>We would like to submit the following bid for your freight offer:</p>
      
      <div class="detail-row">
        <span class="label">Route:</span>
        <span class="value">${offerDetails.pickupCity}, ${offerDetails.pickupState} \u2192 ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}</span>
      </div>
      
      ${offerDetails.distanceMiles ? `
      <div class="detail-row">
        <span class="label">Distance:</span>
        <span class="value">${offerDetails.distanceMiles.toFixed(0)} miles</span>
      </div>
      ` : ""}
      
      ${offerDetails.cargoDescription ? `
      <div class="detail-row">
        <span class="label">Cargo:</span>
        <span class="value">${offerDetails.cargoDescription}</span>
      </div>
      ` : ""}
      
      ${bidDetails.vehicleType ? `
      <div class="detail-row">
        <span class="label">Vehicle Type:</span>
        <span class="value">${bidDetails.vehicleType}</span>
      </div>
      ` : ""}
      
      <div class="detail-row" style="margin-top: 20px;">
        <span class="label">Our Bid:</span>
        <div class="price">$${bidDetails.brokerPrice.toFixed(2)}</div>
      </div>
      
      ${bidDetails.notes ? `
      <div class="detail-row" style="margin-top: 20px;">
        <span class="label">Additional Notes:</span>
        <p class="value">${bidDetails.notes}</p>
      </div>
      ` : ""}
      
      <p style="margin-top: 30px;">
        Please confirm this bid at your earliest convenience. We look forward to working with you.
      </p>
      
      <p>
        Best regards,<br>
        Falcon AI TMS Team
      </p>
    </div>
    <div class="footer">
      This is an automated message from Falcon AI TMS. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>
  `.trim();
  return sendEmailViaBroker({
    userId,
    organizationId,
    toEmail: brokerEmail,
    subject,
    body,
    inReplyTo,
    bidId,
    brokerId
  });
}
var init_gmail_send_service = __esm({
  "server/services/gmail-send-service.ts"() {
    "use strict";
    init_gmail_client();
    init_db();
    init_schema();
  }
});

// server/websocket-utils.ts
function setBroadcastEvent(fn) {
  broadcastFunction = fn;
}
function broadcastEvent(event) {
  if (broadcastFunction) {
    broadcastFunction(event);
  }
}
var broadcastFunction;
var init_websocket_utils = __esm({
  "server/websocket-utils.ts"() {
    "use strict";
    broadcastFunction = null;
  }
});

// server/routes/orders.ts
import { Router as Router2 } from "express";
import multer from "multer";
import { eq as eq4, and as and2 } from "drizzle-orm";
var upload, router2, createOrderSchema, updateOrderSchema, orders_default;
var init_orders = __esm({
  "server/routes/orders.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    init_db();
    init_license();
    init_update_order_route();
    init_gmail_send_service();
    init_websocket_utils();
    upload = multer({ storage: multer.memoryStorage() });
    router2 = Router2();
    router2.use(authMiddleware);
    router2.get("/", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { userId } = req.query;
        const orders2 = await storage.getOrders(
          userId ? parseInt(userId) : void 0,
          organizationId
        );
        res.json({ orders: orders2 });
      } catch (error) {
        console.error("Get orders error:", error);
        res.status(500).json({ error: "Failed to fetch orders" });
      }
    });
    router2.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const order = await storage.getOrder(id, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        res.json({ order });
      } catch (error) {
        console.error("Get order error:", error);
        res.status(500).json({ error: "Failed to fetch order" });
      }
    });
    router2.get("/:id/gps-history", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const gpsHistory = await storage.getOrderLocations(id, organizationId);
        res.json({ gpsHistory });
      } catch (error) {
        console.error("Get GPS history error:", error);
        res.status(500).json({ error: "Failed to fetch GPS history" });
      }
    });
    router2.get("/:id/history", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const history = await storage.getOrderHistory(id, organizationId);
        res.json({ history });
      } catch (error) {
        console.error("Get order history error:", error);
        res.status(500).json({ error: "Failed to fetch order history" });
      }
    });
    createOrderSchema = insertOrderSchema.pick({
      userId: true,
      orderNumber: true,
      status: true,
      pickupAddress: true,
      deliveryAddress: true,
      pickupDate: true,
      deliveryDate: true,
      totalPrice: true
    });
    router2.post("/", validateRequest(createOrderSchema), async (req, res) => {
      try {
        const order = await storage.createOrder({
          ...req.body,
          organizationId: req.user?.organizationId ?? null
        });
        res.status(201).json({ order });
      } catch (error) {
        console.error("Create order error:", error);
        res.status(500).json({ error: "Failed to create order" });
      }
    });
    updateOrderSchema = insertOrderSchema.partial().omit({
      id: true,
      userId: true,
      orderNumber: true,
      createdAt: true,
      updatedAt: true
    });
    router2.patch("/:id", validateRequest(updateOrderSchema), async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const oldOrder = await storage.getOrder(id, organizationId);
        if (!oldOrder) {
          return res.status(404).json({ error: "Order not found" });
        }
        const order = await storage.updateOrder(id, req.body);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const userId = req.user?.id;
        const changes = [];
        if (req.body.status && req.body.status !== oldOrder.status) {
          changes.push({
            field: "status",
            oldValue: oldOrder.status,
            newValue: req.body.status,
            description: `Order status changed from "${oldOrder.status}" to "${req.body.status}"`
          });
        }
        if (req.body.pickupAddress || req.body.pickupCity || req.body.pickupState || req.body.pickupDate) {
          const pickupChanges = [];
          if (req.body.pickupAddress && req.body.pickupAddress !== oldOrder.pickupAddress) pickupChanges.push("address");
          if (req.body.pickupCity && req.body.pickupCity !== oldOrder.pickupCity) pickupChanges.push("city");
          if (req.body.pickupState && req.body.pickupState !== oldOrder.pickupState) pickupChanges.push("state");
          if (req.body.pickupDate && req.body.pickupDate !== oldOrder.pickupDate) pickupChanges.push("date");
          if (pickupChanges.length > 0) {
            changes.push({
              field: "pickup",
              oldValue: JSON.stringify({ address: oldOrder.pickupAddress, city: oldOrder.pickupCity, state: oldOrder.pickupState }),
              newValue: JSON.stringify({ address: req.body.pickupAddress || oldOrder.pickupAddress, city: req.body.pickupCity || oldOrder.pickupCity, state: req.body.pickupState || oldOrder.pickupState }),
              description: `Pickup information updated: ${pickupChanges.join(", ")}`
            });
          }
        }
        if (req.body.deliveryAddress || req.body.deliveryCity || req.body.deliveryState || req.body.deliveryDate) {
          const deliveryChanges = [];
          if (req.body.deliveryAddress && req.body.deliveryAddress !== oldOrder.deliveryAddress) deliveryChanges.push("address");
          if (req.body.deliveryCity && req.body.deliveryCity !== oldOrder.deliveryCity) deliveryChanges.push("city");
          if (req.body.deliveryState && req.body.deliveryState !== oldOrder.deliveryState) deliveryChanges.push("state");
          if (req.body.deliveryDate && req.body.deliveryDate !== oldOrder.deliveryDate) deliveryChanges.push("date");
          if (deliveryChanges.length > 0) {
            changes.push({
              field: "delivery",
              oldValue: JSON.stringify({ address: oldOrder.deliveryAddress, city: oldOrder.deliveryCity, state: oldOrder.deliveryState }),
              newValue: JSON.stringify({ address: req.body.deliveryAddress || oldOrder.deliveryAddress, city: req.body.deliveryCity || oldOrder.deliveryCity, state: req.body.deliveryState || oldOrder.deliveryState }),
              description: `Delivery information updated: ${deliveryChanges.join(", ")}`
            });
          }
        }
        if (req.body.cargoDescription || req.body.cargoWeight || req.body.piecesCount) {
          const cargoChanges = [];
          if (req.body.cargoDescription && req.body.cargoDescription !== oldOrder.cargoDescription) cargoChanges.push("description");
          if (req.body.cargoWeight && req.body.cargoWeight !== oldOrder.cargoWeight) cargoChanges.push("weight");
          if (req.body.piecesCount && req.body.piecesCount !== oldOrder.piecesCount) cargoChanges.push("pieces count");
          if (cargoChanges.length > 0) {
            changes.push({
              field: "cargo",
              oldValue: JSON.stringify({ description: oldOrder.cargoDescription, weight: oldOrder.cargoWeight, pieces: oldOrder.piecesCount }),
              newValue: JSON.stringify({ description: req.body.cargoDescription || oldOrder.cargoDescription, weight: req.body.cargoWeight || oldOrder.cargoWeight, pieces: req.body.piecesCount || oldOrder.piecesCount }),
              description: `Cargo details updated: ${cargoChanges.join(", ")}`
            });
          }
        }
        if (req.body.assignedDriverId !== void 0 && req.body.assignedDriverId !== oldOrder.assignedDriverId) {
          changes.push({
            field: "assignedDriverId",
            oldValue: oldOrder.assignedDriverId?.toString() || "null",
            newValue: req.body.assignedDriverId?.toString() || "null",
            description: `Driver assignment changed from ${oldOrder.assignedDriverId || "unassigned"} to ${req.body.assignedDriverId || "unassigned"}`
          });
        }
        if (req.body.assignedVehicleId !== void 0 && req.body.assignedVehicleId !== oldOrder.assignedVehicleId) {
          changes.push({
            field: "assignedVehicleId",
            oldValue: oldOrder.assignedVehicleId?.toString() || "null",
            newValue: req.body.assignedVehicleId?.toString() || "null",
            description: `Vehicle assignment changed from ${oldOrder.assignedVehicleId || "unassigned"} to ${req.body.assignedVehicleId || "unassigned"}`
          });
        }
        for (const change of changes) {
          await storage.createOrderHistory({
            orderId: id,
            userId: userId || null,
            action: `${change.field}_updated`,
            fieldName: change.field,
            oldValue: change.oldValue,
            newValue: change.newValue,
            description: change.description
          });
        }
        if (req.body.pickupAddress || req.body.deliveryAddress || req.body.pickupLat || req.body.deliveryLat) {
          console.log(`[Order Update] Address/coordinates changed for order #${id}, route update may be needed`);
          if (order.pickupLat && order.pickupLng && order.deliveryLat && order.deliveryLng) {
            await updateOrderRoute(order.id);
            const updatedOrder = await storage.getOrder(id, organizationId);
            return res.json({ order: updatedOrder });
          }
        }
        res.json({ order });
      } catch (error) {
        console.error("Update order error:", error);
        res.status(500).json({ error: "Failed to update order" });
      }
    });
    router2.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const order = await storage.getOrder(id, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const deleted = await storage.deleteOrder(id);
        if (!deleted) {
          return res.status(404).json({ error: "Order not found" });
        }
        res.json({ message: "Order deleted successfully" });
      } catch (error) {
        console.error("Delete order error:", error);
        res.status(500).json({ error: "Failed to delete order" });
      }
    });
    router2.get("/:id/documents", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const orderId = parseInt(req.params.id);
        if (isNaN(orderId)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const documents = await storage.getOrderDocuments(orderId, organizationId);
        res.json({ documents });
      } catch (error) {
        console.error("Get order documents error:", error);
        res.status(500).json({ error: "Failed to fetch documents" });
      }
    });
    router2.post("/:id/documents", upload.single("file"), async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const orderId = parseInt(req.params.id);
        if (isNaN(orderId)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const order = await storage.getOrder(orderId, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        if (!req.file) {
          return res.status(400).json({ error: "No file uploaded" });
        }
        const { documentType, notes } = req.body;
        const user = req.user;
        const userType = user.licenseType === "tracker" || user.licenseType === "tracker_full" ? "tracker" : "dispatcher";
        const fileName = `order-${orderId}-${documentType}-${Date.now()}-${req.file.originalname}`;
        const fileUrl = `/uploads/orders/${orderId}/${fileName}`;
        const document = await storage.createOrderDocument({
          orderId,
          documentType,
          fileName: req.file.originalname,
          fileUrl,
          fileSize: req.file.size,
          mimeType: req.file.mimetype,
          uploadedBy: user.id,
          uploadedByType: userType,
          notes,
          status: "pending"
        });
        res.status(201).json({ document });
      } catch (error) {
        console.error("Upload document error:", error);
        res.status(500).json({ error: "Failed to upload document" });
      }
    });
    router2.patch("/:id/documents/:docId", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const orderId = parseInt(req.params.id);
        const docId = parseInt(req.params.docId);
        if (isNaN(orderId) || isNaN(docId)) {
          return res.status(400).json({ error: "Invalid ID" });
        }
        const order = await storage.getOrder(orderId, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const { status, notes } = req.body;
        const user = req.user;
        if (!canManageDocuments(user.licenseType)) {
          return res.status(403).json({ error: "Insufficient permissions" });
        }
        if (!["pending", "approved", "rejected"].includes(status)) {
          return res.status(400).json({ error: "Invalid status" });
        }
        const [document] = await db.update(orderDocuments).set({ status, notes, updatedAt: /* @__PURE__ */ new Date() }).where(and2(
          eq4(orderDocuments.id, docId),
          eq4(orderDocuments.orderId, orderId)
        )).returning();
        if (!document) {
          return res.status(404).json({ error: "Document not found" });
        }
        res.json({ document });
      } catch (error) {
        console.error("Update document error:", error);
        res.status(500).json({ error: "Failed to update document" });
      }
    });
    router2.delete("/:id/documents/:docId", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const orderId = parseInt(req.params.id);
        const docId = parseInt(req.params.docId);
        if (isNaN(orderId) || isNaN(docId)) {
          return res.status(400).json({ error: "Invalid ID" });
        }
        const user = req.user;
        if (!canManageDocuments(user.licenseType)) {
          return res.status(403).json({ error: "Insufficient permissions" });
        }
        const order = await storage.getOrder(orderId, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const deleted = await storage.deleteOrderDocument(docId, organizationId);
        if (!deleted) {
          return res.status(404).json({ error: "Document not found" });
        }
        res.json({ message: "Document deleted successfully" });
      } catch (error) {
        console.error("Delete document error:", error);
        res.status(500).json({ error: "Failed to delete document" });
      }
    });
    router2.post("/:id/update-route", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const success = await updateOrderRoute(id);
        if (!success) {
          return res.status(500).json({ error: "Failed to update route" });
        }
        const updatedOrder = await storage.getOrder(id, organizationId);
        res.json({
          message: "Route updated successfully",
          order: updatedOrder
        });
      } catch (error) {
        console.error("Update route error:", error);
        res.status(500).json({ error: "Failed to update route" });
      }
    });
    router2.get("/:id/messages", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const order = await storage.getOrder(id, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const messages = await storage.getBrokerMessages({ orderId: id });
        res.json({ messages });
      } catch (error) {
        console.error("Get order messages error:", error);
        res.status(500).json({ error: "Failed to fetch messages" });
      }
    });
    router2.post("/:id/messages", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const { subject, body } = req.body;
        if (!body) {
          return res.status(400).json({ error: "Message body is required" });
        }
        const order = await storage.getOrder(id, organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        const offers2 = await storage.getOffers({ userId: order.userId });
        const offer = offers2.offers.find((o) => o.orderId === id);
        if (!offer || !offer.brokerId) {
          return res.status(400).json({ error: "No broker associated with this order" });
        }
        const broker = await db.query.brokers.findFirst({
          where: eq4((await Promise.resolve().then(() => (init_schema(), schema_exports))).brokers.id, offer.brokerId)
        });
        if (!broker || !broker.email) {
          return res.status(400).json({ error: "Broker email not found" });
        }
        const previousMessages = await storage.getBrokerMessages({ orderId: id });
        const lastIncomingMessage = previousMessages.filter((m) => m.direction === "incoming").sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        const emailSubject = subject || `Re: Order ${order.orderNumber}`;
        const result = await sendEmailViaBroker({
          userId: req.user?.id || 1,
          organizationId: 1,
          // Default Organization
          toEmail: broker.email,
          subject: emailSubject,
          body,
          inReplyTo: lastIncomingMessage?.gmailMessageId || null,
          orderId: id,
          brokerId: offer.brokerId
        });
        if (!result.success) {
          return res.status(500).json({ error: result.error || "Failed to send email" });
        }
        broadcastEvent({
          id: 0,
          userId: req.user?.id || null,
          type: "broker_message_sent",
          entityType: "order",
          entityId: id,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            orderId: id,
            brokerId: offer.brokerId,
            subject: emailSubject,
            message: "Message sent to broker via email"
          }
        });
        res.json({
          message: "Email sent successfully",
          messageId: result.messageId,
          brokerMessageId: result.brokerMessageId
        });
      } catch (error) {
        console.error("Send message error:", error);
        res.status(500).json({ error: "Failed to send message" });
      }
    });
    orders_default = router2;
  }
});

// server/services/carrier-pricing-service.ts
function mapVehicleType(vehicleRequired) {
  if (!vehicleRequired) return "CARGO_VAN";
  const normalized = vehicleRequired.toUpperCase().replace(/\s+/g, "_");
  const mapping = {
    "CARGO_VAN": "CARGO_VAN",
    "VAN": "CARGO_VAN",
    "SPRINTER": "CARGO_VAN",
    "BOX_TRUCK": "BOX_TRUCK",
    "BOX": "BOX_TRUCK",
    "SMALL_STRAIGHT": "SMALL_STRAIGHT",
    "STRAIGHT": "SMALL_STRAIGHT",
    "LARGE_STRAIGHT": "LARGE_STRAIGHT",
    "TRACTOR": "TRACTOR_TRAILER",
    "TRACTOR_TRAILER": "TRACTOR_TRAILER",
    "SEMI": "TRACTOR_TRAILER"
  };
  return mapping[normalized] || "CARGO_VAN";
}
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
async function getCoordinates(city, state) {
  const mockCoordinates = {
    "PONCE DE LEON,FL": { lat: 30.7218, lng: -85.9355 },
    "MIAMI,FL": { lat: 25.7617, lng: -80.1918 },
    "CHARLOTTE,NC": { lat: 35.2271, lng: -80.8431 },
    "CHARLESTON,SC": { lat: 32.7765, lng: -79.9311 },
    "CHICAGO,IL": { lat: 41.8781, lng: -87.6298 },
    "DALLAS,TX": { lat: 32.7767, lng: -96.797 },
    "HOUSTON,TX": { lat: 29.7604, lng: -95.3698 },
    "DENVER,CO": { lat: 39.7392, lng: -104.9903 }
  };
  const key = `${city.toUpperCase()},${state.toUpperCase()}`;
  return mockCoordinates[key] || null;
}
async function calculateOfferDistance(offer) {
  if (offer.distanceMiles && offer.distanceMiles > 0) {
    return offer.distanceMiles;
  }
  if (offer.pickupLat && offer.pickupLng && offer.deliveryLat && offer.deliveryLng) {
    return calculateDistance(
      offer.pickupLat,
      offer.pickupLng,
      offer.deliveryLat,
      offer.deliveryLng
    );
  }
  if (offer.pickupCity && offer.pickupState && offer.deliveryCity && offer.deliveryState) {
    const pickupCoords = await getCoordinates(offer.pickupCity, offer.pickupState);
    const deliveryCoords = await getCoordinates(offer.deliveryCity, offer.deliveryState);
    if (pickupCoords && deliveryCoords) {
      return calculateDistance(
        pickupCoords.lat,
        pickupCoords.lng,
        deliveryCoords.lat,
        deliveryCoords.lng
      );
    }
  }
  console.warn(`[Carrier Pricing] No distance available for offer, using 300mi fallback`);
  return 300;
}
function getWeightMultiplier(weightLbs) {
  if (weightLbs <= 2e3) return 1;
  if (weightLbs <= 4e3) return 1.08;
  if (weightLbs <= 8e3) return 1.2;
  if (weightLbs <= 15e3) return 1.35;
  if (weightLbs <= 25e3) return 1.55;
  return 1.8;
}
function calculateLocalPricing(distance, vehicleType, offer) {
  const baseRates = {
    "CARGO_VAN": 1.2,
    "BOX_TRUCK": 1.2,
    "SMALL_STRAIGHT": 1.4,
    "LARGE_STRAIGHT": 1.7,
    "TRACTOR_TRAILER": 2.1
  };
  const minimumPayment = {
    "CARGO_VAN": 500,
    "BOX_TRUCK": 700,
    "SMALL_STRAIGHT": 700,
    "LARGE_STRAIGHT": 900,
    "TRACTOR_TRAILER": 950
  };
  const baseRatePerMile = baseRates[vehicleType] || 1.2;
  const minPayment = minimumPayment[vehicleType] || 500;
  const weight = offer.cargoWeight || 3500;
  const weightMultiplier = getWeightMultiplier(weight);
  let adjustedRate = baseRatePerMile * weightMultiplier;
  let distanceMultiplier = 1;
  if (distance > 1e3) {
    distanceMultiplier = 0.92;
  } else if (distance > 500) {
    distanceMultiplier = 0.96;
  }
  adjustedRate *= distanceMultiplier;
  let basePrice = distance * adjustedRate;
  if (basePrice < minPayment) {
    basePrice = minPayment;
  }
  const breakdown = {
    base_price: Math.round(basePrice * 100) / 100,
    distance_miles: distance,
    base_rate_per_mile: baseRatePerMile,
    weight_lbs: weight,
    weight_multiplier: weightMultiplier,
    distance_multiplier: distanceMultiplier,
    minimum_payment: minPayment,
    modifiers: {}
  };
  let finalPrice = basePrice;
  if (offer.isRefrigerated) {
    finalPrice *= 1.35;
    breakdown.modifiers.refrigeration = "+35%";
  }
  if (offer.isUrgent) {
    finalPrice *= 1.45;
    breakdown.modifiers.urgent = "+45%";
  }
  if (offer.isFragile) {
    finalPrice *= 1.18;
    breakdown.modifiers.fragile = "+18%";
  }
  if (offer.isHazmat) {
    finalPrice *= 1.28;
    breakdown.modifiers.hazmat = "+28%";
  }
  finalPrice = Math.round(finalPrice * 100) / 100;
  const pricePerMile = Math.round(finalPrice / distance * 100) / 100;
  return {
    price: finalPrice,
    pricePerMile,
    breakdown
  };
}
async function getRecommendedDriverPrice(offer) {
  try {
    const distance = await calculateOfferDistance(offer);
    const vehicleType = mapVehicleType(offer.vehicleRequired);
    console.log(`[Carrier Pricing] Calculating price: ${distance}mi, vehicle: ${vehicleType}`);
    const pricing = calculateLocalPricing(distance, vehicleType, offer);
    console.log(`[Carrier Pricing] Recommended price: $${pricing.price} (${pricing.pricePerMile}/mi)`);
    return {
      price: pricing.price,
      pricePerMile: pricing.pricePerMile,
      distance,
      breakdown: pricing.breakdown
    };
  } catch (error) {
    console.error("[Carrier Pricing] Error getting recommendation:", error);
    return null;
  }
}
var PRICING_API_URL;
var init_carrier_pricing_service = __esm({
  "server/services/carrier-pricing-service.ts"() {
    "use strict";
    PRICING_API_URL = process.env.CARRIER_PRICING_API_URL || "https://your-pricing-repl.replit.app";
  }
});

// server/services/proximity-analyzer.ts
function calculateDistance2(lat1, lng1, lat2, lng2) {
  const R = 3959;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10;
}
function toRad(degrees) {
  return degrees * (Math.PI / 180);
}
var ProximityAnalyzer;
var init_proximity_analyzer = __esm({
  "server/services/proximity-analyzer.ts"() {
    "use strict";
    ProximityAnalyzer = class {
      /**
       * Analyze vehicles proximity to offer pickup location
       * @param offer - The freight offer with pickup coordinates
       * @param vehicles - All available vehicles
       * @param maxDistanceMiles - Maximum distance filter (default: 200 miles)
       * @returns Vehicles within radius, sorted by distance (closest first)
       */
      static analyzeProximity(offer, vehicles3, maxDistanceMiles = 200) {
        if (!offer.pickupLat || !offer.pickupLng) {
          console.warn(`[Proximity Analyzer] Offer #${offer.id} missing pickup coordinates`);
          return [];
        }
        const vehiclesWithDistance = vehicles3.map((vehicle) => ({
          ...vehicle,
          distanceToPickup: calculateDistance2(
            offer.pickupLat,
            offer.pickupLng,
            vehicle.lat,
            vehicle.lng
          )
        }));
        const filtered = vehiclesWithDistance.filter((v) => v.distanceToPickup <= maxDistanceMiles).sort((a, b) => a.distanceToPickup - b.distanceToPickup);
        console.log(
          `[Proximity Analyzer] Offer #${offer.id}: Found ${filtered.length}/${vehicles3.length} vehicles within ${maxDistanceMiles} miles`
        );
        return filtered;
      }
      /**
       * Find the nearest vehicle to an offer pickup location
       * @param offer - The freight offer with pickup coordinates
       * @param vehicles - All available vehicles
       * @returns Nearest vehicle with distance, or null if no vehicles available
       */
      static findNearestVehicle(offer, vehicles3) {
        if (!offer.pickupLat || !offer.pickupLng || vehicles3.length === 0) {
          return null;
        }
        const vehiclesWithDistance = vehicles3.map((vehicle) => ({
          ...vehicle,
          distanceToPickup: calculateDistance2(
            offer.pickupLat,
            offer.pickupLng,
            vehicle.lat,
            vehicle.lng
          )
        }));
        const nearest = vehiclesWithDistance.reduce(
          (min, current) => current.distanceToPickup < min.distanceToPickup ? current : min
        );
        return nearest;
      }
      /**
       * Calculate distance between two coordinates (helper function)
       * @param lat1 - Latitude of first point
       * @param lng1 - Longitude of first point
       * @param lat2 - Latitude of second point
       * @param lng2 - Longitude of second point
       * @returns Distance in miles
       */
      static calculateDistance = calculateDistance2;
    };
  }
});

// server/services/vehicle-matcher.ts
var VEHICLE_TYPE_MAPPING, VehicleMatcher;
var init_vehicle_matcher = __esm({
  "server/services/vehicle-matcher.ts"() {
    "use strict";
    init_proximity_analyzer();
    VEHICLE_TYPE_MAPPING = {
      // Cargo Van can handle: Cargo Van, Sprinter loads
      "cargo_van": ["CARGO VAN", "SPRINTER", "VAN"],
      // Small Straight can handle: Small Straight, Cargo Van, Sprinter
      "small_straight": ["SMALL STRAIGHT", "CARGO VAN", "SPRINTER", "VAN"],
      // Large Straight can handle: Large Straight, Small Straight
      "large_straight": ["LARGE STRAIGHT", "SMALL STRAIGHT"],
      // Tractor Trailer can handle: Large Straight, Tractor loads
      "tractor_trailer": ["TRACTOR", "LARGE STRAIGHT", "SEMI", "FLATBED"],
      // Refrigerated trucks
      "refrigerated": ["REEFER", "REFRIGERATED"],
      // Flatbed
      "flatbed": ["FLATBED"]
    };
    VehicleMatcher = class {
      /**
       * Match vehicles to an offer based on multiple criteria
       * @param offer - The freight offer
       * @param allVehicles - All vehicles in fleet
       * @param criteria - Matching criteria
       * @returns Matched vehicles sorted by score (best matches first)
       */
      static matchVehicles(offer, allVehicles, criteria = {}) {
        const {
          maxDistanceMiles = 200,
          requireExactTypeMatch = false,
          excludeOutOfService = true,
          preferAvailable = true
        } = criteria;
        console.log(`[Vehicle Matcher] Matching vehicles for offer #${offer.id}`);
        console.log(`[Vehicle Matcher] Criteria: ${maxDistanceMiles}mi, excludeOutOfService=${excludeOutOfService}`);
        let filteredVehicles = allVehicles;
        if (excludeOutOfService) {
          filteredVehicles = filteredVehicles.filter(
            (v) => v.status !== "out_of_service"
          );
          console.log(
            `[Vehicle Matcher] After status filter: ${filteredVehicles.length}/${allVehicles.length} vehicles`
          );
        }
        const vehiclesWithDistance = ProximityAnalyzer.analyzeProximity(
          offer,
          filteredVehicles,
          maxDistanceMiles
        );
        if (vehiclesWithDistance.length === 0) {
          console.log(`[Vehicle Matcher] No vehicles within ${maxDistanceMiles} miles`);
          return [];
        }
        const typeFilteredVehicles = this.filterByVehicleType(
          offer,
          vehiclesWithDistance,
          requireExactTypeMatch
        );
        console.log(
          `[Vehicle Matcher] After type filter: ${typeFilteredVehicles.length}/${vehiclesWithDistance.length} vehicles`
        );
        const matchedVehicles = typeFilteredVehicles.map(
          (vehicle) => this.calculateMatchScore(offer, vehicle, preferAvailable)
        );
        const sorted = matchedVehicles.sort((a, b) => b.matchScore - a.matchScore);
        console.log(
          `[Vehicle Matcher] Final matches: ${sorted.length} vehicles (top score: ${sorted[0]?.matchScore || 0})`
        );
        return sorted;
      }
      /**
       * Filter vehicles by type compatibility with cargo requirements
       */
      static filterByVehicleType(offer, vehicles3, requireExact) {
        const requiredType = offer.vehicleRequired?.toUpperCase() || offer.loadType?.toUpperCase();
        if (!requiredType) {
          return vehicles3;
        }
        if (requireExact) {
          return vehicles3.filter(
            (v) => v.vehicleType.toUpperCase().includes(requiredType) || requiredType.includes(v.vehicleType.toUpperCase())
          );
        }
        return vehicles3.filter((vehicle) => {
          const vehicleType = vehicle.vehicleType.toLowerCase();
          for (const [type, compatibleLoads] of Object.entries(VEHICLE_TYPE_MAPPING)) {
            if (vehicleType.includes(type.replace("_", " "))) {
              return compatibleLoads.some(
                (load) => requiredType.includes(load)
              );
            }
          }
          return vehicleType.includes(requiredType.toLowerCase()) || requiredType.toLowerCase().includes(vehicleType);
        });
      }
      /**
       * Calculate match score for a vehicle (0-100)
       * Higher score = better match
       */
      static calculateMatchScore(offer, vehicle, preferAvailable) {
        let score = 0;
        const reasons = [];
        const maxDistance = 200;
        const distanceScore = Math.max(0, 50 - vehicle.distanceToPickup / maxDistance * 50);
        score += distanceScore;
        reasons.push(`${vehicle.distanceToPickup}mi away`);
        if (vehicle.status === "available") {
          score += 30;
          reasons.push("Available now");
        } else if (vehicle.status === "in_service" && preferAvailable) {
          score += 15;
          reasons.push("Currently in service");
        } else if (vehicle.status === "busy") {
          score += 5;
          reasons.push("Busy");
        }
        const requiredType = offer.vehicleRequired?.toUpperCase() || offer.loadType?.toUpperCase();
        if (requiredType) {
          const vehicleType = vehicle.vehicleType.toUpperCase();
          if (vehicleType.includes(requiredType) || requiredType.includes(vehicleType)) {
            score += 20;
            reasons.push("Exact type match");
          } else {
            score += 10;
            reasons.push("Compatible type");
          }
        }
        if (offer.isRefrigerated && vehicle.vehicleType.toLowerCase().includes("refrigerated")) {
          score += 10;
          reasons.push("Refrigerated capability");
        }
        if (offer.cargoWeight && vehicle.payloadLbs) {
          if (offer.cargoWeight <= vehicle.payloadLbs) {
            score += 5;
            reasons.push("Sufficient capacity");
          } else {
            score -= 20;
            reasons.push("\u26A0\uFE0F Weight exceeds capacity");
          }
        }
        return {
          ...vehicle,
          matchScore: Math.round(score),
          matchReasons: reasons
        };
      }
      /**
       * Get the best matching vehicle for an offer
       * @param offer - The freight offer
       * @param allVehicles - All vehicles in fleet
       * @param criteria - Matching criteria
       * @returns Best matched vehicle or null if none found
       */
      static findBestMatch(offer, allVehicles, criteria = {}) {
        const matches = this.matchVehicles(offer, allVehicles, criteria);
        return matches[0] || null;
      }
    };
  }
});

// server/services/economic-calculator.ts
import axios2 from "axios";
var EconomicCalculator;
var init_economic_calculator = __esm({
  "server/services/economic-calculator.ts"() {
    "use strict";
    init_proximity_analyzer();
    EconomicCalculator = class {
      static PRICING_API_URL = process.env.CARRIER_PRICING_API_URL || "https://carrier-pricing-engine.replit.app/api/pricing";
      static DEFAULT_MARGIN_PERCENT = 5;
      // 5% minimum margin
      /**
       * Calculate complete pricing for an offer with a specific vehicle
       * @param offer - The freight offer
       * @param vehicle - The assigned vehicle
       * @param customMarginPercent - Custom margin percentage (default: 5%)
       * @returns Complete pricing recommendation
       */
      static async calculatePricing(offer, vehicle, customMarginPercent = this.DEFAULT_MARGIN_PERCENT) {
        console.log(`[Economic Calculator] Calculating pricing for offer #${offer.id} with vehicle #${vehicle.id}`);
        const deadheadMiles = this.calculateDeadheadDistance(offer, vehicle);
        const deliveryMiles = this.calculateDeliveryDistance(offer);
        console.log(`[Economic Calculator] Deadhead: ${deadheadMiles}mi, Delivery: ${deliveryMiles}mi`);
        const deliveryCost = await this.getCarrierPricing(offer, vehicle, deliveryMiles);
        const deadheadCost = await this.getCarrierPricing(offer, vehicle, deadheadMiles, true);
        const totalCost = deadheadCost + deliveryCost;
        const brokerPrice = totalCost * (1 + customMarginPercent / 100);
        let driverPrice;
        if (offer.price) {
          driverPrice = offer.price * 0.95;
        } else {
          driverPrice = totalCost;
        }
        const margin = brokerPrice - driverPrice;
        const marginPercent = margin / brokerPrice * 100;
        console.log(
          `[Economic Calculator] Broker: $${brokerPrice.toFixed(2)}, Driver: $${driverPrice.toFixed(2)}, Margin: ${marginPercent.toFixed(1)}%`
        );
        return {
          baseRate: deliveryCost,
          deadheadCost,
          totalCost,
          brokerPrice: Math.round(brokerPrice * 100) / 100,
          driverPrice: Math.round(driverPrice * 100) / 100,
          margin: Math.round(margin * 100) / 100,
          marginPercent: Math.round(marginPercent * 10) / 10,
          distanceMiles: deliveryMiles,
          deadheadMiles
        };
      }
      /**
       * Get pricing recommendation from external Carrier Pricing Engine API
       */
      static async getCarrierPricing(offer, vehicle, distanceMiles, isDeadhead = false) {
        try {
          const vehicleTypeMap = {
            "cargo_van": "cargo_van",
            "small_straight": "box_truck",
            "large_straight": "box_truck",
            "tractor_trailer": "tractor",
            "refrigerated": "box_truck",
            "flatbed": "tractor"
          };
          const vehicleType = vehicleTypeMap[vehicle.vehicleType.toLowerCase()] || "cargo_van";
          const payload = {
            vehicle_type: vehicleType,
            distance: distanceMiles,
            services: {
              refrigeration: offer.isRefrigerated && !isDeadhead,
              urgent: offer.isUrgent && !isDeadhead,
              fragile: offer.isFragile && !isDeadhead,
              hazmat: offer.isHazmat && !isDeadhead
            }
          };
          console.log(`[Pricing API] Request:`, payload);
          const response = await axios2.post(
            this.PRICING_API_URL,
            payload,
            { timeout: 5e3 }
          );
          const cost = response.data.total_cost;
          console.log(
            `[Pricing API] ${isDeadhead ? "Deadhead" : "Delivery"} cost: $${cost.toFixed(2)}`
          );
          return cost;
        } catch (error) {
          console.error(`[Pricing API] Error:`, error.message);
          return this.calculateFallbackPricing(vehicle, distanceMiles, offer, isDeadhead);
        }
      }
      /**
       * Get weight multiplier based on cargo weight
       * Per Carrier Pricing Engine documentation
       */
      static getWeightMultiplier(weightLbs) {
        if (weightLbs <= 2e3) return 1;
        if (weightLbs <= 4e3) return 1.08;
        if (weightLbs <= 8e3) return 1.2;
        if (weightLbs <= 15e3) return 1.35;
        if (weightLbs <= 25e3) return 1.55;
        return 1.8;
      }
      /**
       * Fallback pricing calculation if Carrier Pricing Engine API is unavailable
       * Based on Carrier Pricing Engine documentation
       * Includes: base rates, weight multipliers, distance discounts, service modifiers, minimum payment
       */
      static calculateFallbackPricing(vehicle, distanceMiles, offer, isDeadhead) {
        console.log(`[Economic Calculator] Using fallback pricing`);
        const baseRates = {
          "cargo_van": 1.2,
          "box_truck": 1.2,
          "small_straight": 1.4,
          "large_straight": 1.7,
          "tractor_trailer": 2.1,
          "refrigerated": 1.4,
          // Treat as small_straight
          "flatbed": 2.1
          // Treat as tractor
        };
        const minimumPayment = {
          "cargo_van": 500,
          "box_truck": 700,
          "small_straight": 700,
          "large_straight": 900,
          "tractor_trailer": 950,
          "refrigerated": 700,
          "flatbed": 950
        };
        const vehicleType = vehicle.vehicleType.toLowerCase();
        const baseRate = baseRates[vehicleType] || 1.2;
        const minPayment = minimumPayment[vehicleType] || 500;
        const weight = offer.cargoWeight || 3500;
        const weightMultiplier = !isDeadhead ? this.getWeightMultiplier(weight) : 1;
        let adjustedRate = baseRate * weightMultiplier;
        let distanceMultiplier = 1;
        if (distanceMiles > 1e3) {
          distanceMultiplier = 0.92;
        } else if (distanceMiles > 500) {
          distanceMultiplier = 0.96;
        }
        adjustedRate *= distanceMultiplier;
        let basePrice = distanceMiles * adjustedRate;
        if (!isDeadhead && basePrice < minPayment) {
          basePrice = minPayment;
        }
        let finalPrice = basePrice;
        if (!isDeadhead) {
          if (offer.isRefrigerated) finalPrice *= 1.35;
          if (offer.isUrgent) finalPrice *= 1.45;
          if (offer.isFragile) finalPrice *= 1.18;
          if (offer.isHazmat) finalPrice *= 1.28;
        }
        return Math.round(finalPrice * 100) / 100;
      }
      /**
       * Calculate deadhead distance (empty miles from vehicle to pickup)
       */
      static calculateDeadheadDistance(offer, vehicle) {
        if (!offer.pickupLat || !offer.pickupLng) {
          return 0;
        }
        return calculateDistance2(
          vehicle.lat,
          vehicle.lng,
          offer.pickupLat,
          offer.pickupLng
        );
      }
      /**
       * Calculate delivery distance (pickup to delivery)
       */
      static calculateDeliveryDistance(offer) {
        if (!offer.pickupLat || !offer.pickupLng || !offer.deliveryLat || !offer.deliveryLng) {
          return 500;
        }
        return calculateDistance2(
          offer.pickupLat,
          offer.pickupLng,
          offer.deliveryLat,
          offer.deliveryLng
        );
      }
      /**
       * Validate if a bid is economically viable
       * @param pricing - Pricing recommendation
       * @param minMarginPercent - Minimum acceptable margin percentage
       * @returns true if viable, false otherwise
       */
      static isEconomicallyViable(pricing, minMarginPercent = this.DEFAULT_MARGIN_PERCENT) {
        return pricing.marginPercent >= minMarginPercent;
      }
      /**
       * Adjust pricing to meet minimum margin requirement
       * @param pricing - Current pricing
       * @param targetMarginPercent - Target margin percentage
       * @returns Adjusted pricing
       */
      static adjustToTargetMargin(pricing, targetMarginPercent) {
        const newBrokerPrice = pricing.driverPrice / (1 - targetMarginPercent / 100);
        const newMargin = newBrokerPrice - pricing.driverPrice;
        return {
          ...pricing,
          brokerPrice: Math.round(newBrokerPrice * 100) / 100,
          margin: Math.round(newMargin * 100) / 100,
          marginPercent: targetMarginPercent
        };
      }
    };
  }
});

// server/services/gemini-ai-service.ts
import { GoogleGenerativeAI } from "@google/generative-ai";
function getGeminiService() {
  if (!geminiService) {
    geminiService = new GeminiAIService();
  }
  return geminiService;
}
var GeminiAIService, geminiService;
var init_gemini_ai_service = __esm({
  "server/services/gemini-ai-service.ts"() {
    "use strict";
    GeminiAIService = class {
      genAI;
      model;
      constructor() {
        const apiKey2 = process.env.GOOGLE_AI_API_KEY;
        if (!apiKey2) {
          throw new Error("GOOGLE_AI_API_KEY environment variable not set");
        }
        this.genAI = new GoogleGenerativeAI(apiKey2);
        this.model = this.genAI.getGenerativeModel({
          model: "gemini-2.0-flash-exp"
        });
      }
      /**
       * Analyze an offer and pricing to generate AI economic insights
       * @param offer - The freight offer
       * @param pricing - Calculated pricing recommendation
       * @param bidHistory - Optional historical bid data for context
       * @returns AI-generated economic insights
       */
      async analyzeOffer(offer, pricing, bidHistory) {
        console.log(`[Gemini AI] Analyzing offer #${offer.id}`);
        try {
          const prompt = this.buildAnalysisPrompt(offer, pricing, bidHistory);
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          const text2 = response.text();
          console.log(`[Gemini AI] Raw response:`, text2.substring(0, 200));
          const insights = this.parseAIResponse(text2, pricing);
          console.log(
            `[Gemini AI] Analysis complete: ${insights.recommendation}, win probability: ${insights.winProbability}%`
          );
          return insights;
        } catch (error) {
          console.error(`[Gemini AI] Error:`, error.message);
          return this.getFallbackInsights(pricing);
        }
      }
      /**
       * Build detailed analysis prompt for Gemini
       */
      buildAnalysisPrompt(offer, pricing, bidHistory) {
        const route = `${offer.pickupCity || "Unknown"}, ${offer.pickupState || ""} \u2192 ${offer.deliveryCity || "Unknown"}, ${offer.deliveryState || ""}`;
        let prompt = `As an expert freight logistics analyst, analyze this bid opportunity:

**ROUTE DETAILS:**
- Origin: ${offer.pickupCity}, ${offer.pickupState}
- Destination: ${offer.deliveryCity}, ${offer.deliveryState}
- Distance: ${pricing.distanceMiles} miles
- Deadhead: ${pricing.deadheadMiles} miles

**CARGO DETAILS:**
- Type: ${offer.loadType || offer.vehicleRequired || "Standard"}
- Weight: ${offer.cargoWeight || "N/A"} lbs
- Special Requirements: ${this.getSpecialRequirements(offer)}

**PRICING ANALYSIS:**
- Our Broker Quote: $${pricing.brokerPrice}
- Driver Payment: $${pricing.driverPrice}
- Our Margin: $${pricing.margin} (${pricing.marginPercent}%)
- Original Broker Offer: $${offer.price || "N/A"}
- Deadhead Cost: $${pricing.deadheadCost}
- Delivery Cost: $${pricing.baseRate}

**MARKET CONTEXT:**`;
        if (bidHistory) {
          prompt += `
- Historical Win Rate: ${bidHistory.averageWinRate.toFixed(1)}%
- Average Margin: ${bidHistory.averageMargin.toFixed(1)}%
- Total Bids: ${bidHistory.totalBids} (Won: ${bidHistory.wonBids}, Lost: ${bidHistory.lostBids})`;
        } else {
          prompt += `
- No historical data available`;
        }
        prompt += `

**ANALYSIS REQUIRED:**
Provide a structured analysis in the following format:

WIN_PROBABILITY: [0-100] (likelihood of broker accepting this bid)
RECOMMENDATION: [BID|PASS|NEGOTIATE] (suggested action)
MARKET_RATE: [dollar amount or null] (estimated market rate for this route)
MARGIN_HEALTH: [EXCELLENT|GOOD|FAIR|POOR] (assessment of profit margin)
COMPETITIVENESS_SCORE: [0-100] (how competitive our bid is)
REASONING: [2-3 sentences explaining your recommendation]
RISKS: [comma-separated list of risks]
OPPORTUNITIES: [comma-separated list of opportunities]

Base your analysis on:
1. Route economics (distance, deadhead ratio)
2. Margin health (is ${pricing.marginPercent}% sustainable?)
3. Special cargo requirements impact
4. Market competitiveness
5. Historical performance (if available)`;
        return prompt;
      }
      /**
       * Parse Gemini's text response into structured insights
       */
      parseAIResponse(text2, pricing) {
        const extract = (label, defaultValue = null) => {
          const regex = new RegExp(`${label}:\\s*(.+?)(?=\\n|$)`, "i");
          const match = text2.match(regex);
          return match ? match[1].trim() : defaultValue;
        };
        const winProbability = parseInt(extract("WIN_PROBABILITY", "65")) || 65;
        const recommendation = extract("RECOMMENDATION", "BID")?.toUpperCase() || "BID";
        const marketRateStr = extract("MARKET_RATE", "null");
        const marketRate = marketRateStr !== "null" ? parseFloat(marketRateStr) : null;
        const marginHealth = extract("MARGIN_HEALTH", "GOOD")?.toUpperCase() || "GOOD";
        const competitivenessScore = parseInt(extract("COMPETITIVENESS_SCORE", "70")) || 70;
        const reasoning = extract("REASONING", "Bid appears economically viable based on current market conditions.");
        const risksStr = extract("RISKS", "Market volatility");
        const opportunitiesStr = extract("OPPORTUNITIES", "Good route for backhaul");
        const risks = risksStr.split(",").map((r) => r.trim()).filter((r) => r);
        const opportunities = opportunitiesStr.split(",").map((o) => o.trim()).filter((o) => o);
        return {
          winProbability: Math.min(100, Math.max(0, winProbability)),
          recommendation,
          marketRate,
          marginHealth,
          reasoning,
          risks,
          opportunities,
          competitivenessScore: Math.min(100, Math.max(0, competitivenessScore))
        };
      }
      /**
       * Get fallback insights if AI fails
       */
      getFallbackInsights(pricing) {
        let recommendation = "BID";
        let marginHealth = "GOOD";
        let winProbability = 65;
        if (pricing.marginPercent < 3) {
          recommendation = "PASS";
          marginHealth = "POOR";
          winProbability = 40;
        } else if (pricing.marginPercent < 5) {
          recommendation = "NEGOTIATE";
          marginHealth = "FAIR";
          winProbability = 55;
        } else if (pricing.marginPercent > 10) {
          marginHealth = "EXCELLENT";
          winProbability = 80;
        }
        return {
          winProbability,
          recommendation,
          marketRate: null,
          marginHealth,
          reasoning: "Economic analysis based on margin and cost structure. AI analysis unavailable.",
          risks: ["Market volatility", "Fuel price fluctuations"],
          opportunities: ["Potential for backhaul", "Route optimization"],
          competitivenessScore: 70
        };
      }
      /**
       * Get special requirements summary for an offer
       */
      getSpecialRequirements(offer) {
        const requirements = [];
        if (offer.isHazmat) requirements.push("Hazmat");
        if (offer.isRefrigerated) requirements.push("Refrigerated");
        if (offer.isUrgent) requirements.push("Urgent");
        if (offer.isFragile) requirements.push("Fragile");
        if (offer.requiresLiftgate) requirements.push("Liftgate");
        if (offer.requiresDockLevel) requirements.push("Dock Level");
        return requirements.length > 0 ? requirements.join(", ") : "None";
      }
      /**
       * Analyze historical bid performance
       * @param bids - Array of historical bids
       * @returns Aggregated insights and recommendations
       */
      async analyzeBidPerformance(bids2) {
        console.log(`[Gemini AI] Analyzing ${bids2.length} historical bids`);
        if (bids2.length === 0) {
          return {
            summary: "No historical bid data available for analysis.",
            recommendations: ["Start bidding to build historical data"],
            trends: []
          };
        }
        try {
          const wonBids = bids2.filter((b) => b.brokerStatus === "confirmed" && b.driverStatus === "accepted");
          const winRate = wonBids.length / bids2.length * 100;
          const avgMargin = wonBids.reduce((sum, b) => sum + (b.marginPercent || 0), 0) / (wonBids.length || 1);
          const prompt = `As a freight logistics analyst, analyze this bid performance data:

**OVERALL STATS:**
- Total Bids: ${bids2.length}
- Won Bids: ${wonBids.length}
- Win Rate: ${winRate.toFixed(1)}%
- Average Margin (Won Bids): ${avgMargin.toFixed(1)}%

Provide:
1. SUMMARY: 2-3 sentence performance summary
2. RECOMMENDATIONS: 3-5 actionable recommendations (one per line)
3. TRENDS: 2-3 observed trends (one per line)

Format as:
SUMMARY: [text]
RECOMMENDATIONS:
- [recommendation 1]
- [recommendation 2]
TRENDS:
- [trend 1]
- [trend 2]`;
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          const text2 = response.text();
          const summaryMatch = text2.match(/SUMMARY:\s*([\s\S]+?)(?=RECOMMENDATIONS:|$)/i);
          const recommendationsMatch = text2.match(/RECOMMENDATIONS:\s*([\s\S]+?)(?=TRENDS:|$)/i);
          const trendsMatch = text2.match(/TRENDS:\s*([\s\S]+?)$/i);
          const summary = summaryMatch?.[1]?.trim() || "Performance analysis complete.";
          const recommendations = recommendationsMatch?.[1]?.split("\n").map((r) => r.replace(/^-\s*/, "").trim()).filter((r) => r) || [];
          const trends = trendsMatch?.[1]?.split("\n").map((t) => t.replace(/^-\s*/, "").trim()).filter((t) => t) || [];
          return { summary, recommendations, trends };
        } catch (error) {
          console.error(`[Gemini AI] Performance analysis error:`, error.message);
          const wonBidsCount = bids2.filter((b) => b.brokerStatus === "confirmed" && b.driverStatus === "accepted").length;
          return {
            summary: `Win rate: ${(wonBidsCount / bids2.length * 100).toFixed(1)}%`,
            recommendations: ["Optimize pricing strategy", "Focus on high-margin routes"],
            trends: ["Market data insufficient for trend analysis"]
          };
        }
      }
      /**
       * Classify uploaded documents to determine if they are driver or vehicle documents
       * @param documents - Array of document objects with base64 images
       * @returns Document classification result with type and confidence
       */
      async classifyDocuments(documents) {
        console.log(`[Gemini AI] Classifying ${documents.length} documents`);
        if (documents.length === 0) {
          throw new Error("No documents provided for classification");
        }
        try {
          const prompt = `You are a document classification expert for a Transportation Management System. 
Analyze the provided documents and determine if they are DRIVER documents or VEHICLE documents.

**DRIVER DOCUMENTS include:**
- Driver's License (DL)
- Commercial Driver's License (CDL)
- DOT Medical Card
- Driver profile information
- Employment documents with driver name and license

**VEHICLE DOCUMENTS include:**
- Vehicle Registration
- VIN (Vehicle Identification Number) plate/sticker
- Insurance card/policy (for vehicle)
- DOT inspection certificate
- Title certificate
- Vehicle specifications sheet

**INSTRUCTIONS:**
1. Carefully examine each uploaded document image
2. Identify what type of document it is
3. Determine if it's primarily a DRIVER document or VEHICLE document
4. Provide your classification with confidence (0-100)

**RESPONSE FORMAT (JSON only, no markdown):**
{
  "documentType": "driver" or "vehicle" or "unknown",
  "confidence": 85,
  "reasoning": "Detected a driver's license with personal information and CDL endorsements",
  "detectedDocuments": ["Driver License", "CDL Card"]
}

Analyze the uploaded documents now:`;
          const parts = [{ text: prompt }];
          for (const doc of documents) {
            parts.push({
              inlineData: {
                mimeType: doc.mimeType,
                data: doc.base64Image
              }
            });
          }
          const visionModel = this.genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp"
          });
          const result = await visionModel.generateContent(parts);
          const response = await result.response;
          const text2 = response.text();
          console.log(`[Gemini AI] Classification response:`, text2.substring(0, 200));
          const cleanedText = text2.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
          const parsed = JSON.parse(cleanedText);
          console.log(
            `[Gemini AI] Classification: ${parsed.documentType} (${parsed.confidence}% confidence)`
          );
          return {
            documentType: parsed.documentType || "unknown",
            confidence: parsed.confidence || 0,
            reasoning: parsed.reasoning || "",
            detectedDocuments: parsed.detectedDocuments || []
          };
        } catch (error) {
          console.error(`[Gemini AI] Document classification error:`, error.message);
          const fileNames = documents.map((d) => d.fileName.toLowerCase()).join(" ");
          if (fileNames.includes("license") || fileNames.includes("cdl") || fileNames.includes("medical")) {
            return {
              documentType: "driver",
              confidence: 50,
              reasoning: "Fallback classification based on file names (license/CDL/medical keywords detected)",
              detectedDocuments: ["Unknown driver document"]
            };
          } else if (fileNames.includes("registration") || fileNames.includes("vin") || fileNames.includes("title")) {
            return {
              documentType: "vehicle",
              confidence: 50,
              reasoning: "Fallback classification based on file names (registration/VIN/title keywords detected)",
              detectedDocuments: ["Unknown vehicle document"]
            };
          }
          throw new Error(`Failed to classify documents: ${error.message}`);
        }
      }
      /**
       * Analyze driver documents using Gemini Vision to extract structured data
       * @param documents - Array of document objects with base64 images and document types
       * @param hints - Optional hints about the driver (existing partial data)
       * @returns Structured driver data with confidence scores
       */
      async analyzeDriverDocuments(documents, hints) {
        console.log(`[Gemini AI] Analyzing ${documents.length} driver documents`);
        if (documents.length === 0) {
          throw new Error("No documents provided for analysis");
        }
        try {
          const prompt = this.buildDocumentAnalysisPrompt(documents, hints);
          const parts = [
            { text: prompt }
          ];
          for (const doc of documents) {
            parts.push({
              inlineData: {
                mimeType: doc.mimeType,
                data: doc.base64Image
              }
            });
          }
          const visionModel = this.genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp"
          });
          const result = await visionModel.generateContent(parts);
          const response = await result.response;
          const text2 = response.text();
          console.log(`[Gemini AI] Document analysis response:`, text2.substring(0, 300));
          const parsed = this.parseDocumentAnalysisResponse(text2);
          console.log(
            `[Gemini AI] Extracted ${Object.keys(parsed.extractedData).length} fields, missing ${parsed.missingFields.length} required fields`
          );
          return parsed;
        } catch (error) {
          console.error(`[Gemini AI] Document analysis error:`, error.message);
          throw new Error(`Failed to analyze driver documents: ${error.message}`);
        }
      }
      /**
       * Build document analysis prompt for Gemini Vision
       */
      buildDocumentAnalysisPrompt(documents, hints) {
        const docTypes = documents.map((d) => d.documentType).join(", ");
        let prompt = `You are a document analysis expert for a Transportation Management System. Analyze the provided driver documents (${docTypes}) and extract ALL relevant information.

**REQUIRED FIELDS TO EXTRACT:**
- firstName: Driver's legal first name
- lastName: Driver's legal last name
- email: Email address (if visible)
- phone: Phone number (if visible)
- licenseNumber: Driver's license number or CDL number
- licenseState: Two-letter state code where license was issued
- licenseClass: License class (A, B, C, etc.)
- licenseExpiryDate: License expiration date (YYYY-MM-DD format)
- dateOfBirth: Date of birth (YYYY-MM-DD format)
- address: Full street address
- city: City
- state: Two-letter state code
- zipCode: ZIP code
- dotMedicalExpiry: DOT medical certificate expiration date (YYYY-MM-DD format) if available

**INSTRUCTIONS:**
1. Extract ALL visible information from the documents
2. For dates, convert to YYYY-MM-DD format
3. For state codes, use standard two-letter abbreviations (e.g., CA, TX, NY)
4. For license class, extract the highest class (A is higher than B, B is higher than C)
5. If information is unclear or not visible, mark with NULL
6. Provide confidence score (0.0-1.0) for each extracted field

**OUTPUT FORMAT (JSON):**
{
  "extractedData": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com" or NULL,
    "phone": "+1-555-0100" or NULL,
    "licenseNumber": "D1234567",
    "licenseState": "CA",
    "licenseClass": "A",
    "licenseExpiryDate": "2026-05-15",
    "dateOfBirth": "1985-03-20",
    "address": "123 Main St",
    "city": "Los Angeles",
    "state": "CA",
    "zipCode": "90001",
    "dotMedicalExpiry": "2025-12-31" or NULL
  },
  "confidence": {
    "firstName": 0.95,
    "lastName": 0.95,
    "licenseNumber": 0.90,
    ...
  },
  "missingFields": ["email", "phone"],
  "warnings": ["License expires in 3 months", "Medical certificate not found"]
}`;
        if (hints && Object.keys(hints).length > 0) {
          prompt += `

**EXISTING PARTIAL DATA (verify/augment):**
${JSON.stringify(hints, null, 2)}`;
        }
        prompt += `

**IMPORTANT:** Return ONLY valid JSON. No markdown, no code blocks, no additional text.`;
        return prompt;
      }
      /**
       * Parse Gemini's document analysis response
       */
      parseDocumentAnalysisResponse(text2) {
        try {
          let cleanText = text2.trim();
          if (cleanText.startsWith("```")) {
            cleanText = cleanText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
          }
          cleanText = cleanText.replace(/:\s*NULL\b/g, ": null");
          const parsed = JSON.parse(cleanText);
          if (!parsed.extractedData || !parsed.confidence) {
            throw new Error("Invalid response structure");
          }
          return {
            extractedData: parsed.extractedData || {},
            confidence: parsed.confidence || {},
            missingFields: parsed.missingFields || [],
            warnings: parsed.warnings || []
          };
        } catch (error) {
          console.error(`[Gemini AI] Failed to parse document analysis:`, error.message);
          console.error("Raw text:", text2);
          return {
            extractedData: {},
            confidence: {},
            missingFields: [
              "firstName",
              "lastName",
              "licenseNumber",
              "licenseState",
              "licenseClass",
              "licenseExpiryDate",
              "dateOfBirth"
            ],
            warnings: ["Failed to parse AI response - manual entry required"]
          };
        }
      }
      /**
       * Analyze vehicle documents using Gemini Vision to extract structured data
       * @param documents - Array of document objects with base64 images and document types
       * @param hints - Optional hints about the vehicle (existing partial data)
       * @returns Structured vehicle data with confidence scores
       */
      async analyzeVehicleDocuments(documents, hints) {
        console.log(`[Gemini AI] Analyzing ${documents.length} vehicle documents`);
        if (documents.length === 0) {
          throw new Error("No documents provided for analysis");
        }
        try {
          const prompt = this.buildVehicleDocumentAnalysisPrompt(documents, hints);
          const parts = [
            { text: prompt }
          ];
          for (const doc of documents) {
            parts.push({
              inlineData: {
                mimeType: doc.mimeType,
                data: doc.base64Image
              }
            });
          }
          const visionModel = this.genAI.getGenerativeModel({
            model: "gemini-2.0-flash-exp"
          });
          const result = await visionModel.generateContent(parts);
          const response = await result.response;
          const text2 = response.text();
          console.log(`[Gemini AI] Vehicle document analysis response:`, text2.substring(0, 300));
          const parsed = this.parseDocumentAnalysisResponse(text2);
          console.log(
            `[Gemini AI] Extracted ${Object.keys(parsed.extractedData).length} vehicle fields, missing ${parsed.missingFields.length} required fields`
          );
          return parsed;
        } catch (error) {
          console.error(`[Gemini AI] Vehicle document analysis error:`, error.message);
          throw new Error(`Failed to analyze vehicle documents: ${error.message}`);
        }
      }
      /**
       * Build vehicle document analysis prompt for Gemini Vision
       */
      buildVehicleDocumentAnalysisPrompt(documents, hints) {
        const docTypes = documents.map((d) => d.documentType).join(", ");
        let prompt = `You are a document analysis expert for a Transportation Management System. Analyze the provided vehicle documents (${docTypes}) and extract ALL relevant information.

**REQUIRED FIELDS TO EXTRACT:**
- vin: Vehicle Identification Number (17 characters)
- make: Vehicle manufacturer (e.g., Ford, Freightliner, International)
- model: Vehicle model (e.g., F-150, Cascadia, ProStar)
- year: Manufacturing year (e.g., 2020, 2021)
- licensePlate: License plate number
- licensePlateState: Two-letter state code where vehicle is registered
- color: Vehicle color if visible

**INSURANCE INFORMATION:**
- insuranceCompany: Insurance provider name
- insurancePolicy: Insurance policy number
- insuranceExpiry: Insurance expiration date (YYYY-MM-DD format)

**REGISTRATION INFORMATION:**
- registrationNumber: Vehicle registration number
- registrationState: Two-letter state code
- registrationExpiry: Registration expiration date (YYYY-MM-DD format)

**DOT INSPECTION:**
- dotInspectionDate: Last DOT inspection date (YYYY-MM-DD format)
- dotInspectionExpiry: DOT inspection expiration date (YYYY-MM-DD format)

**VEHICLE SPECIFICATIONS:**
- vehicleType: Type of vehicle (cargo_van, sprinter, box_truck, straight_truck, tractor, etc.)
- payloadLbs: Payload capacity in pounds if visible

**INSTRUCTIONS:**
1. Extract ALL visible information from the documents
2. For dates, convert to YYYY-MM-DD format
3. For state codes, use standard two-letter abbreviations (e.g., CA, TX, NY)
4. VIN must be exactly 17 characters - verify carefully
5. If information is unclear or not visible, use null (lowercase)
6. Provide confidence score (0.0-1.0) for each extracted field
7. Use valid JSON with lowercase null values (not NULL)

**OUTPUT FORMAT (JSON):**
{
  "extractedData": {
    "vin": "1HGBH41JXMN109186",
    "make": "Ford",
    "model": "F-150",
    "year": 2020,
    "licensePlate": "ABC1234",
    "licensePlateState": "CA",
    "color": "White",
    "insuranceCompany": "State Farm",
    "insurancePolicy": "POL123456",
    "insuranceExpiry": "2025-12-31",
    "registrationNumber": "REG789",
    "registrationState": "CA",
    "registrationExpiry": "2025-06-30",
    "dotInspectionDate": "2024-05-15",
    "dotInspectionExpiry": "2025-05-15",
    "vehicleType": "box_truck",
    "payloadLbs": 10000
  },
  "confidence": {
    "vin": 0.98,
    "make": 0.95,
    "model": 0.95,
    "year": 0.90,
    ...
  },
  "missingFields": ["insurancePolicy", "dotInspectionDate"],
  "warnings": ["Insurance expires in 2 months", "DOT inspection not found"]
}

Note: Use null (lowercase) for missing values, not NULL`;
        if (hints && Object.keys(hints).length > 0) {
          prompt += `

**EXISTING PARTIAL DATA (verify/augment):**
${JSON.stringify(hints, null, 2)}`;
        }
        prompt += `

**IMPORTANT:** Return ONLY valid JSON. No markdown, no code blocks, no additional text.`;
        return prompt;
      }
      async parseUserCommand(message) {
        console.log(`[Gemini AI] Parsing user command: ${message}`);
        try {
          const prompt = `Analyze this dispatcher command and extract the intent and relevant information:

Command: "${message}"

Determine if this is one of:
1. SUPPLEMENT_DRIVER_PROFILE: Adding documents or information to an existing driver profile
   - Examples: "supplement driver profile", "add documents for driver John", "upload driver documents for Azizbek"
2. UPDATE_DRIVER_DATA: Updating specific driver fields via text
   - Examples: "update phone for driver John to +1-555-0100", "change email of Azizbek to new@email.com"
3. ASSIGN_VEHICLE_TO_DRIVER: Assigning a vehicle to a driver
   - Examples: "assign vehicle #5 to driver John", "assign truck 123 to Azizbek", "give vehicle 42 to driver #8"
4. UNASSIGN_VEHICLE_FROM_DRIVER: Removing vehicle assignment from a driver
   - Examples: "unassign vehicle from driver John", "remove truck from Azizbek", "unassign driver #5"
5. ONBOARD_VEHICLE: Starting vehicle onboarding process
   - Examples: "onboard new vehicle", "add vehicle documents", "register new truck"
6. UNKNOWN: None of the above

Extract relevant identifiers:
- driverIdentifier: The driver's name, ID, or identifying info (for driver-related commands)
- vehicleIdentifier: The vehicle's ID or identifying info (for vehicle-related commands)
- updates: For UPDATE_DRIVER_DATA only - the field updates as key-value pairs

Output JSON format:
{
  "intent": "supplement_driver_profile" | "update_driver_data" | "assign_vehicle_to_driver" | "unassign_vehicle_from_driver" | "onboard_vehicle" | "unknown",
  "driverIdentifier": "driver name or ID" (if applicable),
  "vehicleIdentifier": "vehicle ID" (if applicable),
  "updates": { "phone": "+1-555-0100" } (if applicable)
}

IMPORTANT: Return ONLY valid JSON. No markdown, no code blocks, no additional text.`;
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          let text2 = response.text().trim();
          if (text2.startsWith("```")) {
            text2 = text2.replace(/```json\n?/g, "").replace(/```\n?/g, "");
          }
          const parsed = JSON.parse(text2);
          console.log(`[Gemini AI] Parsed intent:`, parsed.intent);
          return {
            intent: parsed.intent || "unknown",
            driverIdentifier: parsed.driverIdentifier,
            vehicleIdentifier: parsed.vehicleIdentifier,
            updates: parsed.updates || {}
          };
        } catch (error) {
          console.error(`[Gemini AI] Command parsing error:`, error.message);
          return { intent: "unknown" };
        }
      }
    };
    geminiService = null;
  }
});

// server/services/email-service.ts
var EmailService;
var init_email_service = __esm({
  "server/services/email-service.ts"() {
    "use strict";
    init_gmail_send_service();
    EmailService = class {
      static FROM_EMAIL = process.env.SMTP_FROM_EMAIL || "dispatch@falconaitms.com";
      static FROM_NAME = process.env.SMTP_FROM_NAME || "Falcon AI TMS";
      static COMPANY_PHONE = process.env.COMPANY_PHONE || "(555) 123-4567";
      /**
       * Send bid notification email to broker via Gmail API
       * @param broker - Broker information
       * @param offer - The freight offer
       * @param pricing - Calculated pricing recommendation
       * @param customMessage - Optional custom message/notes from dispatcher
       * @param userId - User ID for Gmail authentication
       * @param organizationId - Organization ID for multi-tenant support
       * @param bidId - Bid ID to link the message
       * @returns true if email sent successfully
       */
      static async sendBidToBroker(broker, offer, pricing, customMessage, userId = 1, organizationId, bidId) {
        console.log(`[Email Service] Sending bid to broker via Gmail: ${broker.email}`);
        try {
          const result = await sendBidEmailToBroker({
            userId,
            organizationId: organizationId || null,
            bidId,
            brokerId: broker.id,
            brokerEmail: broker.email,
            brokerName: broker.name || void 0,
            offerDetails: {
              pickupCity: offer.pickupCity || "Unknown",
              pickupState: offer.pickupState || "",
              deliveryCity: offer.deliveryCity || "Unknown",
              deliveryState: offer.deliveryState || "",
              cargoDescription: offer.cargoDescription || void 0,
              distanceMiles: pricing.distanceMiles
            },
            bidDetails: {
              brokerPrice: pricing.brokerPrice,
              vehicleType: offer.vehicleRequired || void 0,
              notes: customMessage
            },
            inReplyTo: offer.gmailMessageId || null
            // Thread with original offer email
          });
          if (result.success) {
            console.log(`[Email Service] \u2713 Email sent successfully to ${broker.email}, Gmail ID: ${result.messageId}`);
            return true;
          } else {
            console.error(`[Email Service] \u2717 Failed to send email: ${result.error}`);
            return false;
          }
        } catch (error) {
          console.error(`[Email Service] \u2717 Failed to send email to ${broker.email}:`, error.message);
          return false;
        }
      }
      /**
       * Prepare email data from offer and pricing
       */
      static prepareBrokerEmailData(broker, offer, pricing) {
        const origin = `${offer.pickupCity || "Unknown"}, ${offer.pickupState || ""}`;
        const destination = `${offer.deliveryCity || "Unknown"}, ${offer.deliveryState || ""}`;
        return {
          brokerName: broker.name || "Valued Partner",
          brokerEmail: broker.email,
          offerDetails: {
            origin,
            destination,
            pickupDate: offer.pickupDate?.toLocaleDateString(),
            deliveryDate: offer.deliveryDate?.toLocaleDateString(),
            cargoType: offer.loadType || offer.vehicleRequired || "Standard",
            weight: offer.cargoWeight || void 0,
            distance: pricing.distanceMiles
          },
          bidDetails: {
            price: pricing.brokerPrice,
            vehicleType: offer.vehicleRequired || "Standard",
            eta: this.calculateETA(pricing.distanceMiles),
            driverName: void 0
            // Will be filled when driver is assigned
          },
          companyInfo: {
            name: this.FROM_NAME,
            phone: this.COMPANY_PHONE,
            email: this.FROM_EMAIL
          }
        };
      }
      /**
       * Generate professional email template for broker bid
       */
      static generateBrokerEmailTemplate(data, customMessage) {
        const template = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1e40af; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .details { background: white; padding: 15px; margin: 15px 0; border-radius: 6px; border-left: 4px solid #1e40af; }
    .price { font-size: 24px; font-weight: bold; color: #1e40af; margin: 10px 0; }
    .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px 0; }
    .label { font-weight: bold; width: 40%; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">\u{1F69B} New Bid for Your Load</h2>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">${data.companyInfo.name}</p>
    </div>
    
    <div class="content">
      <p>Dear ${data.brokerName},</p>
      
      <p>We can cover your load from <strong>${data.offerDetails.origin}</strong> to <strong>${data.offerDetails.destination}</strong>.</p>
      
      ${customMessage ? `<div class="details"><p><strong>Note:</strong> ${customMessage}</p></div>` : ""}
      
      <div class="details">
        <h3 style="margin-top: 0;">\u{1F4E6} Load Details</h3>
        <table>
          <tr>
            <td class="label">Origin:</td>
            <td>${data.offerDetails.origin}</td>
          </tr>
          <tr>
            <td class="label">Destination:</td>
            <td>${data.offerDetails.destination}</td>
          </tr>
          <tr>
            <td class="label">Distance:</td>
            <td>${data.offerDetails.distance} miles</td>
          </tr>
          ${data.offerDetails.pickupDate ? `
          <tr>
            <td class="label">Pickup Date:</td>
            <td>${data.offerDetails.pickupDate}</td>
          </tr>
          ` : ""}
          ${data.offerDetails.deliveryDate ? `
          <tr>
            <td class="label">Delivery Date:</td>
            <td>${data.offerDetails.deliveryDate}</td>
          </tr>
          ` : ""}
          <tr>
            <td class="label">Cargo Type:</td>
            <td>${data.offerDetails.cargoType}</td>
          </tr>
          ${data.offerDetails.weight ? `
          <tr>
            <td class="label">Weight:</td>
            <td>${data.offerDetails.weight} lbs</td>
          </tr>
          ` : ""}
        </table>
      </div>
      
      <div class="details">
        <h3 style="margin-top: 0;">\u{1F4B0} Our Offer</h3>
        <div class="price">$${data.bidDetails.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <table>
          <tr>
            <td class="label">Vehicle Type:</td>
            <td>${data.bidDetails.vehicleType}</td>
          </tr>
          <tr>
            <td class="label">Estimated Transit:</td>
            <td>${data.bidDetails.eta}</td>
          </tr>
        </table>
      </div>
      
      <p>We're ready to move immediately. Please confirm if you'd like to proceed with this rate.</p>
      
      <p>Best regards,<br>
      <strong>${data.companyInfo.name}</strong><br>
      ${data.companyInfo.phone}<br>
      ${data.companyInfo.email}</p>
    </div>
    
    <div class="footer">
      <p>This is an automated bid notification from ${data.companyInfo.name}.<br>
      To respond, please reply to this email or call us at ${data.companyInfo.phone}.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
        return template;
      }
      /**
       * Generate plain text version of email (for accessibility)
       */
      static generatePlainTextEmail(data, customMessage) {
        let text2 = `NEW BID FOR YOUR LOAD
`;
        text2 += `${data.companyInfo.name}
`;
        text2 += `${"=".repeat(50)}

`;
        text2 += `Dear ${data.brokerName},

`;
        text2 += `We can cover your load from ${data.offerDetails.origin} to ${data.offerDetails.destination}.

`;
        if (customMessage) {
          text2 += `NOTE: ${customMessage}

`;
        }
        text2 += `LOAD DETAILS:
`;
        text2 += `- Origin: ${data.offerDetails.origin}
`;
        text2 += `- Destination: ${data.offerDetails.destination}
`;
        text2 += `- Distance: ${data.offerDetails.distance} miles
`;
        if (data.offerDetails.pickupDate) text2 += `- Pickup Date: ${data.offerDetails.pickupDate}
`;
        if (data.offerDetails.deliveryDate) text2 += `- Delivery Date: ${data.offerDetails.deliveryDate}
`;
        text2 += `- Cargo Type: ${data.offerDetails.cargoType}
`;
        if (data.offerDetails.weight) text2 += `- Weight: ${data.offerDetails.weight} lbs
`;
        text2 += `
OUR OFFER:
`;
        text2 += `- Price: $${data.bidDetails.price.toFixed(2)}
`;
        text2 += `- Vehicle Type: ${data.bidDetails.vehicleType}
`;
        text2 += `- Estimated Transit: ${data.bidDetails.eta}

`;
        text2 += `We're ready to move immediately. Please confirm if you'd like to proceed with this rate.

`;
        text2 += `Best regards,
`;
        text2 += `${data.companyInfo.name}
`;
        text2 += `${data.companyInfo.phone}
`;
        text2 += `${data.companyInfo.email}
`;
        return text2;
      }
      /**
       * Calculate estimated ETA based on distance
       */
      static calculateETA(distanceMiles) {
        const hours = distanceMiles / 50;
        if (hours < 24) {
          return `${Math.ceil(hours)} hours`;
        } else {
          const days = Math.ceil(hours / 24);
          return `${days} ${days === 1 ? "day" : "days"}`;
        }
      }
      /**
       * Send email via SMTP (placeholder for SendGrid integration)
       * TODO: Replace with actual SendGrid API call
       */
      static async sendEmailViaSMTP(to, subject, htmlContent) {
        console.log(`[Email Service] SMTP Placeholder - Would send email to: ${to}`);
        console.log(`[Email Service] Subject: ${subject}`);
        console.log(`[Email Service] Content length: ${htmlContent.length} chars`);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    };
  }
});

// server/services/auto-dispatch.ts
var AutoDispatchService;
var init_auto_dispatch = __esm({
  "server/services/auto-dispatch.ts"() {
    "use strict";
    init_vehicle_matcher();
    init_economic_calculator();
    init_gemini_ai_service();
    init_email_service();
    init_websocket_utils();
    AutoDispatchService = class {
      constructor(storage2) {
        this.storage = storage2;
      }
      /**
       * Execute auto-dispatch workflow for an offer
       * @param offerId - The offer ID to process
       * @param userId - The dispatcher user ID
       * @param customNotes - Optional custom notes for broker email
       * @returns Dispatch result
       */
      async dispatchOffer(offerId, userId, customNotes) {
        console.log(`[Auto-Dispatch] Starting workflow for offer #${offerId}`);
        const errors = [];
        try {
          const offer = await this.storage.getOffer(offerId);
          if (!offer) {
            throw new Error(`Offer #${offerId} not found`);
          }
          console.log(`[Auto-Dispatch] Processing offer: ${offer.pickupCity} \u2192 ${offer.deliveryCity}`);
          let settings = await this.storage.getDispatchSettings(userId);
          if (!settings) {
            settings = await this.storage.createDispatchSettings({
              userId,
              autoMode: "manual",
              distanceFilterMiles: 200,
              defaultMarginPercent: 5,
              minMarginPercent: 5,
              maxMarginPercent: 20,
              sendEmailImmediately: true
            });
          }
          console.log(`[Auto-Dispatch] Settings: ${settings.autoMode} mode, ${settings.distanceFilterMiles}mi radius`);
          const allVehicles = await this.storage.getVehicles();
          console.log(`[Auto-Dispatch] Total vehicles in fleet: ${allVehicles.length}`);
          const matchedVehicles = VehicleMatcher.matchVehicles(offer, allVehicles, {
            maxDistanceMiles: settings.distanceFilterMiles,
            excludeOutOfService: true,
            preferAvailable: true
          });
          console.log(`[Auto-Dispatch] Matched ${matchedVehicles.length} vehicles`);
          if (matchedVehicles.length === 0) {
            return {
              success: false,
              offer,
              matchedVehicles: 0,
              bidsCreated: 0,
              emailSent: false,
              errors: ["No vehicles found matching criteria"]
            };
          }
          const carrier = await this.getOrCreateCarrier(userId);
          const bidsCreated = [];
          const bestVehicle = matchedVehicles[0];
          let bestPricing;
          for (const vehicle of matchedVehicles) {
            try {
              const pricing = await EconomicCalculator.calculatePricing(
                offer,
                vehicle,
                settings.defaultMarginPercent
              );
              console.log(
                `[Auto-Dispatch] Vehicle #${vehicle.id}: Broker $${pricing.brokerPrice}, Driver $${pricing.driverPrice}, Margin ${pricing.marginPercent}%`
              );
              if (vehicle.id === bestVehicle.id) {
                bestPricing = pricing;
              }
              const assignedDriver = await this.storage.getDriverByVehicleId(vehicle.id);
              if (assignedDriver) {
                console.log(
                  `[Auto-Dispatch] Vehicle #${vehicle.id} has assigned driver: ${assignedDriver.firstName} ${assignedDriver.lastName} (ID: ${assignedDriver.id})`
                );
              }
              const bid = await this.storage.createBid({
                offerId: offer.id,
                carrierId: carrier.id,
                userId,
                price: pricing.brokerPrice,
                brokerPrice: pricing.brokerPrice,
                driverPrice: pricing.driverPrice,
                margin: pricing.margin,
                marginPercent: pricing.marginPercent,
                assignedVehicleId: vehicle.id,
                assignedDriverId: assignedDriver?.id || null,
                brokerStatus: "pending",
                driverStatus: "pending",
                equipmentType: vehicle.vehicleType,
                notes: customNotes || `Auto-dispatched. Match score: ${vehicle.matchScore}. ${vehicle.matchReasons.join(", ")}.`,
                status: "pending"
              });
              bidsCreated.push(bid);
              console.log(`[Auto-Dispatch] \u2713 Bid #${bid.id} created for vehicle #${vehicle.id}${assignedDriver ? `, driver: ${assignedDriver.firstName} ${assignedDriver.lastName}` : ""}`);
              if (assignedDriver) {
                broadcastEvent({
                  id: 0,
                  type: "driver_bid_assigned",
                  entityType: "bid",
                  entityId: bid.id,
                  userId,
                  createdAt: /* @__PURE__ */ new Date(),
                  isArchived: false,
                  data: {
                    bidId: bid.id,
                    offerId: bid.offerId,
                    driverId: assignedDriver.id,
                    driverName: `${assignedDriver.firstName} ${assignedDriver.lastName}`,
                    driverPrice: bid.driverPrice,
                    brokerPrice: bid.brokerPrice,
                    pickup: `${offer.pickupCity}, ${offer.pickupState}`,
                    delivery: `${offer.deliveryCity}, ${offer.deliveryState}`
                  }
                });
                console.log(`[Auto-Dispatch] \u{1F4E1} WebSocket event sent to driver ${assignedDriver.firstName} ${assignedDriver.lastName}`);
              }
            } catch (error) {
              console.error(`[Auto-Dispatch] Failed to create bid for vehicle #${vehicle.id}:`, error.message);
              errors.push(`Bid creation failed for vehicle #${vehicle.id}: ${error.message}`);
            }
          }
          console.log(`[Auto-Dispatch] Created ${bidsCreated.length} bids for ${matchedVehicles.length} vehicles`);
          let aiInsights;
          if (bestPricing) {
            try {
              const geminiService2 = getGeminiService();
              aiInsights = await geminiService2.analyzeOffer(offer, bestPricing);
              console.log(
                `[Auto-Dispatch] AI Analysis: ${aiInsights.recommendation}, Win Prob: ${aiInsights.winProbability}%`
              );
              await this.storage.updateOffer(offerId, {
                aiInsights
              });
            } catch (error) {
              console.error(`[Auto-Dispatch] AI analysis failed:`, error.message);
              errors.push(`AI analysis failed: ${error.message}`);
            }
          }
          let emailSent = false;
          if (settings.sendEmailImmediately && offer.brokerId && bestPricing) {
            try {
              const broker = await this.storage.getBrokerByEmail(offer.broker?.email || "");
              if (broker) {
                emailSent = await EmailService.sendBidToBroker(
                  broker,
                  offer,
                  bestPricing,
                  customNotes || `We have ${bidsCreated.length} available vehicle${bidsCreated.length > 1 ? "s" : ""} for this load. Best rate below.`
                );
              } else {
                errors.push("Broker not found, email not sent");
              }
            } catch (error) {
              console.error(`[Auto-Dispatch] Email send failed:`, error.message);
              errors.push(`Email failed: ${error.message}`);
            }
          }
          console.log(`[Auto-Dispatch] Workflow complete. Created ${bidsCreated.length} bids, Email sent: ${emailSent}`);
          return {
            success: true,
            offer,
            matchedVehicles: matchedVehicles.length,
            bidsCreated: bidsCreated.length,
            emailSent,
            aiInsights,
            errors: errors.length > 0 ? errors : void 0
          };
        } catch (error) {
          console.error(`[Auto-Dispatch] Workflow failed:`, error.message);
          let offer;
          try {
            offer = await this.storage.getOffer(offerId);
          } catch (e) {
          }
          return {
            success: false,
            offer,
            matchedVehicles: 0,
            bidsCreated: 0,
            emailSent: false,
            errors: [error.message, ...errors]
          };
        }
      }
      /**
       * Get or create carrier for user
       */
      async getOrCreateCarrier(userId) {
        const carriers2 = await this.storage.getCarriers(userId);
        if (carriers2.length > 0) {
          return carriers2[0];
        }
        const user = await this.storage.getUser(userId);
        return await this.storage.createCarrier({
          userId,
          companyName: user?.companyName || "Falcon AI TMS",
          dotNumber: "123456",
          mcNumber: "MC123456",
          email: user?.email || "dispatch@falconaitms.com",
          phone: "(555) 123-4567",
          status: "active"
        });
      }
    };
  }
});

// server/services/route-distance-service.ts
import axios3 from "axios";
async function calculateRouteDistance(origin, destination) {
  if (!origin || !destination) {
    return null;
  }
  const normalizedOrigin = origin.trim();
  const normalizedDestination = destination.trim();
  const cacheKey = `${normalizedOrigin}::${normalizedDestination}`;
  if (cacheKey in routeCache) {
    console.log(`[Route Distance] Cache hit for: ${cacheKey}`);
    return routeCache[cacheKey];
  }
  const apiKey2 = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey2) {
    console.error("[Route Distance] GOOGLE_MAPS_API_KEY not found in environment variables");
    routeCache[cacheKey] = null;
    return null;
  }
  try {
    const url = `https://maps.googleapis.com/maps/api/directions/json`;
    console.log(`[Route Distance] Calculating route: ${normalizedOrigin} \u2192 ${normalizedDestination}`);
    const response = await axios3.get(url, {
      params: {
        origin: normalizedOrigin,
        destination: normalizedDestination,
        key: apiKey2,
        units: "imperial"
        // Use miles
      },
      timeout: 1e4
    });
    if (response.data.status === "OK" && response.data.routes.length > 0) {
      const route = response.data.routes[0];
      const leg = route.legs[0];
      const distanceMeters = leg.distance.value;
      const distanceMiles = distanceMeters / 1609.34;
      const durationSeconds = leg.duration.value;
      const durationText = leg.duration.text;
      const result = {
        distanceMiles,
        distanceMeters,
        durationSeconds,
        durationText
      };
      console.log(`[Route Distance] \u2713 Success: ${normalizedOrigin} \u2192 ${normalizedDestination}`);
      console.log(`[Route Distance]   Distance: ${distanceMiles.toFixed(1)} miles`);
      console.log(`[Route Distance]   Duration: ${durationText}`);
      routeCache[cacheKey] = result;
      return result;
    } else if (response.data.status === "ZERO_RESULTS") {
      console.warn(`[Route Distance] No route found between ${normalizedOrigin} and ${normalizedDestination}`);
      routeCache[cacheKey] = null;
      return null;
    } else {
      console.warn(`[Route Distance] Failed to calculate route: ${response.data.status}`);
      if (response.data.error_message) {
        console.warn(`[Route Distance] Error: ${response.data.error_message}`);
      }
      routeCache[cacheKey] = null;
      return null;
    }
  } catch (error) {
    if (axios3.isAxiosError(error)) {
      console.error(`[Route Distance] API Error:`, error.response?.data || error.message);
    } else {
      console.error(`[Route Distance] Error calculating route ${cacheKey}:`, error);
    }
    routeCache[cacheKey] = null;
    return null;
  }
}
var routeCache;
var init_route_distance_service = __esm({
  "server/services/route-distance-service.ts"() {
    "use strict";
    routeCache = {};
  }
});

// server/routes/offers.ts
import { Router as Router3 } from "express";
var router3, createOfferSchema, offers_default;
var init_offers = __esm({
  "server/routes/offers.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    init_carrier_pricing_service();
    init_auto_dispatch();
    init_route_distance_service();
    router3 = Router3();
    router3.get("/", async (req, res) => {
      try {
        const { status, userId, page, limit, sortBy, sortOrder, searchQuery, brokerId, pickupState } = req.query;
        const validStatuses = ["open", "bidding", "awarded", "rejected", "pending"];
        if (status && typeof status === "string" && !validStatuses.includes(status.toLowerCase())) {
          return res.status(400).json({
            error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
          });
        }
        const parsedPage = page ? parseInt(page) : 1;
        const parsedLimit = limit ? parseInt(limit) : 50;
        if (isNaN(parsedPage) || parsedPage < 1) {
          return res.status(400).json({ error: "Invalid page parameter. Must be a positive number." });
        }
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 200) {
          return res.status(400).json({ error: "Invalid limit parameter. Must be between 1 and 200." });
        }
        if (userId) {
          const parsedUserId = parseInt(userId);
          if (isNaN(parsedUserId)) {
            return res.status(400).json({ error: "Invalid userId. Must be a number." });
          }
        }
        const validSortBy = ["createdAt", "postedAt"];
        const validSortOrder = ["asc", "desc"];
        if (sortBy && typeof sortBy === "string" && !validSortBy.includes(sortBy)) {
          return res.status(400).json({
            error: `Invalid sortBy. Must be one of: ${validSortBy.join(", ")}`
          });
        }
        if (sortOrder && typeof sortOrder === "string" && !validSortOrder.includes(sortOrder)) {
          return res.status(400).json({
            error: `Invalid sortOrder. Must be one of: ${validSortOrder.join(", ")}`
          });
        }
        const filters = {
          page: parsedPage,
          limit: parsedLimit
        };
        if (status) filters.status = status.toLowerCase();
        if (userId) filters.userId = parseInt(userId);
        if (sortBy) filters.sortBy = sortBy;
        if (sortOrder) filters.sortOrder = sortOrder;
        if (searchQuery && typeof searchQuery === "string") filters.searchQuery = searchQuery;
        if (brokerId) filters.brokerId = parseInt(brokerId);
        if (pickupState && typeof pickupState === "string") filters.pickupState = pickupState;
        const result = await storage.getOffers(filters);
        res.json(result);
      } catch (error) {
        console.error("Get offers error:", error);
        res.status(500).json({ error: "Failed to fetch offers" });
      }
    });
    router3.post("/:id/recommend-driver-price", async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const offer = await storage.getOffer(id);
        if (!offer) {
          return res.status(404).json({ error: "Offer not found" });
        }
        const recommendation = await getRecommendedDriverPrice(offer);
        if (!recommendation) {
          return res.json({
            success: false,
            message: "Unable to calculate price recommendation. Pricing API may be unavailable."
          });
        }
        res.json({
          success: true,
          price: recommendation.price,
          pricePerMile: recommendation.pricePerMile,
          distance: recommendation.distance,
          breakdown: recommendation.breakdown
        });
      } catch (error) {
        console.error("Get driver price recommendation error:", error);
        res.status(500).json({ error: "Failed to get price recommendation" });
      }
    });
    router3.post("/:id/calculate-route", async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const { origin, destination } = req.body;
        if (!origin || !destination) {
          return res.status(400).json({ error: "Origin and destination are required" });
        }
        const routeResult = await calculateRouteDistance(origin, destination);
        if (!routeResult) {
          return res.json({
            success: false,
            message: "Unable to calculate route distance. Google Maps API may be unavailable or route not found."
          });
        }
        res.json({
          success: true,
          distance: routeResult.distanceMiles,
          distanceMeters: routeResult.distanceMeters,
          duration: routeResult.durationText,
          durationSeconds: routeResult.durationSeconds
        });
      } catch (error) {
        console.error("Calculate route distance error:", error);
        res.status(500).json({ error: "Failed to calculate route distance" });
      }
    });
    router3.use(authMiddleware);
    router3.get("/search", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { q } = req.query;
        if (!q || typeof q !== "string") {
          return res.status(400).json({ error: "Search term is required" });
        }
        const offers2 = await storage.searchOffers(q, organizationId);
        res.json({ offers: offers2 });
      } catch (error) {
        console.error("Search offers error:", error);
        res.status(500).json({ error: "Failed to search offers" });
      }
    });
    router3.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const offer = await storage.getOffer(id, organizationId);
        if (!offer) {
          return res.status(404).json({ error: "Offer not found" });
        }
        res.json({ offer });
      } catch (error) {
        console.error("Get offer error:", error);
        res.status(500).json({ error: "Failed to fetch offer" });
      }
    });
    createOfferSchema = insertOfferSchema.omit({
      id: true,
      userId: true,
      createdAt: true,
      updatedAt: true
    });
    router3.post("/", validateRequest(createOfferSchema), async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const offer = await storage.createOffer({
          ...req.body,
          userId: req.user.id,
          organizationId: req.user?.organizationId ?? null
        });
        res.status(201).json({ offer });
      } catch (error) {
        console.error("Create offer error:", error);
        res.status(500).json({ error: "Failed to create offer" });
      }
    });
    router3.patch("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const offer = await storage.updateOffer(id, req.body, organizationId);
        if (!offer) {
          return res.status(404).json({ error: "Offer not found" });
        }
        res.json({ offer });
      } catch (error) {
        console.error("Update offer error:", error);
        res.status(500).json({ error: "Failed to update offer" });
      }
    });
    router3.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const deleted = await storage.deleteOffer(id, organizationId);
        if (!deleted) {
          return res.status(404).json({ error: "Offer not found" });
        }
        res.json({ message: "Offer deleted successfully" });
      } catch (error) {
        console.error("Delete offer error:", error);
        res.status(500).json({ error: "Failed to delete offer" });
      }
    });
    router3.post("/:id/auto-dispatch", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid offer ID" });
        }
        const userId = req.user?.id;
        if (!userId) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const { notes } = req.body;
        console.log(`[API] Auto-dispatch requested for offer #${id} by user #${userId}`);
        const autoDispatch = new AutoDispatchService(storage);
        const result = await autoDispatch.dispatchOffer(id, userId, notes, organizationId);
        if (!result.success) {
          const offerNotFound = result.errors?.some((e) => e.includes("not found"));
          return res.status(offerNotFound ? 404 : 400).json({
            error: offerNotFound ? "Offer not found" : "Auto-dispatch failed",
            details: result.errors
          });
        }
        res.json({
          message: "Auto-dispatch completed successfully",
          result: {
            matchedVehicles: result.matchedVehicles,
            bidsCreated: result.bidsCreated,
            emailSent: result.emailSent,
            aiInsights: result.aiInsights
          },
          warnings: result.errors
          // Include warnings if any (e.g., email send failure)
        });
      } catch (error) {
        console.error("Auto-dispatch error:", error);
        res.status(500).json({ error: "Failed to execute auto-dispatch" });
      }
    });
    router3.post("/archive-old", authMiddleware, async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { daysOld } = req.body;
        if (!daysOld || typeof daysOld !== "number" || daysOld < 1) {
          return res.status(400).json({
            error: "Invalid daysOld parameter. Must be a positive number."
          });
        }
        console.log(`[API] Archiving offers older than ${daysOld} days`);
        const archivedCount = await storage.archiveOldOffers(daysOld, organizationId);
        res.json({
          message: `Successfully archived ${archivedCount} offer(s)`,
          archivedCount
        });
      } catch (error) {
        console.error("Archive offers error:", error);
        res.status(500).json({ error: "Failed to archive offers" });
      }
    });
    offers_default = router3;
  }
});

// server/services/order-conversion.ts
async function convertOfferToOrder(bidId) {
  const bid = await storage.getBid(bidId);
  if (!bid) {
    throw new Error("Bid not found");
  }
  if (bid.orderId) {
    const existingOrder = await storage.getOrder(bid.orderId);
    if (existingOrder) {
      return existingOrder;
    }
  }
  const bothConfirmed = bid.driverStatus === "accepted" && bid.brokerStatus === "confirmed";
  if (!bothConfirmed) {
    return null;
  }
  const offer = await storage.getOffer(bid.offerId);
  if (!offer) {
    throw new Error("Offer not found");
  }
  if (offer.orderId) {
    const existingOrder = await storage.getOrder(offer.orderId);
    if (existingOrder) {
      if (!bid.orderId) {
        await storage.updateBid(bid.id, { orderId: existingOrder.id });
      }
      return existingOrder;
    }
  }
  const timestamp2 = Date.now();
  const orderNumber = `ORD-${bid.offerId}-${timestamp2}`;
  let assignedVehicleId = bid.assignedVehicleId;
  let carrierCompany = null;
  if (assignedVehicleId) {
    const vehicle = await storage.getVehicle(assignedVehicleId);
    if (vehicle) {
      carrierCompany = vehicle.company;
    }
  }
  let routePolyline = null;
  let accurateDistanceMiles = offer.distanceMiles || null;
  if (offer.pickupLat && offer.pickupLng && offer.deliveryLat && offer.deliveryLng) {
    const directionsResult = await getDirectionsRoute(
      offer.pickupLat,
      offer.pickupLng,
      offer.deliveryLat,
      offer.deliveryLng
    );
    if (directionsResult) {
      routePolyline = directionsResult.routePolyline;
      accurateDistanceMiles = directionsResult.distanceMiles;
    }
  }
  const order = await storage.createOrder({
    userId: bid.userId,
    orderNumber,
    status: "new",
    // Assignment
    assignedDriverId: bid.assignedDriverId || null,
    assignedVehicleId: assignedVehicleId || null,
    carrierCompany,
    brokerCompany: null,
    // Can be set later by tracker
    // Pickup details - copy from offer
    pickupAddress: offer.pickupAddress,
    pickupCity: offer.pickupCity || null,
    pickupState: offer.pickupState || null,
    pickupLat: offer.pickupLat || null,
    pickupLng: offer.pickupLng || null,
    pickupCompany: null,
    // Can be set later by tracker
    pickupContactName: offer.pickupContactName || null,
    pickupContactPhone: offer.pickupContactPhone || null,
    pickupContactEmail: offer.pickupContactEmail || null,
    pickupZipCode: offer.pickupZipCode || null,
    pickupDate: offer.pickupDate || /* @__PURE__ */ new Date(),
    pickupActualDate: null,
    pickupNotes: null,
    // Delivery details - copy from offer
    deliveryAddress: offer.deliveryAddress,
    deliveryCity: offer.deliveryCity || null,
    deliveryState: offer.deliveryState || null,
    deliveryLat: offer.deliveryLat || null,
    deliveryLng: offer.deliveryLng || null,
    deliveryCompany: null,
    // Can be set later by tracker
    deliveryContactName: offer.deliveryContactName || null,
    deliveryContactPhone: offer.deliveryContactPhone || null,
    deliveryContactEmail: offer.deliveryContactEmail || null,
    deliveryZipCode: offer.deliveryZipCode || null,
    deliveryDate: offer.deliveryDate || null,
    deliveryActualDate: null,
    deliveryNotes: null,
    // Cargo details - copy from offer
    cargoDescription: offer.cargoDescription || null,
    cargoWeight: offer.cargoWeight || null,
    cargoValue: offer.cargoValue || null,
    piecesCount: offer.piecesCount || 1,
    // Pricing
    totalPrice: bid.brokerPrice || bid.price,
    // Tracking fields - initialize empty
    currentLat: null,
    currentLng: null,
    currentHeading: null,
    currentSpeed: null,
    routePolyline,
    eta: null,
    distanceMiles: accurateDistanceMiles,
    distanceLeftMiles: accurateDistanceMiles,
    // Initially equals total distance
    lastLocationUpdate: null,
    // Special instructions
    specialInstructions: null
  });
  const wasLinked = await storage.atomicSetOfferOrder(bid.offerId, order.id);
  if (!wasLinked) {
    await storage.deleteOrder(order.id);
    const refreshedOffer = await storage.getOffer(bid.offerId);
    if (refreshedOffer?.orderId) {
      const existingOrder = await storage.getOrder(refreshedOffer.orderId);
      if (existingOrder) {
        await storage.updateBid(bidId, { orderId: existingOrder.id });
        return existingOrder;
      }
    }
    throw new Error("Concurrent order creation detected, but existing order not found");
  }
  await storage.updateBid(bidId, {
    orderId: order.id
  });
  const messagesLinked = await storage.linkMessagesToOrder(bidId, order.id);
  if (messagesLinked > 0) {
    console.log(`[Order Conversion] Linked ${messagesLinked} broker messages to order #${order.id}`);
  }
  if (bid.assignedDriverId) {
    broadcastEvent({
      id: 0,
      type: "bid_converted_to_order",
      entityType: "order",
      entityId: order.id,
      userId: bid.userId,
      createdAt: /* @__PURE__ */ new Date(),
      isArchived: false,
      data: {
        bidId: bid.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        driverId: bid.assignedDriverId,
        status: order.status,
        pickupAddress: order.pickupAddress,
        deliveryAddress: order.deliveryAddress,
        totalPrice: order.totalPrice,
        distanceMiles: order.distanceMiles,
        message: "Your bid has been confirmed and converted to an active order!"
      }
    });
  }
  return order;
}
var init_order_conversion = __esm({
  "server/services/order-conversion.ts"() {
    "use strict";
    init_storage();
    init_directions();
    init_websocket_utils();
  }
});

// server/routes/bids.ts
import { Router as Router4 } from "express";
var router4, createBidSchema, bids_default;
var init_bids = __esm({
  "server/routes/bids.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    init_order_conversion();
    init_websocket_utils();
    router4 = Router4();
    router4.use(authMiddleware);
    router4.get("/", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { offerId, carrierId } = req.query;
        const bids2 = await storage.getBids(
          offerId ? parseInt(offerId) : void 0,
          carrierId ? parseInt(carrierId) : void 0,
          organizationId
        );
        res.json({ bids: bids2 });
      } catch (error) {
        console.error("Get bids error:", error);
        res.status(500).json({ error: "Failed to fetch bids" });
      }
    });
    router4.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(id, organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        res.json({ bid });
      } catch (error) {
        console.error("Get bid error:", error);
        res.status(500).json({ error: "Failed to fetch bid" });
      }
    });
    createBidSchema = insertBidSchema.pick({
      offerId: true,
      price: true,
      brokerPrice: true,
      driverPrice: true,
      margin: true,
      marginPercent: true,
      assignedDriverId: true,
      assignedVehicleId: true,
      equipmentType: true,
      notes: true
    });
    router4.post("/", validateRequest(createBidSchema), async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const carriers2 = await storage.getCarriers(req.user.id, organizationId);
        if (!carriers2 || carriers2.length === 0) {
          return res.status(400).json({ error: "No carrier profile found for this user" });
        }
        const carrier = carriers2[0];
        const bid = await storage.createBid({
          ...req.body,
          userId: req.user.id,
          carrierId: carrier.id,
          organizationId: req.user?.organizationId ?? null
        });
        if (bid.assignedDriverId) {
          const driver = await storage.getDriver(bid.assignedDriverId, organizationId);
          const offer = await storage.getOffer(bid.offerId, organizationId);
          broadcastEvent({
            id: 0,
            type: "driver_bid_assigned",
            entityType: "bid",
            entityId: bid.id,
            userId: req.user.id,
            createdAt: /* @__PURE__ */ new Date(),
            isArchived: false,
            data: {
              bidId: bid.id,
              offerId: bid.offerId,
              driverId: bid.assignedDriverId,
              driverName: driver ? `${driver.firstName} ${driver.lastName}` : "Unknown",
              driverPrice: bid.driverPrice,
              brokerPrice: bid.brokerPrice,
              pickup: offer ? `${offer.pickupCity}, ${offer.pickupState}` : "Unknown",
              delivery: offer ? `${offer.deliveryCity}, ${offer.deliveryState}` : "Unknown"
            }
          });
        }
        res.status(201).json({ bid });
      } catch (error) {
        console.error("Create bid error:", error);
        res.status(500).json({ error: "Failed to create bid" });
      }
    });
    router4.patch("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.updateBid(id, req.body, organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        res.json({ bid });
      } catch (error) {
        console.error("Update bid error:", error);
        res.status(500).json({ error: "Failed to update bid" });
      }
    });
    router4.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const deleted = await storage.deleteBid(id, organizationId);
        if (!deleted) {
          return res.status(404).json({ error: "Bid not found" });
        }
        res.json({ message: "Bid deleted successfully" });
      } catch (error) {
        console.error("Delete bid error:", error);
        res.status(500).json({ error: "Failed to delete bid" });
      }
    });
    router4.post("/:id/broker-confirm", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId, organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.brokerStatus === "confirmed") {
          return res.status(400).json({ error: "Bid already confirmed by broker" });
        }
        if (bid.brokerStatus === "rejected") {
          return res.status(400).json({ error: "Cannot confirm a rejected bid" });
        }
        const updatedBid = await storage.updateBid(bidId, {
          brokerStatus: "confirmed"
        }, organizationId);
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        broadcastEvent({
          id: 0,
          type: "bid_broker_confirmed",
          entityType: "bid",
          entityId: bidId,
          userId: bid.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            bidId,
            brokerStatus: "confirmed",
            driverStatus: updatedBid.driverStatus
          }
        });
        const order = await convertOfferToOrder(bidId);
        if (order) {
          broadcastEvent({
            id: 0,
            type: "order_created",
            entityType: "order",
            entityId: order.id,
            userId: bid.userId,
            createdAt: /* @__PURE__ */ new Date(),
            isArchived: false,
            data: {
              orderId: order.id,
              bidId,
              offerId: bid.offerId,
              assignedDriverId: bid.assignedDriverId,
              orderNumber: order.orderNumber
            }
          });
          return res.json({
            message: "Bid confirmed successfully and order created",
            bid: updatedBid,
            order,
            bothConfirmed: true
          });
        }
        res.json({
          message: "Bid confirmed successfully",
          bid: updatedBid,
          bothConfirmed: false
        });
      } catch (error) {
        console.error("Broker confirm error:", error);
        res.status(500).json({ error: "Failed to confirm bid" });
      }
    });
    router4.post("/:id/broker-reject", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId, organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.brokerStatus === "confirmed") {
          return res.status(400).json({
            error: "Cannot reject an already confirmed bid"
          });
        }
        const updatedBid = await storage.updateBid(bidId, {
          brokerStatus: "rejected"
        }, organizationId);
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        broadcastEvent({
          id: 0,
          type: "bid_broker_rejected",
          entityType: "bid",
          entityId: bidId,
          userId: bid.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            bidId,
            brokerStatus: "rejected",
            driverStatus: updatedBid.driverStatus
          }
        });
        res.json({
          message: "Bid rejected successfully",
          bid: updatedBid
        });
      } catch (error) {
        console.error("Broker reject error:", error);
        res.status(500).json({ error: "Failed to reject bid" });
      }
    });
    bids_default = router4;
  }
});

// server/routes/carriers.ts
import { Router as Router5 } from "express";
var router5, createCarrierSchema, carriers_default;
var init_carriers = __esm({
  "server/routes/carriers.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    router5 = Router5();
    router5.use(authMiddleware);
    router5.get("/", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { userId } = req.query;
        const carriers2 = await storage.getCarriers(
          userId ? parseInt(userId) : void 0,
          organizationId
        );
        res.json({ carriers: carriers2 });
      } catch (error) {
        console.error("Get carriers error:", error);
        res.status(500).json({ error: "Failed to fetch carriers" });
      }
    });
    router5.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid carrier ID" });
        }
        const carrier = await storage.getCarrier(id, organizationId);
        if (!carrier) {
          return res.status(404).json({ error: "Carrier not found" });
        }
        res.json({ carrier });
      } catch (error) {
        console.error("Get carrier error:", error);
        res.status(500).json({ error: "Failed to fetch carrier" });
      }
    });
    createCarrierSchema = insertCarrierSchema.pick({
      userId: true,
      companyName: true,
      dotNumber: true,
      mcNumber: true,
      email: true,
      phone: true,
      address: true,
      equipmentTypes: true,
      insuranceExpiry: true,
      rating: true,
      status: true
    });
    router5.post("/", validateRequest(createCarrierSchema), async (req, res) => {
      try {
        const carrier = await storage.createCarrier({
          ...req.body,
          organizationId: req.user?.organizationId ?? null
        });
        res.status(201).json({ carrier });
      } catch (error) {
        console.error("Create carrier error:", error);
        res.status(500).json({ error: "Failed to create carrier" });
      }
    });
    router5.patch("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid carrier ID" });
        }
        const carrier = await storage.updateCarrier(id, req.body, organizationId);
        if (!carrier) {
          return res.status(404).json({ error: "Carrier not found" });
        }
        res.json({ carrier });
      } catch (error) {
        console.error("Update carrier error:", error);
        res.status(500).json({ error: "Failed to update carrier" });
      }
    });
    router5.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid carrier ID" });
        }
        const deleted = await storage.deleteCarrier(id, organizationId);
        if (!deleted) {
          return res.status(404).json({ error: "Carrier not found" });
        }
        res.json({ message: "Carrier deleted successfully" });
      } catch (error) {
        console.error("Delete carrier error:", error);
        res.status(500).json({ error: "Failed to delete carrier" });
      }
    });
    carriers_default = router5;
  }
});

// server/routes/vehicles.ts
import { Router as Router6 } from "express";
var router6, createVehicleSchema, updateVehicleSchema, updateVehicleHandler, vehicles_default;
var init_vehicles = __esm({
  "server/routes/vehicles.ts"() {
    "use strict";
    init_storage();
    init_schema();
    init_validation();
    init_auth();
    router6 = Router6();
    router6.get("/", async (req, res) => {
      try {
        const { carrierId, status } = req.query;
        if (carrierId) {
          const parsedCarrierId2 = parseInt(carrierId);
          if (isNaN(parsedCarrierId2)) {
            return res.status(400).json({ error: "Invalid carrierId. Must be a number." });
          }
        }
        const validStatuses = ["in_service", "out_of_service", "busy", "available"];
        if (status && typeof status === "string" && !validStatuses.includes(status.toLowerCase())) {
          return res.status(400).json({
            error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
          });
        }
        const parsedCarrierId = carrierId ? parseInt(carrierId) : void 0;
        const parsedStatus = status ? status.toLowerCase() : void 0;
        const vehicles3 = await storage.getVehicles(parsedCarrierId, parsedStatus);
        res.json({ vehicles: vehicles3 });
      } catch (error) {
        console.error("Get vehicles error:", error);
        res.status(500).json({ error: "Failed to fetch vehicles" });
      }
    });
    router6.use(authMiddleware);
    router6.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid vehicle ID" });
        }
        const vehicle = await storage.getVehicle(id, organizationId);
        if (!vehicle) {
          return res.status(404).json({ error: "Vehicle not found" });
        }
        res.json({ vehicle });
      } catch (error) {
        console.error("Get vehicle error:", error);
        res.status(500).json({ error: "Failed to fetch vehicle" });
      }
    });
    createVehicleSchema = insertVehicleSchema.omit({
      id: true,
      createdAt: true,
      updatedAt: true
    });
    router6.post("/", validateRequest(createVehicleSchema), async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const vehicle = await storage.createVehicle({
          ...req.body,
          organizationId: req.user?.organizationId ?? null
        });
        res.status(201).json({ vehicle });
      } catch (error) {
        console.error("Create vehicle error:", error);
        res.status(500).json({ error: "Failed to create vehicle" });
      }
    });
    updateVehicleSchema = insertVehicleSchema.partial().omit({
      id: true,
      createdAt: true,
      updatedAt: true
    });
    updateVehicleHandler = async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid vehicle ID" });
        }
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const vehicle = await storage.updateVehicle(id, req.body, organizationId);
        if (!vehicle) {
          return res.status(404).json({ error: "Vehicle not found" });
        }
        res.json({ vehicle });
      } catch (error) {
        console.error("Update vehicle error:", error);
        res.status(500).json({ error: "Failed to update vehicle" });
      }
    };
    router6.patch("/:id", validateRequest(updateVehicleSchema), updateVehicleHandler);
    router6.put("/:id", validateRequest(updateVehicleSchema), updateVehicleHandler);
    router6.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid vehicle ID" });
        }
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const success = await storage.deleteVehicle(id, organizationId);
        if (!success) {
          return res.status(404).json({ error: "Vehicle not found" });
        }
        res.json({ message: "Vehicle deleted successfully" });
      } catch (error) {
        console.error("Delete vehicle error:", error);
        res.status(500).json({ error: "Failed to delete vehicle" });
      }
    });
    vehicles_default = router6;
  }
});

// server/routes/users.ts
import { Router as Router7 } from "express";
var router7, users_default;
var init_users = __esm({
  "server/routes/users.ts"() {
    "use strict";
    init_storage();
    init_auth();
    router7 = Router7();
    router7.use(authMiddleware);
    router7.get("/", async (req, res) => {
      try {
        const { role } = req.query;
        const validRoles = ["carrier", "broker", "admin", "dispatcher", "tracker", "full"];
        if (role && typeof role === "string" && !validRoles.includes(role.toLowerCase())) {
          return res.status(400).json({
            error: `Invalid role. Must be one of: ${validRoles.join(", ")}`
          });
        }
        const users2 = await storage.getUsers(role ? role.toLowerCase() : void 0);
        const sanitizedUsers = users2.map((u) => {
          const { password, ...user } = u;
          return user;
        });
        res.json({ users: sanitizedUsers });
      } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({ error: "Failed to fetch users" });
      }
    });
    router7.get("/:id", async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid user ID" });
        }
        const user = await storage.getUser(id);
        if (!user) {
          return res.status(404).json({ error: "User not found" });
        }
        const { password, ...sanitizedUser } = user;
        res.json({ user: sanitizedUser });
      } catch (error) {
        console.error("Get user error:", error);
        res.status(500).json({ error: "Failed to fetch user" });
      }
    });
    users_default = router7;
  }
});

// server/routes/driver.ts
import { Router as Router8 } from "express";
import { eq as eq5 } from "drizzle-orm";
var router8, driver_default;
var init_driver = __esm({
  "server/routes/driver.ts"() {
    "use strict";
    init_storage();
    init_auth();
    init_db();
    init_schema();
    init_order_conversion();
    router8 = Router8();
    router8.use(authMiddleware);
    router8.get("/assigned-offers", async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const assignedBids = await db.select({
          bid: bids,
          offer: offers
        }).from(bids).leftJoin(offers, eq5(bids.offerId, offers.id)).where(eq5(bids.assignedDriverId, req.user.id));
        const assignedOffers = assignedBids.map((row) => ({
          ...row.offer,
          bid: row.bid
        }));
        res.json({ offers: assignedOffers });
      } catch (error) {
        console.error("Get assigned offers error:", error);
        res.status(500).json({ error: "Failed to fetch assigned offers" });
      }
    });
    router8.post("/offers/:id/accept", async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.assignedDriverId !== req.user.id) {
          return res.status(403).json({
            error: "You are not authorized to accept this offer"
          });
        }
        if (bid.driverStatus === "accepted") {
          return res.status(400).json({ error: "Offer already accepted" });
        }
        if (bid.driverStatus === "rejected") {
          return res.status(400).json({ error: "Cannot accept a rejected offer" });
        }
        const updatedBid = await storage.updateBid(bidId, {
          driverStatus: "accepted"
        });
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        const order = await convertOfferToOrder(bidId);
        if (order) {
          return res.json({
            message: "Offer accepted successfully and order created",
            bid: updatedBid,
            order,
            bothConfirmed: true
          });
        }
        res.json({
          message: "Offer accepted successfully",
          bid: updatedBid,
          bothConfirmed: false
        });
      } catch (error) {
        console.error("Accept offer error:", error);
        res.status(500).json({ error: "Failed to accept offer" });
      }
    });
    router8.post("/offers/:id/reject", async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.assignedDriverId !== req.user.id) {
          return res.status(403).json({
            error: "You are not authorized to reject this offer"
          });
        }
        if (bid.driverStatus === "accepted") {
          return res.status(400).json({
            error: "Cannot reject an already accepted offer"
          });
        }
        const updatedBid = await storage.updateBid(bidId, {
          driverStatus: "rejected"
        });
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        res.json({
          message: "Offer rejected successfully",
          bid: updatedBid
        });
      } catch (error) {
        console.error("Reject offer error:", error);
        res.status(500).json({ error: "Failed to reject offer" });
      }
    });
    driver_default = router8;
  }
});

// server/routes/drivers.ts
import { Router as Router9 } from "express";
import { z as z3 } from "zod";
import bcrypt2 from "bcrypt";
import { nanoid } from "nanoid";
import { eq as eq6, and as and4 } from "drizzle-orm";
var router9, drivers_default;
var init_drivers = __esm({
  "server/routes/drivers.ts"() {
    "use strict";
    init_storage();
    init_auth();
    init_schema();
    init_db();
    router9 = Router9();
    router9.use(authMiddleware);
    router9.get("/", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const { carrierId, status, search } = req.query;
        const filters = {};
        if (carrierId) {
          const parsed = parseInt(carrierId);
          if (!isNaN(parsed)) {
            filters.carrierId = parsed;
          }
        }
        if (status && typeof status === "string") {
          filters.status = status;
        }
        if (search && typeof search === "string") {
          filters.search = search;
        }
        filters.organizationId = organizationId;
        const drivers2 = await storage.getDrivers(filters);
        res.json({ drivers: drivers2 });
      } catch (error) {
        console.error("Get drivers error:", error);
        res.status(500).json({ error: "Failed to fetch drivers" });
      }
    });
    router9.get("/search/:query", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const query = req.params.query.trim();
        if (!query) {
          return res.status(400).json({ error: "Search query required" });
        }
        const numericId = parseInt(query);
        const isNumeric = !isNaN(numericId);
        let drivers2 = await storage.getDrivers({ search: query, organizationId });
        if (isNumeric) {
          const exactDriver = await storage.getDriver(numericId, organizationId);
          if (exactDriver && !drivers2.find((d) => d.id === exactDriver.id)) {
            drivers2 = [exactDriver, ...drivers2];
          }
        }
        const results = drivers2.slice(0, 5).map((driver) => {
          const { password, authToken, ...safeDriver } = driver;
          return {
            id: safeDriver.id,
            name: `${safeDriver.firstName} ${safeDriver.lastName}`,
            email: safeDriver.email,
            phone: safeDriver.phone,
            status: safeDriver.status
          };
        });
        res.json({ results });
      } catch (error) {
        console.error("Search drivers error:", error);
        res.status(500).json({ error: "Failed to search drivers" });
      }
    });
    router9.get("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid driver ID" });
        }
        const driver = await storage.getDriver(id, organizationId);
        if (!driver) {
          return res.status(404).json({ error: "Driver not found" });
        }
        const { password, ...driverWithoutPassword } = driver;
        res.json({ driver: driverWithoutPassword });
      } catch (error) {
        console.error("Get driver error:", error);
        res.status(500).json({ error: "Failed to fetch driver" });
      }
    });
    router9.post("/", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const validationSchema = insertDriverSchema.omit({
          id: true,
          createdAt: true,
          updatedAt: true,
          authToken: true,
          lastLoginAt: true
        });
        const validatedData = validationSchema.parse(req.body);
        const existingDriver = await storage.getDriverByEmail(validatedData.email, organizationId);
        if (existingDriver) {
          return res.status(400).json({ error: "Driver with this email already exists" });
        }
        const hashedPassword = await bcrypt2.hash(validatedData.password, 10);
        const driverData = {
          ...validatedData,
          password: hashedPassword,
          status: validatedData.status || "out_of_service",
          totalTrips: 0,
          completedTrips: 0,
          rating: 5,
          organizationId: req.user?.organizationId ?? null
        };
        const driver = await storage.createDriver(driverData);
        const { password, ...driverWithoutPassword } = driver;
        res.status(201).json({ driver: driverWithoutPassword });
      } catch (error) {
        if (error instanceof z3.ZodError) {
          return res.status(400).json({
            error: "Validation error",
            details: error.errors
          });
        }
        console.error("Create driver error:", error);
        res.status(500).json({ error: "Failed to create driver" });
      }
    });
    router9.put("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid driver ID" });
        }
        const existingDriver = await storage.getDriver(id, organizationId);
        if (!existingDriver) {
          return res.status(404).json({ error: "Driver not found" });
        }
        const updateData = { ...req.body };
        delete updateData.id;
        delete updateData.createdAt;
        delete updateData.updatedAt;
        if (updateData.password) {
          updateData.password = await bcrypt2.hash(updateData.password, 10);
        }
        if (updateData.email && updateData.email !== existingDriver.email) {
          const emailExists = await storage.getDriverByEmail(updateData.email, organizationId);
          if (emailExists) {
            return res.status(400).json({ error: "Email already in use" });
          }
        }
        const driver = await storage.updateDriver(id, updateData, organizationId);
        if (!driver) {
          return res.status(500).json({ error: "Failed to update driver" });
        }
        const { password, ...driverWithoutPassword } = driver;
        res.json({ driver: driverWithoutPassword });
      } catch (error) {
        console.error("Update driver error:", error);
        res.status(500).json({ error: "Failed to update driver" });
      }
    });
    router9.delete("/:id", async (req, res) => {
      try {
        const organizationId = req.user?.organizationId ?? null;
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
          return res.status(400).json({ error: "Invalid driver ID" });
        }
        const success = await storage.deleteDriver(id, organizationId);
        if (!success) {
          return res.status(404).json({ error: "Driver not found" });
        }
        res.json({ message: "Driver deleted successfully" });
      } catch (error) {
        console.error("Delete driver error:", error);
        res.status(500).json({ error: "Failed to delete driver" });
      }
    });
    router9.post("/:driverId/supplement/session", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const driverId = parseInt(req.params.driverId);
        if (isNaN(driverId)) {
          return res.status(400).json({ error: "Invalid driver ID" });
        }
        const [driver] = await db.select().from(drivers).where(eq6(drivers.id, driverId)).limit(1);
        if (!driver) {
          return res.status(404).json({ error: "Driver not found" });
        }
        const sessionId = nanoid(16);
        const [session2] = await db.insert(driverOnboardingSessions).values({
          sessionId,
          dispatcherId: req.session.userId,
          carrierId: driver.carrierId,
          driverId: driver.id,
          status: "uploading",
          structuredDraft: {},
          conversationHistory: []
        }).returning();
        console.log(`[Drivers] Created supplementation session ${sessionId} for driver #${driverId}`);
        return res.status(201).json({
          sessionId: session2.sessionId,
          status: session2.status,
          driverId: driver.id,
          driverName: `${driver.firstName} ${driver.lastName}`,
          createdAt: session2.createdAt
        });
      } catch (error) {
        console.error("[Drivers] Error creating supplementation session:", error);
        return res.status(500).json({ error: "Failed to create supplementation session" });
      }
    });
    router9.post("/:driverId/supplement/confirm", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const driverId = parseInt(req.params.driverId);
        const { sessionId } = req.body;
        if (isNaN(driverId)) {
          return res.status(400).json({ error: "Invalid driver ID" });
        }
        if (!sessionId) {
          return res.status(400).json({ error: "Session ID required" });
        }
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and4(
            eq6(driverOnboardingSessions.sessionId, sessionId),
            eq6(driverOnboardingSessions.dispatcherId, req.session.userId),
            eq6(driverOnboardingSessions.driverId, driverId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "confirming") {
          return res.status(400).json({ error: "Session must be in confirming state" });
        }
        const [driver] = await db.select().from(drivers).where(eq6(drivers.id, driverId)).limit(1);
        if (!driver) {
          return res.status(404).json({ error: "Driver not found" });
        }
        const draft = session2.structuredDraft || {};
        const updateData = {};
        if (draft.firstName) updateData.firstName = draft.firstName;
        if (draft.lastName) updateData.lastName = draft.lastName;
        if (draft.email) updateData.email = draft.email;
        if (draft.phone) updateData.phone = draft.phone;
        if (draft.licenseNumber) updateData.licenseNumber = draft.licenseNumber;
        if (draft.licenseState) updateData.licenseState = draft.licenseState;
        if (draft.licenseClass) updateData.licenseClass = draft.licenseClass;
        if (draft.licenseExpiryDate) updateData.licenseExpiry = new Date(draft.licenseExpiryDate);
        if (draft.dateOfBirth) updateData.dateOfBirth = new Date(draft.dateOfBirth);
        if (draft.address) updateData.address = draft.address;
        if (draft.city) updateData.city = draft.city;
        if (draft.state) updateData.state = draft.state;
        if (draft.zipCode) updateData.zipCode = draft.zipCode;
        if (draft.dotMedicalExpiry) updateData.dotMedicalExpiry = new Date(draft.dotMedicalExpiry);
        if (Object.keys(updateData).length === 0) {
          return res.status(400).json({ error: "No valid fields to update" });
        }
        updateData.updatedAt = /* @__PURE__ */ new Date();
        const [updatedDriver] = await db.update(drivers).set(updateData).where(eq6(drivers.id, driverId)).returning();
        await db.update(driverDocuments).set({ driverId: updatedDriver.id }).where(eq6(driverDocuments.sessionId, session2.id));
        await db.update(driverOnboardingSessions).set({
          status: "completed",
          conversationHistory: [
            ...session2.conversationHistory || [],
            {
              role: "system",
              message: `Driver profile updated successfully: ${updatedDriver.firstName} ${updatedDriver.lastName}`,
              timestamp: (/* @__PURE__ */ new Date()).toISOString()
            }
          ],
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq6(driverOnboardingSessions.id, session2.id));
        console.log(`[Drivers] Completed supplementation for driver #${driverId}`);
        const { password, ...driverWithoutPassword } = updatedDriver;
        return res.json({
          message: "Driver profile updated successfully",
          driver: driverWithoutPassword
        });
      } catch (error) {
        console.error("[Drivers] Error confirming supplementation:", error);
        return res.status(500).json({ error: "Failed to update driver profile" });
      }
    });
    drivers_default = router9;
  }
});

// server/objectAcl.ts
var init_objectAcl = __esm({
  "server/objectAcl.ts"() {
    "use strict";
  }
});

// server/objectStorage.ts
import { Storage } from "@google-cloud/storage";
var REPLIT_SIDECAR_ENDPOINT, objectStorageClient;
var init_objectStorage = __esm({
  "server/objectStorage.ts"() {
    "use strict";
    init_objectAcl();
    REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
    objectStorageClient = new Storage({
      credentials: {
        audience: "replit",
        subject_token_type: "access_token",
        token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
        type: "external_account",
        credential_source: {
          url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
          format: {
            type: "json",
            subject_token_field_name: "access_token"
          }
        },
        universe_domain: "googleapis.com"
      },
      projectId: ""
    });
  }
});

// server/services/object-storage-service.ts
function getBucketConfig() {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  const privateDir = process.env.PRIVATE_OBJECT_DIR || ".private/driver_documents";
  if (!bucketId) {
    throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not configured");
  }
  return { bucketId, privateDir };
}
async function uploadToObjectStorage(key, data, contentType = "application/octet-stream") {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    await file.save(data, {
      contentType,
      metadata: {
        uploadedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
    console.log(`[ObjectStorage] Uploaded: ${fullPath}`);
  } catch (error) {
    console.error(`[ObjectStorage] Upload failed for ${key}:`, error);
    throw new Error(`Failed to upload file: ${error.message}`);
  }
}
async function getObjectUrl(key) {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    const [data] = await file.download();
    console.log(`[ObjectStorage] Downloaded: ${fullPath}`);
    return data;
  } catch (error) {
    console.error(`[ObjectStorage] Download failed for ${key}:`, error);
    throw new Error(`Failed to retrieve file: ${error.message}`);
  }
}
async function deleteObject(key) {
  try {
    const { bucketId, privateDir } = getBucketConfig();
    const fullPath = `${privateDir}/${key}`;
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(fullPath);
    await file.delete();
    console.log(`[ObjectStorage] Deleted: ${fullPath}`);
  } catch (error) {
    console.error(`[ObjectStorage] Delete failed for ${key}:`, error);
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}
function getServerUrl(key) {
  const encodedKey = encodeURIComponent(key);
  return `/api/onboarding/documents/${encodedKey}`;
}
var init_object_storage_service = __esm({
  "server/services/object-storage-service.ts"() {
    "use strict";
    init_objectStorage();
  }
});

// server/utils/distance.ts
var distance_exports = {};
__export(distance_exports, {
  calculateDistance: () => calculateDistance3
});
function calculateDistance3(lat1, lon1, lat2, lon2) {
  const R = 3959;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10;
}
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}
var init_distance = __esm({
  "server/utils/distance.ts"() {
    "use strict";
  }
});

// server/routes/mobile-driver.ts
import { Router as Router10 } from "express";
import { z as z4 } from "zod";
import bcrypt3 from "bcrypt";
import crypto from "crypto";
import multer2 from "multer";
import { nanoid as nanoid2 } from "nanoid";
var router10, upload2, verifyDriverToken, mobile_driver_default;
var init_mobile_driver = __esm({
  "server/routes/mobile-driver.ts"() {
    "use strict";
    init_storage();
    init_order_conversion();
    init_websocket_utils();
    init_object_storage_service();
    router10 = Router10();
    upload2 = multer2({
      storage: multer2.memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024
        // 10MB limit
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error("Invalid file type. Only JPEG, PNG, and PDF are allowed."));
        }
      }
    });
    router10.post("/auth/driver/login", async (req, res) => {
      try {
        const loginSchema2 = z4.object({
          email: z4.string().email(),
          password: z4.string().min(1)
        });
        const { email, password } = loginSchema2.parse(req.body);
        const driver = await storage.getDriverByEmail(email);
        if (!driver || !driver.password) {
          return res.status(401).json({ error: "Invalid credentials" });
        }
        const isPasswordValid = await bcrypt3.compare(password, driver.password);
        if (!isPasswordValid) {
          return res.status(401).json({ error: "Invalid credentials" });
        }
        const authToken = crypto.randomBytes(32).toString("hex");
        await storage.updateDriver(driver.id, {
          authToken,
          lastLoginAt: /* @__PURE__ */ new Date()
        });
        const { password: _, ...driverWithoutPassword } = driver;
        res.json({
          driver: {
            ...driverWithoutPassword,
            authToken
          },
          token: authToken
        });
      } catch (error) {
        if (error instanceof z4.ZodError) {
          return res.status(400).json({
            error: "Validation error",
            details: error.errors
          });
        }
        console.error("Driver login error:", error);
        res.status(500).json({ error: "Failed to login" });
      }
    });
    verifyDriverToken = async (req, res, next) => {
      try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return res.status(401).json({ error: "Missing or invalid authorization header" });
        }
        const token = authHeader.substring(7);
        const driver = await storage.getDriverByToken(token);
        if (!driver) {
          return res.status(401).json({ error: "Invalid or expired token" });
        }
        req.driver = driver;
        next();
      } catch (error) {
        console.error("Token verification error:", error);
        res.status(500).json({ error: "Failed to verify token" });
      }
    };
    router10.get("/auth/driver/me", verifyDriverToken, async (req, res) => {
      try {
        const driver = req.driver;
        const { password, authToken, ...driverInfo } = driver;
        res.json({ driver: driverInfo });
      } catch (error) {
        console.error("Get driver info error:", error);
        res.status(500).json({ error: "Failed to get driver info" });
      }
    });
    router10.post("/driver/location", verifyDriverToken, async (req, res) => {
      console.log("[GPS ENDPOINT] POST /api/v1/driver/location called!");
      console.log("[GPS ENDPOINT] Request body:", JSON.stringify(req.body));
      console.log("[GPS ENDPOINT] Driver from token:", req.driver ? `#${req.driver.id} ${req.driver.firstName} ${req.driver.lastName}` : "NO DRIVER");
      try {
        const locationSchema = z4.object({
          lat: z4.number().min(-90).max(90),
          lng: z4.number().min(-180).max(180),
          location: z4.string().optional(),
          // Optional location name like "Chicago, IL"
          speedMph: z4.number().optional(),
          headingDegrees: z4.number().optional()
        });
        const locationData = locationSchema.parse(req.body);
        const driver = req.driver;
        console.log(`[GPS Update] Driver #${driver.id} (${driver.firstName} ${driver.lastName}) sending GPS: ${locationData.lat}, ${locationData.lng}`);
        if (driver.currentVehicleId) {
          const vehicle = await storage.getVehicle(driver.currentVehicleId, driver.organizationId);
          if (vehicle) {
            console.log(`[GPS Update] Updating vehicle #${vehicle.id} (VIN: ${vehicle.vin})`);
            await storage.updateVehicle(driver.currentVehicleId, {
              lat: locationData.lat,
              lng: locationData.lng,
              location: locationData.location || vehicle.location,
              speedMph: locationData.speedMph ?? vehicle.speedMph,
              headingDegrees: locationData.headingDegrees ?? vehicle.headingDegrees,
              lastUpdate: /* @__PURE__ */ new Date()
            });
            console.log(`[GPS Update] \u2713 Vehicle updated successfully`);
            const activeOrders = await storage.getActiveOrdersForDriver(driver.id, driver.organizationId);
            console.log(`[GPS Update] Active orders lookup for driver #${driver.id}: ${activeOrders.length} active order(s) found`);
            if (activeOrders.length > 0) {
              for (const activeOrder of activeOrders) {
                console.log(`[GPS Update] Saving GPS to order_locations for order #${activeOrder.id} (${activeOrder.orderNumber})`);
                await storage.createOrderLocation({
                  orderId: activeOrder.id,
                  lat: locationData.lat,
                  lng: locationData.lng,
                  accuracy: 10,
                  // Default GPS accuracy
                  speed: locationData.speedMph || 0,
                  heading: locationData.headingDegrees || null
                });
                let distanceLeft = null;
                if (activeOrder.deliveryLat && activeOrder.deliveryLng) {
                  const { calculateDistance: calculateDistance5 } = await Promise.resolve().then(() => (init_distance(), distance_exports));
                  distanceLeft = calculateDistance5(
                    locationData.lat,
                    locationData.lng,
                    activeOrder.deliveryLat,
                    activeOrder.deliveryLng
                  );
                  console.log(`[GPS Update] Distance to delivery for order #${activeOrder.id}: ${distanceLeft?.toFixed(2)} miles`);
                }
                await storage.updateOrder(activeOrder.id, {
                  currentLat: locationData.lat,
                  currentLng: locationData.lng,
                  distanceLeftMiles: distanceLeft
                });
              }
              console.log(`[GPS Update] \u2713 GPS saved to ${activeOrders.length} active order(s)`);
            } else {
              console.log(`[GPS Update] \u26A0\uFE0F No active orders found - GPS only updated in vehicle`);
            }
            res.json({
              message: "Location updated successfully",
              vehicle: {
                id: vehicle.id,
                lat: locationData.lat,
                lng: locationData.lng
              },
              activeOrders: activeOrders.map((order) => ({
                id: order.id,
                orderNumber: order.orderNumber,
                distanceLeft: order.distanceLeftMiles
              })),
              ordersUpdated: activeOrders.length
            });
          } else {
            res.status(404).json({ error: "Assigned vehicle not found" });
          }
        } else {
          res.status(400).json({ error: "Driver has no assigned vehicle" });
        }
      } catch (error) {
        if (error instanceof z4.ZodError) {
          return res.status(400).json({
            error: "Validation error",
            details: error.errors
          });
        }
        console.error("Update location error:", error);
        res.status(500).json({ error: "Failed to update location" });
      }
    });
    router10.get("/driver/offers", verifyDriverToken, async (req, res) => {
      try {
        const driver = req.driver;
        const enrichedBids = await storage.getBidsWithOffersForDriver(driver.id, driver.organizationId);
        res.json({
          offers: enrichedBids,
          count: enrichedBids.length
        });
      } catch (error) {
        console.error("Get driver offers error:", error);
        res.status(500).json({ error: "Failed to get offers" });
      }
    });
    router10.post("/driver/offers/:id/accept", verifyDriverToken, async (req, res) => {
      try {
        const driver = req.driver;
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId, driver.organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "This bid is not assigned to you" });
        }
        if (bid.driverStatus === "accepted") {
          return res.status(400).json({ error: "Bid already accepted" });
        }
        if (bid.driverStatus === "rejected") {
          return res.status(400).json({ error: "Cannot accept a rejected bid" });
        }
        const updatedBid = await storage.updateBid(bidId, {
          driverStatus: "accepted"
        });
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        broadcastEvent({
          id: 0,
          type: "driver_accepted_bid",
          entityType: "bid",
          entityId: bidId,
          userId: bid.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            bidId,
            driverId: driver.id,
            driverName: `${driver.firstName} ${driver.lastName}`
          }
        });
        const order = await convertOfferToOrder(bidId);
        if (order) {
          res.json({
            message: "Bid accepted and order created successfully",
            bid: updatedBid,
            order
          });
        } else {
          res.json({
            message: "Bid accepted successfully. Waiting for broker confirmation.",
            bid: updatedBid
          });
        }
      } catch (error) {
        console.error("Accept bid error:", error);
        res.status(500).json({ error: "Failed to accept bid" });
      }
    });
    router10.post("/driver/offers/:id/reject", verifyDriverToken, async (req, res) => {
      try {
        const driver = req.driver;
        const bidId = parseInt(req.params.id);
        if (isNaN(bidId)) {
          return res.status(400).json({ error: "Invalid bid ID" });
        }
        const bid = await storage.getBid(bidId, driver.organizationId);
        if (!bid) {
          return res.status(404).json({ error: "Bid not found" });
        }
        if (bid.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "This bid is not assigned to you" });
        }
        if (bid.driverStatus === "rejected") {
          return res.status(400).json({ error: "Bid already rejected" });
        }
        if (bid.driverStatus === "accepted") {
          return res.status(400).json({ error: "Cannot reject an accepted bid" });
        }
        const updatedBid = await storage.updateBid(bidId, {
          driverStatus: "rejected"
        });
        if (!updatedBid) {
          return res.status(500).json({ error: "Failed to update bid" });
        }
        broadcastEvent({
          id: 0,
          type: "driver_rejected_bid",
          entityType: "bid",
          entityId: bidId,
          userId: bid.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            bidId,
            driverId: driver.id,
            driverName: `${driver.firstName} ${driver.lastName}`
          }
        });
        res.json({
          message: "Bid rejected successfully",
          bid: updatedBid
        });
      } catch (error) {
        console.error("Reject bid error:", error);
        res.status(500).json({ error: "Failed to reject bid" });
      }
    });
    router10.get("/driver/orders", verifyDriverToken, async (req, res) => {
      try {
        const driver = req.driver;
        const orders2 = await storage.getOrdersByDriver(driver.id, driver.organizationId);
        res.json({
          orders: orders2,
          count: orders2.length
        });
      } catch (error) {
        console.error("Get driver orders error:", error);
        res.status(500).json({ error: "Failed to get orders" });
      }
    });
    router10.patch("/driver/orders/:id/status", verifyDriverToken, async (req, res) => {
      try {
        const orderId = parseInt(req.params.id);
        const driver = req.driver;
        if (isNaN(orderId)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const statusSchema = z4.object({
          status: z4.enum(["in_progress", "picked_up", "in_transit", "delivered"])
        });
        const { status: newStatus } = statusSchema.parse(req.body);
        const order = await storage.getOrder(orderId, driver.organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        if (order.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "You are not assigned to this order" });
        }
        const oldStatus = order.status;
        const updatedOrder = await storage.updateOrder(orderId, {
          status: newStatus
        });
        console.log(`[Driver Status Update] Driver #${driver.id} (${driver.firstName} ${driver.lastName}) changed order #${orderId} status: ${oldStatus} \u2192 ${newStatus}`);
        await storage.createOrderHistory({
          orderId,
          userId: null,
          // Driver updates, not dispatcher user
          action: "status_updated",
          fieldName: "status",
          oldValue: oldStatus,
          newValue: newStatus,
          description: `Driver ${driver.firstName} ${driver.lastName} changed status from "${oldStatus}" to "${newStatus}"`
        });
        broadcastEvent({
          id: 0,
          type: "order_status_changed",
          entityType: "order",
          entityId: orderId,
          userId: order.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            orderId,
            orderNumber: order.orderNumber,
            oldStatus,
            newStatus,
            driverId: driver.id,
            driverName: `${driver.firstName} ${driver.lastName}`,
            updatedBy: "driver"
          }
        });
        res.json({
          message: "Order status updated successfully",
          order: updatedOrder,
          oldStatus,
          newStatus
        });
      } catch (error) {
        if (error instanceof z4.ZodError) {
          return res.status(400).json({
            error: "Validation error. Valid statuses: in_progress, picked_up, in_transit, delivered",
            details: error.errors
          });
        }
        console.error("Update order status error:", error);
        res.status(500).json({ error: "Failed to update order status" });
      }
    });
    router10.post("/driver/orders/:orderId/documents", verifyDriverToken, upload2.single("file"), async (req, res) => {
      try {
        const orderId = parseInt(req.params.orderId);
        const driver = req.driver;
        if (isNaN(orderId)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        if (!req.file) {
          return res.status(400).json({ error: "No file uploaded" });
        }
        const documentTypeSchema = z4.object({
          documentType: z4.enum(["bill_of_lading", "proof_of_delivery", "cargo_photo", "damage_report", "signature"]),
          notes: z4.string().optional()
        });
        const { documentType, notes } = documentTypeSchema.parse(req.body);
        const order = await storage.getOrder(orderId, driver.organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        if (order.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "You are not assigned to this order" });
        }
        const storageKey = `driver-order-documents/${orderId}/${Date.now()}_${nanoid2(8)}_${req.file.originalname}`;
        await uploadToObjectStorage(storageKey, req.file.buffer, req.file.mimetype);
        const document = await storage.createOrderDocument({
          orderId,
          documentType,
          fileName: req.file.originalname,
          fileUrl: storageKey,
          fileSize: req.file.size,
          mimeType: req.file.mimetype,
          uploadedBy: driver.id,
          uploadedByType: "driver",
          status: "pending",
          notes: notes || null
        });
        console.log(`[Document Upload] Driver #${driver.id} uploaded ${documentType} for order #${orderId}: ${req.file.originalname}`);
        broadcastEvent({
          id: 0,
          type: "document_uploaded",
          entityType: "order",
          entityId: orderId,
          userId: order.userId,
          createdAt: /* @__PURE__ */ new Date(),
          isArchived: false,
          data: {
            orderId,
            orderNumber: order.orderNumber,
            documentId: document.id,
            documentType,
            fileName: req.file.originalname,
            driverId: driver.id,
            driverName: `${driver.firstName} ${driver.lastName}`
          }
        });
        res.status(201).json({
          message: "Document uploaded successfully",
          document: {
            id: document.id,
            orderId: document.orderId,
            documentType: document.documentType,
            fileName: document.fileName,
            fileSize: document.fileSize,
            mimeType: document.mimeType,
            status: document.status,
            uploadedAt: document.createdAt
          }
        });
      } catch (error) {
        if (error instanceof z4.ZodError) {
          return res.status(400).json({
            error: "Validation error. Valid document types: bill_of_lading, proof_of_delivery, cargo_photo, damage_report, signature",
            details: error.errors
          });
        }
        console.error("Upload document error:", error);
        res.status(500).json({ error: "Failed to upload document" });
      }
    });
    router10.get("/driver/orders/:orderId/documents", verifyDriverToken, async (req, res) => {
      try {
        const orderId = parseInt(req.params.orderId);
        const driver = req.driver;
        if (isNaN(orderId)) {
          return res.status(400).json({ error: "Invalid order ID" });
        }
        const order = await storage.getOrder(orderId, driver.organizationId);
        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }
        if (order.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "You are not assigned to this order" });
        }
        const documents = await storage.getOrderDocuments(orderId, driver.organizationId);
        res.json({
          documents: documents.map((doc) => ({
            id: doc.id,
            orderId: doc.orderId,
            documentType: doc.documentType,
            fileName: doc.fileName,
            fileSize: doc.fileSize,
            mimeType: doc.mimeType,
            status: doc.status,
            notes: doc.notes,
            uploadedBy: doc.uploadedBy,
            uploadedByType: doc.uploadedByType,
            uploadedAt: doc.createdAt
          })),
          count: documents.length
        });
      } catch (error) {
        console.error("Get order documents error:", error);
        res.status(500).json({ error: "Failed to get documents" });
      }
    });
    router10.get("/driver/documents/:documentId", verifyDriverToken, async (req, res) => {
      try {
        const documentId = parseInt(req.params.documentId);
        const driver = req.driver;
        if (isNaN(documentId)) {
          return res.status(400).json({ error: "Invalid document ID" });
        }
        const document = await storage.getOrderDocument(documentId, driver.organizationId);
        if (!document) {
          return res.status(404).json({ error: "Document not found" });
        }
        const order = await storage.getOrder(document.orderId, driver.organizationId);
        if (!order) {
          return res.status(404).json({ error: "Associated order not found" });
        }
        if (order.assignedDriverId !== driver.id) {
          return res.status(403).json({ error: "You don't have permission to access this document" });
        }
        const fileBuffer = await getObjectUrl(document.fileUrl);
        res.set({
          "Content-Type": document.mimeType || "application/octet-stream",
          "Content-Length": document.fileSize || fileBuffer.length,
          "Content-Disposition": `attachment; filename="${document.fileName}"`
        });
        res.send(fileBuffer);
      } catch (error) {
        console.error("Download document error:", error);
        res.status(500).json({ error: "Failed to download document" });
      }
    });
    mobile_driver_default = router10;
  }
});

// server/services/gemini.ts
import { GoogleGenerativeAI as GoogleGenerativeAI2 } from "@google/generative-ai";
async function parseUserIntent(message) {
  if (!genAI) {
    throw new Error("Gemini API not configured");
  }
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });
  const prompt = `You are an AI assistant for a logistics TMS system. Analyze user requests and extract intent.

Example requests:
- "find trucks for offer #123" \u2192 intent: "match_vehicle", offerId: 123
- "find nearest truck for latest offer" \u2192 intent: "match_vehicle", offerId: "latest"
- "show route from Chicago to New York" \u2192 intent: "show_route", orderId: "TRK-CHI-NYC-001"
- "\u043F\u043E\u043A\u0430\u0436\u0438 \u0441\u0430\u043C\u044B\u0439 \u0434\u043B\u0438\u043D\u043D\u044B\u0439 \u043C\u0430\u0440\u0448\u0440\u0443\u0442" \u2192 intent: "show_route", orderId: "longest"
- "track delivery from Dallas" \u2192 intent: "show_route", location: "Dallas"
- "show delivered order" \u2192 intent: "show_route", orderId: "delivered"
- "show statistics" \u2192 intent: "stats"

User request: "${message}"

Return ONLY JSON in this format:
{
  "intent": "match_vehicle" | "show_route" | "stats" | "unknown",
  "offerId": number | "latest" | null,
  "orderId": string | null,
  "location": string | null,
  "confidence": 0-100
}`;
  try {
    const result = await model.generateContent(prompt);
    const text2 = result.response.text();
    const jsonMatch = text2.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { intent: "unknown", confidence: 0 };
    }
    const parsed = JSON.parse(jsonMatch[0]);
    return parsed;
  } catch (error) {
    console.error("Error parsing intent:", error);
    return { intent: "unknown", confidence: 0 };
  }
}
async function rankVehicles(offer, vehicles3) {
  console.log("[Gemini rankVehicles] Starting with", vehicles3.length, "vehicles");
  if (!genAI) {
    console.error("[Gemini rankVehicles] ERROR: Gemini API not configured");
    throw new Error("Gemini API not configured");
  }
  if (vehicles3.length === 0) {
    console.log("[Gemini rankVehicles] No vehicles to rank");
    return [];
  }
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });
  const prompt = `You are an AI logistics expert. Analyze the data and select the top 3 best vehicles for the offer.

OFFER:
- ID: ${offer.id}
- Route: ${offer.pickupCity || "Unknown"} \u2192 ${offer.deliveryCity || "Unknown"}
- Cargo: ${offer.cargoWeight || 0} lbs
- Type: ${offer.serviceType || "standard"}

AVAILABLE VEHICLES (already filtered by distance and capacity):
${vehicles3.map((v) => `
Vehicle ID: ${v.id}
   Model: ${v.makeModel}
   Location: ${v.location}
   Distance: ${v.distance} miles
   Capacity: ${v.capacity} lbs
   Status: ${v.status}
`).join("\n")}

Return ONLY a JSON array with top 3 vehicles and reasoning for each.
CRITICALLY IMPORTANT: use exact Vehicle IDs from the list above!

Example (with real IDs from the list):
[
  {
    "id": ${vehicles3[0]?.id || 0},
    "reasoning": "Brief explanation of choice"
  },
  {
    "id": ${vehicles3[1]?.id || 0},
    "reasoning": "Brief explanation of choice"
  }
]

Selection criteria:
1. Closest distance (most important)
2. Sufficient capacity
3. Availability status`;
  try {
    const result = await model.generateContent(prompt);
    const text2 = result.response.text();
    console.log("[Gemini rankVehicles] Raw response:", text2.substring(0, 500));
    const jsonMatch = text2.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.log("[Gemini rankVehicles] No JSON array found in response, using fallback");
      return vehicles3.slice(0, 3).map((v) => ({
        ...v,
        reasoning: "Optimal choice based on distance and capacity"
      }));
    }
    const rankings = JSON.parse(jsonMatch[0]);
    console.log("[Gemini rankVehicles] Parsed rankings:", JSON.stringify(rankings));
    console.log("[Gemini rankVehicles] Available vehicle IDs:", vehicles3.map((v) => v.id));
    const matched = rankings.map((r) => {
      const vehicle = vehicles3.find((v) => v.id === r.id);
      console.log(`[Gemini rankVehicles] Looking for vehicle ID ${r.id}, found:`, vehicle ? vehicle.location : "NOT FOUND");
      return vehicle ? { ...vehicle, reasoning: r.reasoning } : null;
    }).filter(Boolean).slice(0, 3);
    console.log("[Gemini rankVehicles] Returning", matched.length, "matched vehicles");
    return matched;
  } catch (error) {
    console.error("[Gemini rankVehicles] Error:", error);
    return vehicles3.slice(0, 3).map((v) => ({
      ...v,
      reasoning: "Selected by baseline algorithm"
    }));
  }
}
var apiKey, genAI;
var init_gemini = __esm({
  "server/services/gemini.ts"() {
    "use strict";
    apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      console.warn("GOOGLE_AI_API_KEY not found in environment variables");
    }
    genAI = apiKey ? new GoogleGenerativeAI2(apiKey) : null;
  }
});

// server/lib/distance.ts
function calculateDistance4(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const dLat = toRad2(lat2 - lat1);
  const dLng = toRad2(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad2(lat1)) * Math.cos(toRad2(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance;
}
function toRad2(degrees) {
  return degrees * (Math.PI / 180);
}
var init_distance2 = __esm({
  "server/lib/distance.ts"() {
    "use strict";
  }
});

// server/routes/agent.ts
import { Router as Router11 } from "express";
import { eq as eq7, sql as sql3, desc as desc2, or as or2, like as like2 } from "drizzle-orm";
var router11, agent_default;
var init_agent = __esm({
  "server/routes/agent.ts"() {
    "use strict";
    init_db();
    init_schema();
    init_gemini();
    init_distance2();
    init_gemini_ai_service();
    router11 = Router11();
    router11.post("/chat", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({
            error: "Authentication required",
            message: "Please log in to use the AI agent"
          });
        }
        const { message } = req.body;
        console.log("[AI Agent] Received message:", message);
        if (!message || typeof message !== "string") {
          return res.status(400).json({ error: "Message is required" });
        }
        const geminiService2 = getGeminiService();
        const driverCommand = await geminiService2.parseUserCommand(message);
        console.log("[AI Agent] Parsed driver command:", driverCommand);
        if (driverCommand.intent === "supplement_driver_profile") {
          return res.json({
            message: `I can help supplement driver profile for: ${driverCommand.driverIdentifier}`,
            driverIntent: {
              type: "supplement_driver_profile",
              driverIdentifier: driverCommand.driverIdentifier
            }
          });
        }
        if (driverCommand.intent === "update_driver_data") {
          return res.json({
            message: `I can update driver ${driverCommand.driverIdentifier} with these changes: ${JSON.stringify(driverCommand.updates)}`,
            driverIntent: {
              type: "update_driver_data",
              driverIdentifier: driverCommand.driverIdentifier,
              updates: driverCommand.updates
            }
          });
        }
        if (driverCommand.intent === "assign_vehicle_to_driver") {
          console.log("[AI Agent] Processing assign_vehicle_to_driver intent");
          const vehicleId = parseInt(driverCommand.vehicleIdentifier || "0");
          const driverIdentifier = driverCommand.driverIdentifier;
          if (!vehicleId || !driverIdentifier) {
            return res.status(400).json({
              error: "Both vehicle ID and driver identifier are required",
              message: "Please specify which vehicle to assign and which driver. Example: 'assign vehicle #5 to driver John'"
            });
          }
          const [vehicle] = await db.select().from(vehicles).where(eq7(vehicles.id, vehicleId)).limit(1);
          if (!vehicle) {
            return res.status(404).json({
              error: "Vehicle not found",
              message: `Vehicle #${vehicleId} was not found in the system`
            });
          }
          let driver;
          const driverIdMatch = driverIdentifier.match(/#?(\d+)/);
          if (driverIdMatch) {
            const driverId = parseInt(driverIdMatch[1]);
            [driver] = await db.select().from(drivers).where(eq7(drivers.id, driverId)).limit(1);
          } else {
            const driverName = driverIdentifier.toLowerCase();
            const allDrivers = await db.select().from(drivers);
            driver = allDrivers.find(
              (d) => `${d.firstName} ${d.lastName}`.toLowerCase().includes(driverName)
            );
          }
          if (!driver) {
            return res.status(404).json({
              error: "Driver not found",
              message: `Driver "${driverIdentifier}" was not found in the system`
            });
          }
          await db.update(drivers).set({
            currentVehicleId: vehicleId,
            updatedAt: /* @__PURE__ */ new Date()
          }).where(eq7(drivers.id, driver.id));
          console.log(`[AI Agent] Assigned vehicle #${vehicleId} to driver #${driver.id}`);
          return res.json({
            message: `Successfully assigned vehicle #${vehicleId} (${vehicle.makeModel || vehicle.company}) to driver ${driver.firstName} ${driver.lastName}`,
            assignment: {
              driverId: driver.id,
              driverName: `${driver.firstName} ${driver.lastName}`,
              vehicleId: vehicle.id,
              vehicleName: vehicle.makeModel || vehicle.company
            }
          });
        }
        if (driverCommand.intent === "unassign_vehicle_from_driver") {
          console.log("[AI Agent] Processing unassign_vehicle_from_driver intent");
          const driverIdentifier = driverCommand.driverIdentifier;
          if (!driverIdentifier) {
            return res.status(400).json({
              error: "Driver identifier is required",
              message: "Please specify which driver. Example: 'unassign vehicle from driver John'"
            });
          }
          let driver;
          const driverIdMatch = driverIdentifier.match(/#?(\d+)/);
          if (driverIdMatch) {
            const driverId = parseInt(driverIdMatch[1]);
            [driver] = await db.select().from(drivers).where(eq7(drivers.id, driverId)).limit(1);
          } else {
            const driverName = driverIdentifier.toLowerCase();
            const allDrivers = await db.select().from(drivers);
            driver = allDrivers.find(
              (d) => `${d.firstName} ${d.lastName}`.toLowerCase().includes(driverName)
            );
          }
          if (!driver) {
            return res.status(404).json({
              error: "Driver not found",
              message: `Driver "${driverIdentifier}" was not found in the system`
            });
          }
          if (!driver.currentVehicleId) {
            return res.json({
              message: `Driver ${driver.firstName} ${driver.lastName} does not have an assigned vehicle`,
              driver: {
                id: driver.id,
                name: `${driver.firstName} ${driver.lastName}`
              }
            });
          }
          const previousVehicleId = driver.currentVehicleId;
          await db.update(drivers).set({
            currentVehicleId: null,
            updatedAt: /* @__PURE__ */ new Date()
          }).where(eq7(drivers.id, driver.id));
          console.log(`[AI Agent] Unassigned vehicle #${previousVehicleId} from driver #${driver.id}`);
          return res.json({
            message: `Successfully unassigned vehicle from driver ${driver.firstName} ${driver.lastName}`,
            unassignment: {
              driverId: driver.id,
              driverName: `${driver.firstName} ${driver.lastName}`,
              previousVehicleId
            }
          });
        }
        if (driverCommand.intent === "onboard_vehicle") {
          console.log("[AI Agent] Processing onboard_vehicle intent");
          return res.json({
            message: "I can help you onboard a new vehicle. Please upload the vehicle documents (registration, insurance, VIN plate photo).",
            vehicleIntent: {
              type: "onboard_vehicle"
            }
          });
        }
        const parsed = await parseUserIntent(message);
        console.log("[AI Agent] Parsed intent:", parsed);
        if (parsed.intent === "match_vehicle") {
          let targetOfferId = parsed.offerId;
          if (targetOfferId === "latest" || targetOfferId === void 0) {
            const latestOffer = await db.select().from(offers).orderBy(sql3`${offers.id} DESC`).limit(1);
            if (latestOffer.length === 0) {
              return res.json({
                message: "No offers found in the system.",
                matches: []
              });
            }
            targetOfferId = latestOffer[0].id;
          }
          if (typeof targetOfferId !== "number") {
            return res.json({
              message: "Cannot determine offer ID from your request. Try specifying a specific number, for example: 'find trucks for offer #1'",
              matches: []
            });
          }
          const [offer] = await db.select().from(offers).where(eq7(offers.id, targetOfferId)).limit(1);
          if (!offer) {
            return res.json({
              message: `Offer #${targetOfferId} not found.`,
              matches: []
            });
          }
          if (!offer.pickupLat || !offer.pickupLng) {
            return res.json({
              message: `Offer #${targetOfferId} has no GPS coordinates. Cannot find vehicles.`,
              matches: []
            });
          }
          const allVehicles = await db.select().from(vehicles).where(eq7(vehicles.status, "available"));
          console.log(`[AI Agent] Found ${allVehicles.length} available vehicles`);
          console.log(`[AI Agent] Offer #${targetOfferId} pickup: ${offer.pickupLat}, ${offer.pickupLng}, cargo: ${offer.cargoWeight} lbs`);
          const vehiclesWithDistance = allVehicles.map((v) => ({
            id: v.id,
            makeModel: v.makeModel || "Unknown",
            location: v.location || "Unknown",
            distance: Math.round(calculateDistance4(
              offer.pickupLat,
              offer.pickupLng,
              v.lat,
              v.lng
            )),
            capacity: v.payloadLbs || 0,
            status: v.status || "available",
            score: 0
          })).filter((v) => v.distance < 200 && v.capacity >= (offer.cargoWeight || 0)).sort((a, b) => a.distance - b.distance).slice(0, 10);
          console.log(`[AI Agent] After filtering: ${vehiclesWithDistance.length} vehicles within 200 miles`);
          if (vehiclesWithDistance.length > 0) {
            console.log(`[AI Agent] Closest vehicle: ${vehiclesWithDistance[0].location} at ${vehiclesWithDistance[0].distance} miles`);
          }
          if (vehiclesWithDistance.length === 0) {
            return res.json({
              message: `No suitable vehicles found within 200 miles with sufficient capacity for offer #${targetOfferId}.`,
              matches: []
            });
          }
          console.log(`[AI Agent] Calling rankVehicles with ${vehiclesWithDistance.length} candidates`);
          const topMatches = await rankVehicles(offer, vehiclesWithDistance);
          console.log(`[AI Agent] rankVehicles returned ${topMatches.length} matches`);
          return res.json({
            message: `Found ${topMatches.length} matching vehicles for offer #${targetOfferId}:`,
            matches: topMatches
          });
        } else if (parsed.intent === "show_route") {
          console.log("[AI Agent] Processing show_route intent:", parsed);
          let targetOrder = null;
          if (parsed.orderId === "longest") {
            const ordersResult = await db.select().from(orders).orderBy(desc2(orders.distanceLeftMiles)).limit(1);
            targetOrder = ordersResult[0];
          } else if (parsed.orderId === "delivered") {
            const ordersResult = await db.select().from(orders).where(eq7(orders.status, "delivered")).limit(1);
            targetOrder = ordersResult[0];
          } else if (parsed.orderId) {
            const ordersResult = await db.select().from(orders).where(eq7(orders.orderNumber, parsed.orderId)).limit(1);
            targetOrder = ordersResult[0];
          } else if (parsed.location) {
            const ordersResult = await db.select().from(orders).where(
              or2(
                like2(orders.pickupAddress, `%${parsed.location}%`),
                like2(orders.deliveryAddress, `%${parsed.location}%`)
              )
            ).limit(1);
            targetOrder = ordersResult[0];
          } else {
            const ordersResult = await db.select().from(orders).where(eq7(orders.status, "in_transit")).limit(1);
            targetOrder = ordersResult[0];
          }
          if (!targetOrder) {
            return res.json({
              message: "No matching route found. Try: 'show route from Chicago to New York'",
              matches: []
            });
          }
          console.log(`[AI Agent] Found order: ${targetOrder.orderNumber} (${targetOrder.pickupAddress} \u2192 ${targetOrder.deliveryAddress})`);
          return res.json({
            message: `Opening ${targetOrder.pickupAddress} \u2192 ${targetOrder.deliveryAddress} delivery route...`,
            matches: [],
            action: {
              type: "navigate_tracking",
              orderId: targetOrder.orderNumber,
              orderData: {
                id: targetOrder.id,
                orderNumber: targetOrder.orderNumber,
                pickupAddress: targetOrder.pickupAddress,
                deliveryAddress: targetOrder.deliveryAddress,
                status: targetOrder.status,
                distanceLeftMiles: targetOrder.distanceLeftMiles
              }
            }
          });
        } else {
          return res.json({
            message: "I can help you find vehicles or show delivery routes. Try: 'find trucks for offer #1' or 'show route from Chicago'",
            matches: []
          });
        }
      } catch (error) {
        console.error("Error in /api/agent/chat:", error);
        return res.status(500).json({
          error: "Internal server error",
          message: "An error occurred while processing the request."
        });
      }
    });
    agent_default = router11;
  }
});

// server/routes/events.ts
import { Router as Router12 } from "express";
var router12, events_default;
var init_events = __esm({
  "server/routes/events.ts"() {
    "use strict";
    init_db();
    init_schema();
    init_websocket_utils();
    router12 = Router12();
    router12.post("/simulate", async (req, res) => {
      if (process.env.NODE_ENV !== "development") {
        return res.status(403).json({
          message: "Event simulation is only available in development mode"
        });
      }
      try {
        const sampleOffers = await db.select().from(offers).limit(10);
        const sampleVehicles = await db.select().from(vehicles).limit(10);
        const sampleUsers = await db.select().from(users).limit(5);
        if (sampleOffers.length === 0) {
          return res.status(400).json({ message: "No offers found in database for simulation" });
        }
        const eventTypes = ["new_offer", "driver_assigned", "vehicle_alert", "user_bid", "status_change"];
        const randomType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
        let eventData = {};
        let entityType = "";
        let entityId = null;
        let userId = null;
        switch (randomType) {
          case "new_offer": {
            const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
            entityType = "offer";
            entityId = randomOffer.id;
            eventData = {
              pickup: randomOffer.pickupAddress?.slice(0, 20) || "Unknown",
              delivery: randomOffer.deliveryAddress?.slice(0, 20) || "Unknown",
              weight: Math.floor((randomOffer.cargoWeight || 15) / 1e3),
              price: Math.floor(randomOffer.price || 3e3)
            };
            break;
          }
          case "driver_assigned": {
            const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
            const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
            entityType = "offer";
            entityId = randomOffer.id;
            userId = randomUser?.id || null;
            eventData = {
              driverName: randomUser?.username || "John Doe",
              offerId: randomOffer.id
            };
            break;
          }
          case "vehicle_alert": {
            const randomVehicle = sampleVehicles[Math.floor(Math.random() * sampleVehicles.length)];
            const alertTypes = ["\u041F\u043E\u043B\u043E\u043C\u043A\u0430 \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F", "\u041D\u0438\u0437\u043A\u0438\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0442\u043E\u043F\u043B\u0438\u0432\u0430", "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u0435\u0445\u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u043D\u0438\u0435"];
            const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
            entityType = "vehicle";
            entityId = randomVehicle?.id || null;
            eventData = {
              alertType,
              message: randomVehicle?.location || "Houston, TX",
              vehicleId: randomVehicle?.id || 0
            };
            break;
          }
          case "user_bid": {
            const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
            const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
            const bidPrice = Math.floor((randomOffer.price || 3e3) * (0.85 + Math.random() * 0.15));
            entityType = "bid";
            entityId = null;
            userId = randomUser?.id || null;
            eventData = {
              userName: randomUser?.username || "Mike Johnson",
              price: bidPrice,
              offerId: randomOffer.id
            };
            break;
          }
          case "status_change": {
            const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
            const statuses = ["bidding", "awarded", "in_transit", "delivered"];
            const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
            entityType = "offer";
            entityId = randomOffer.id;
            eventData = {
              newStatus,
              oldStatus: randomOffer.status
            };
            break;
          }
        }
        const [newEvent] = await db.insert(events).values({
          type: randomType,
          entityType,
          entityId,
          userId,
          data: eventData
        }).returning();
        broadcastEvent(newEvent);
        res.json({ success: true, event: newEvent });
      } catch (error) {
        console.error("Error simulating event:", error);
        res.status(500).json({ message: "Failed to simulate event" });
      }
    });
    events_default = router12;
  }
});

// server/seed-tracking-data.ts
var seed_tracking_data_exports = {};
__export(seed_tracking_data_exports, {
  seedTrackingData: () => seedTrackingData
});
function calculateHeading(lat1, lon1, lat2, lon2) {
  const toRad3 = (deg) => deg * (Math.PI / 180);
  const toDeg = (rad) => rad * (180 / Math.PI);
  const \u03C61 = toRad3(lat1);
  const \u03C62 = toRad3(lat2);
  const \u0394\u03BB = toRad3(lon2 - lon1);
  const y = Math.sin(\u0394\u03BB) * Math.cos(\u03C62);
  const x = Math.cos(\u03C61) * Math.sin(\u03C62) - Math.sin(\u03C61) * Math.cos(\u03C62) * Math.cos(\u0394\u03BB);
  let heading = toDeg(Math.atan2(y, x));
  heading = (heading + 360) % 360;
  return heading;
}
async function seedTrackingData() {
  try {
    console.log("Seeding tracking data...");
    await db.delete(orderLocations);
    await db.delete(orders);
    for (const delivery of seedDeliveries) {
      const { route, ...orderData } = delivery;
      const [order] = await db.insert(orders).values({
        ...orderData,
        userId: 1
        // Default user for seeded data
      }).returning();
      console.log(`Created tracking order: ${order.orderNumber}`);
      let routeToInsert = route;
      if (order.status === "delivered") {
        routeToInsert = route;
      } else if (order.status === "cancelled") {
        const endIndex = Math.floor(route.length * (0.3 + Math.random() * 0.2));
        routeToInsert = route.slice(0, Math.max(2, endIndex));
      } else if (order.status === "in_progress" || order.status === "in_transit") {
        const endIndex = Math.floor(route.length * (0.6 + Math.random() * 0.25));
        routeToInsert = route.slice(0, Math.max(2, endIndex));
      } else if (order.status === "new") {
        routeToInsert = route.slice(0, 1);
      }
      let timestamp2 = new Date(Date.now() - routeToInsert.length * 30 * 60 * 1e3);
      for (let i = 0; i < routeToInsert.length; i++) {
        const point = routeToInsert[i];
        let nextPoint = routeToInsert[i + 1];
        if (!nextPoint && i + 1 < route.length) {
          nextPoint = route[i + 1];
        }
        let heading = null;
        if (nextPoint && point.speed > 0) {
          heading = calculateHeading(point.lat, point.lng, nextPoint.lat, nextPoint.lng);
        }
        await db.insert(orderLocations).values({
          orderId: order.id,
          lat: point.lat,
          lng: point.lng,
          accuracy: 10,
          speed: point.speed,
          heading,
          city: point.city,
          state: point.state
        });
        timestamp2 = new Date(timestamp2.getTime() + 30 * 60 * 1e3);
      }
      console.log(`  Added ${routeToInsert.length} GPS locations (${Math.round(routeToInsert.length / route.length * 100)}% of route)`);
    }
    console.log("Tracking data seeded successfully!");
  } catch (error) {
    console.error("Error seeding tracking data:", error);
    throw error;
  }
}
var seedDeliveries;
var init_seed_tracking_data = __esm({
  "server/seed-tracking-data.ts"() {
    "use strict";
    init_db();
    init_schema();
    seedDeliveries = [
      {
        orderNumber: "TRK-CHI-NYC-001",
        status: "in_transit",
        pickupAddress: "Chicago, IL",
        deliveryAddress: "New York, NY",
        pickupLat: 41.8781,
        pickupLng: -87.6298,
        deliveryLat: 40.7128,
        deliveryLng: -74.006,
        eta: 420,
        // 7 hours
        distanceLeftMiles: 350,
        assignedVehicleId: 1,
        carrierCompany: "Swift Logistics LLC",
        route: [
          { lat: 41.8781, lng: -87.6298, city: "Chicago", state: "IL", speed: 0 },
          { lat: 41.6005, lng: -87.0656, city: "Valparaiso", state: "IN", speed: 65 },
          { lat: 41.5868, lng: -85.1394, city: "Fort Wayne", state: "IN", speed: 68 },
          { lat: 41.0814, lng: -81.519, city: "Cleveland", state: "OH", speed: 67 },
          { lat: 40.4406, lng: -79.9959, city: "Pittsburgh", state: "PA", speed: 64 },
          { lat: 40.7128, lng: -74.006, city: "New York", state: "NY", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-LA-SF-002",
        status: "delivered",
        pickupAddress: "Los Angeles, CA",
        deliveryAddress: "San Francisco, CA",
        pickupLat: 34.0522,
        pickupLng: -118.2437,
        deliveryLat: 37.7749,
        deliveryLng: -122.4194,
        eta: null,
        distanceLeftMiles: 0,
        assignedVehicleId: 2,
        carrierCompany: "Pacific Freight Co.",
        route: [
          { lat: 34.0522, lng: -118.2437, city: "Los Angeles", state: "CA", speed: 0 },
          { lat: 34.4208, lng: -119.6982, city: "Santa Barbara", state: "CA", speed: 70 },
          { lat: 35.3738, lng: -120.851, city: "San Luis Obispo", state: "CA", speed: 68 },
          { lat: 36.7783, lng: -119.4179, city: "Fresno", state: "CA", speed: 66 },
          { lat: 37.3382, lng: -121.8863, city: "San Jose", state: "CA", speed: 62 },
          { lat: 37.7749, lng: -122.4194, city: "San Francisco", state: "CA", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-DAL-HOU-003",
        status: "in_progress",
        pickupAddress: "Dallas, TX",
        deliveryAddress: "Houston, TX",
        pickupLat: 32.7767,
        pickupLng: -96.797,
        deliveryLat: 29.7604,
        deliveryLng: -95.3698,
        eta: 240,
        // 4 hours
        distanceLeftMiles: 240,
        assignedVehicleId: 3,
        carrierCompany: "Lone Star Shipping",
        route: [
          { lat: 32.7767, lng: -96.797, city: "Dallas", state: "TX", speed: 0 },
          { lat: 32.3513, lng: -96.8271, city: "Waxahachie", state: "TX", speed: 72 },
          { lat: 31.5488, lng: -97.1131, city: "Waco", state: "TX", speed: 70 },
          { lat: 29.7604, lng: -95.3698, city: "Houston", state: "TX", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-MIA-ATL-004",
        status: "in_progress",
        pickupAddress: "Miami, FL",
        deliveryAddress: "Atlanta, GA",
        pickupLat: 25.7617,
        pickupLng: -80.1918,
        deliveryLat: 33.749,
        deliveryLng: -84.388,
        eta: 600,
        // 10 hours
        distanceLeftMiles: 650,
        assignedVehicleId: 4,
        carrierCompany: "Southeast Express",
        route: [
          { lat: 25.7617, lng: -80.1918, city: "Miami", state: "FL", speed: 0 },
          { lat: 26.1224, lng: -80.1373, city: "Fort Lauderdale", state: "FL", speed: 60 },
          { lat: 28.5383, lng: -81.3792, city: "Orlando", state: "FL", speed: 68 },
          { lat: 30.3322, lng: -81.6557, city: "Jacksonville", state: "FL", speed: 70 },
          { lat: 33.749, lng: -84.388, city: "Atlanta", state: "GA", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-SEA-PDX-005",
        status: "new",
        pickupAddress: "Seattle, WA",
        deliveryAddress: "Portland, OR",
        pickupLat: 47.6062,
        pickupLng: -122.3321,
        deliveryLat: 45.5051,
        deliveryLng: -122.675,
        eta: null,
        distanceLeftMiles: null,
        assignedVehicleId: 5,
        carrierCompany: "Northwest Carriers",
        route: [
          { lat: 47.6062, lng: -122.3321, city: "Seattle", state: "WA", speed: 0 },
          { lat: 47.0379, lng: -122.9007, city: "Olympia", state: "WA", speed: 0 },
          { lat: 45.5051, lng: -122.675, city: "Portland", state: "OR", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-DEN-PHX-006",
        status: "in_transit",
        pickupAddress: "Denver, CO",
        deliveryAddress: "Phoenix, AZ",
        pickupLat: 39.7392,
        pickupLng: -104.9903,
        deliveryLat: 33.4484,
        deliveryLng: -112.074,
        eta: 480,
        // 8 hours
        distanceLeftMiles: 550,
        assignedVehicleId: 6,
        carrierCompany: "Mountain West Transport",
        route: [
          { lat: 39.7392, lng: -104.9903, city: "Denver", state: "CO", speed: 0 },
          { lat: 38.8339, lng: -104.8214, city: "Colorado Springs", state: "CO", speed: 70 },
          { lat: 37.2296, lng: -107.8761, city: "Durango", state: "CO", speed: 66 },
          { lat: 35.1983, lng: -111.6513, city: "Flagstaff", state: "AZ", speed: 68 },
          { lat: 33.4484, lng: -112.074, city: "Phoenix", state: "AZ", speed: 0 }
        ]
      },
      {
        orderNumber: "TRK-BOS-DC-007",
        status: "cancelled",
        pickupAddress: "Boston, MA",
        deliveryAddress: "Washington, DC",
        pickupLat: 42.3601,
        pickupLng: -71.0589,
        deliveryLat: 38.9072,
        deliveryLng: -77.0369,
        eta: null,
        distanceLeftMiles: null,
        assignedVehicleId: 7,
        carrierCompany: "East Coast Express",
        route: [
          { lat: 42.3601, lng: -71.0589, city: "Boston", state: "MA", speed: 0 },
          { lat: 41.7658, lng: -72.6734, city: "Hartford", state: "CT", speed: 0 },
          { lat: 40.7128, lng: -74.006, city: "New York", state: "NY", speed: 0 }
        ]
      }
    ];
  }
});

// server/routes/tracking.ts
import { Router as Router13 } from "express";
import { eq as eq8, desc as desc3 } from "drizzle-orm";
async function getActiveTrackingOrders(req, res) {
  try {
    const activeOrders = await db.select().from(orders).orderBy(desc3(orders.updatedAt));
    const ordersWithLocations = await Promise.all(
      activeOrders.map(async (order) => {
        const [latestLocation] = await db.select().from(orderLocations).where(eq8(orderLocations.orderId, order.id)).orderBy(desc3(orderLocations.createdAt)).limit(1);
        let vehicle = null;
        if (order.assignedVehicleId) {
          const [v] = await db.select().from(vehicles).where(eq8(vehicles.id, order.assignedVehicleId));
          vehicle = v || null;
        }
        return {
          ...order,
          latestLocation: latestLocation || null,
          vehicle
        };
      })
    );
    res.json(ordersWithLocations);
  } catch (error) {
    console.error("Error fetching active tracking:", error);
    res.status(500).json({ message: error.message });
  }
}
var router13, tracking_default;
var init_tracking = __esm({
  "server/routes/tracking.ts"() {
    "use strict";
    init_db();
    init_schema();
    init_license();
    init_seed_tracking_data();
    router13 = Router13();
    router13.post("/seed", async (req, res) => {
      try {
        if (process.env.NODE_ENV !== "development") {
          return res.status(403).json({ message: "Seed endpoint only available in development" });
        }
        await seedTrackingData();
        res.json({ message: "Tracking data seeded successfully" });
      } catch (error) {
        console.error("Error seeding tracking data:", error);
        res.status(500).json({ message: error.message });
      }
    });
    router13.get("/active", async (req, res) => {
      if (process.env.NODE_ENV !== "development") {
        if (!req.isAuthenticated || !req.isAuthenticated()) {
          return res.status(401).json({ message: "Unauthorized" });
        }
        const user = req.user;
        const userLicense = user.licenseType || "dispatcher";
        if (userLicense !== "full") {
          if (userLicense !== "tracker") {
            return res.status(403).json({
              message: "Access denied. Required license: tracker or full",
              userLicense,
              requiredLicense: ["tracker", "full"]
            });
          }
        }
      }
      await getActiveTrackingOrders(req, res);
    });
    router13.get("/orders/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const [order] = await db.select().from(orders).where(eq8(orders.id, parseInt(id)));
        if (!order) {
          return res.status(404).json({ message: "Tracking order not found" });
        }
        let vehicle = null;
        if (order.assignedVehicleId) {
          const [v] = await db.select().from(vehicles).where(eq8(vehicles.id, order.assignedVehicleId));
          vehicle = v || null;
        }
        const locations = await db.select().from(orderLocations).where(eq8(orderLocations.orderId, order.id)).orderBy(desc3(orderLocations.createdAt)).limit(50);
        res.json({
          ...order,
          vehicle,
          gpsHistory: locations
        });
      } catch (error) {
        console.error("Error fetching tracking order:", error);
        res.status(500).json({ message: error.message });
      }
    });
    router13.use(requireLicense(["tracker", "full"]));
    router13.get("/orders", async (req, res) => {
      try {
        const allOrders = await db.select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          pickupAddress: orders.pickupAddress,
          deliveryAddress: orders.deliveryAddress,
          pickupLat: orders.pickupLat,
          pickupLng: orders.pickupLng,
          deliveryLat: orders.deliveryLat,
          deliveryLng: orders.deliveryLng,
          eta: orders.eta,
          distanceLeftMiles: orders.distanceLeftMiles,
          assignedVehicleId: orders.assignedVehicleId,
          carrierCompany: orders.carrierCompany,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt
        }).from(orders).orderBy(desc3(orders.createdAt));
        res.json(allOrders);
      } catch (error) {
        console.error("Error fetching tracking orders:", error);
        res.status(500).json({ message: error.message });
      }
    });
    router13.post("/orders", async (req, res) => {
      try {
        const {
          orderNumber,
          pickupAddress,
          deliveryAddress,
          pickupLat,
          pickupLng,
          deliveryLat,
          deliveryLng,
          assignedVehicleId,
          carrierCompany
        } = req.body;
        if (!orderNumber || !pickupAddress || !deliveryAddress) {
          return res.status(400).json({
            message: "Missing required fields: orderNumber, pickupAddress, deliveryAddress"
          });
        }
        const [order] = await db.insert(orders).values({
          userId: 1,
          // TODO: Use authenticated user
          orderNumber,
          pickupAddress,
          deliveryAddress,
          pickupLat,
          pickupLng,
          deliveryLat,
          deliveryLng,
          assignedVehicleId,
          carrierCompany,
          status: "new"
        }).returning();
        res.json(order);
      } catch (error) {
        console.error("Error creating tracking order:", error);
        res.status(500).json({ message: error.message });
      }
    });
    router13.patch("/orders/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const updates = req.body;
        const [order] = await db.update(orders).set({
          ...updates,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq8(orders.id, parseInt(id))).returning();
        if (!order) {
          return res.status(404).json({ message: "Tracking order not found" });
        }
        res.json(order);
      } catch (error) {
        console.error("Error updating tracking order:", error);
        res.status(500).json({ message: error.message });
      }
    });
    router13.post("/locations", async (req, res) => {
      try {
        const {
          orderId,
          lat,
          lng,
          accuracy,
          speed,
          heading,
          zip,
          state,
          city
        } = req.body;
        if (!orderId || lat === void 0 || lng === void 0) {
          return res.status(400).json({
            message: "Missing required fields: orderId, lat, lng"
          });
        }
        const [location] = await db.insert(orderLocations).values({
          orderId,
          lat,
          lng,
          accuracy: accuracy || 10,
          speed: speed || 0,
          heading,
          zip,
          state,
          city
        }).returning();
        res.json(location);
      } catch (error) {
        console.error("Error adding location:", error);
        res.status(500).json({ message: error.message });
      }
    });
    tracking_default = router13;
  }
});

// server/services/gmail-service.ts
async function getUnreadEmails(userId = 1, maxResults = 10) {
  try {
    const gmail = await getGmailClient(userId);
    const response = await gmail.users.messages.list({
      userId: "me",
      q: "is:unread",
      maxResults
    });
    const messages = response.data.messages || [];
    if (messages.length === 0) {
      console.log("[Gmail] No unread messages found");
      return [];
    }
    const emailPromises = messages.map(async (message) => {
      const msg = await gmail.users.messages.get({
        userId: "me",
        id: message.id,
        format: "full"
      });
      return parseEmailMessage(msg.data);
    });
    const emails = await Promise.all(emailPromises);
    console.log(`[Gmail] Retrieved ${emails.length} unread messages`);
    return emails;
  } catch (error) {
    console.error("[Gmail] Error fetching emails:", error);
    throw error;
  }
}
function parseEmailMessage(message) {
  const headers = message.payload?.headers || [];
  const getHeader = (name) => {
    const header = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
    return header?.value || "";
  };
  const subject = getHeader("Subject");
  const from = getHeader("From");
  const to = getHeader("To");
  const dateStr = getHeader("Date");
  const inReplyTo = getHeader("In-Reply-To");
  const date = dateStr ? new Date(dateStr) : /* @__PURE__ */ new Date();
  let body = "";
  if (message.payload?.body?.data) {
    body = Buffer.from(message.payload.body.data, "base64").toString("utf-8");
  } else if (message.payload?.parts) {
    const textPart = message.payload.parts.find(
      (part) => part.mimeType === "text/plain" || part.mimeType === "text/html"
    );
    if (textPart?.body?.data) {
      body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
    }
  }
  body = body.replace(/<[^>]*>/g, "").trim();
  return {
    id: message.id,
    threadId: message.threadId,
    subject,
    from,
    to,
    date,
    body,
    snippet: message.snippet || "",
    inReplyTo: inReplyTo || void 0
  };
}
var init_gmail_service = __esm({
  "server/services/gmail-service.ts"() {
    "use strict";
    init_gmail_client();
  }
});

// server/services/email-to-offer-parser.ts
import { GoogleGenerativeAI as GoogleGenerativeAI3 } from "@google/generative-ai";
async function parseEmailToOffer(email) {
  try {
    const model = genAI2.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    const prompt = `You are an AI assistant that extracts structured freight offer data from email messages.

Email Subject: ${email.subject}
Email From: ${email.from}
Email Body:
${email.body}

Extract the following information and return ONLY a valid JSON object (no markdown, no explanation):

{
  "pickUpAt": "Full pickup address",
  "pickUpCity": "City name",
  "pickUpState": "State (2-letter code like IL, CA, TX)",
  "pickUpZip": "ZIP code (if available)",
  "pickUpContactName": "Contact name (if available)",
  "pickUpContactPhone": "Contact phone (if available)",
  "deliverTo": "Full delivery address",
  "deliverCity": "City name",
  "deliverState": "State (2-letter code)",
  "deliverZip": "ZIP code (if available)",
  "deliverContactName": "Contact name (if available)",
  "deliverContactPhone": "Contact phone (if available)",
  "cargoType": "Type of cargo/freight",
  "weight": number (in lbs, if available),
  "dimensions": "Dimensions like 48x40x60 (if available)",
  "price": number (dollar amount, if available),
  "pickupDate": "YYYY-MM-DD format (if available)",
  "deliveryDate": "YYYY-MM-DD format (if available)",
  "specialInstructions": "Any special notes (if available)",
  "palletCount": number (number of pallets, if mentioned like "2 pallets" or "3 PLT"),
  "piecesCount": number (number of pieces/boxes, if available),
  "brokerName": "Broker/company name from 'Posted by' or email signature",
  "brokerEmail": "Broker email address from 'Posted by' or email",
  "brokerPhone": "Broker phone number from email body (look for patterns like 'CALL' or 'TEXT' followed by phone)",
  "brokerCompany": "Full broker company name",
  "status": "pending"
}

Rules:
- If a field is not found in the email, use reasonable defaults or omit optional fields
- Always set status to "pending"
- Extract city and state separately
- Use standard US state abbreviations (IL, CA, TX, etc.)
- For addresses, include street, city, state
- Look for "Posted by COMPANY NAME (email@example.com)" pattern to extract broker info
- Look for phone numbers in text like "CALL 555-1234" or "TEXT 555-1234" or "call/text 555-1234"
- Extract pallet count from phrases like "2 pallets", "3 PLT", "1 pallet @", etc.
- Extract pieces count from phrases like "5 pieces", "10 pcs", etc.
- Return ONLY the JSON object, no other text`;
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text2 = response.text().trim();
    console.log("[Email Parser] Gemini response:", text2);
    let jsonText = text2;
    if (text2.startsWith("```json")) {
      jsonText = text2.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    } else if (text2.startsWith("```")) {
      jsonText = text2.replace(/```\n?/g, "").trim();
    }
    const parsedData = JSON.parse(jsonText);
    console.log("[Email Parser] Successfully parsed offer data:", parsedData);
    return parsedData;
  } catch (error) {
    console.error("[Email Parser] Error parsing email to offer:", error);
    return null;
  }
}
var genAI2;
var init_email_to_offer_parser = __esm({
  "server/services/email-to-offer-parser.ts"() {
    "use strict";
    genAI2 = new GoogleGenerativeAI3(process.env.GOOGLE_AI_API_KEY || "");
  }
});

// server/routes/gmail.ts
import { Router as Router14 } from "express";
import { eq as eq9 } from "drizzle-orm";
var router14, gmail_default;
var init_gmail = __esm({
  "server/routes/gmail.ts"() {
    "use strict";
    init_gmail_service();
    init_email_to_offer_parser();
    init_db();
    init_schema();
    init_websocket_utils();
    init_gmail_client();
    router14 = Router14();
    router14.get("/auth", async (req, res) => {
      try {
        console.log("[Gmail Auth] Generating authorization URL...");
        const authUrl = getAuthUrl();
        console.log("[Gmail Auth] Redirecting to Google OAuth...");
        res.redirect(authUrl);
      } catch (error) {
        console.error("[Gmail OAuth] Error generating auth URL:", error);
        res.status(500).json({
          error: "Failed to generate authorization URL",
          message: error instanceof Error ? error.message : "Unknown error"
        });
      }
    });
    router14.get("/callback", async (req, res) => {
      try {
        console.log("[Gmail Callback] Received callback from Google");
        console.log("[Gmail Callback] Query params:", Object.keys(req.query));
        const code = req.query.code;
        const error = req.query.error;
        if (error) {
          console.error("[Gmail Callback] Google returned error:", error);
          return res.status(400).send(`Google OAuth error: ${error}`);
        }
        if (!code) {
          console.error("[Gmail Callback] No authorization code provided");
          return res.status(400).send("Authorization code not provided");
        }
        console.log("[Gmail Callback] Authorization code received (length:", code.length, ")");
        const userId = req.session?.userId || 1;
        console.log("[Gmail Callback] Processing for userId:", userId);
        await handleOAuthCallback(code, userId);
        res.send(`
      <html>
        <head>
          <title>Gmail Connected</title>
          <style>
            body { font-family: Arial; text-align: center; padding: 50px; }
            h1 { color: #4CAF50; }
            p { font-size: 18px; }
          </style>
        </head>
        <body>
          <h1>\u2705 Gmail Connected Successfully!</h1>
          <p>Your Gmail account has been authorized.</p>
          <p>The system will now automatically monitor incoming freight offers.</p>
          <p><a href="/offers">Go to Load Board</a></p>
          <script>
            setTimeout(() => {
              window.close();
              window.location.href = '/offers';
            }, 3000);
          </script>
        </body>
      </html>
    `);
      } catch (error) {
        console.error("[Gmail OAuth] Callback error:", error);
        res.status(500).send(`
      <html>
        <head>
          <title>Gmail Connection Error</title>
          <style>
            body { font-family: Arial; text-align: center; padding: 50px; }
            h1 { color: #f44336; }
            p { font-size: 16px; }
          </style>
        </head>
        <body>
          <h1>\u274C Gmail Connection Failed</h1>
          <p>${error instanceof Error ? error.message : "Unknown error"}</p>
          <p><a href="/api/gmail/auth">Try Again</a></p>
        </body>
      </html>
    `);
      }
    });
    router14.get("/connection-status", async (req, res) => {
      try {
        const userId = req.session?.userId || 1;
        const connected = await isGmailConnected(userId);
        res.json({
          connected,
          message: connected ? "Gmail is connected and ready" : "Gmail not connected. Please authorize access.",
          authUrl: connected ? null : "/api/gmail/auth"
        });
      } catch (error) {
        console.error("[Gmail] Connection status error:", error);
        res.status(500).json({
          error: "Failed to check Gmail connection status",
          message: error instanceof Error ? error.message : "Unknown error"
        });
      }
    });
    router14.post("/check-emails", async (req, res) => {
      try {
        console.log("[Gmail API] Checking for new emails...");
        const userId = req.session?.userId || 1;
        const emails = await getUnreadEmails(userId, 5);
        if (emails.length === 0) {
          return res.json({
            success: true,
            message: "No new emails",
            offersCreated: 0
          });
        }
        const createdOffers = [];
        for (const email of emails) {
          try {
            console.log(`[Gmail API] Processing email: ${email.subject}`);
            const offerData = await parseEmailToOffer(email);
            if (!offerData) {
              console.log(`[Gmail API] Could not parse email ${email.id}, skipping`);
              continue;
            }
            const existing = await db.select().from(offers).where(eq9(offers.gmailMessageId, email.id)).limit(1);
            if (existing.length > 0) {
              console.log(`[Gmail API] Email ${email.id} already processed as offer #${existing[0].id}, skipping`);
              continue;
            }
            const [newOffer] = await db.insert(offers).values({
              userId: req.session.userId || 4,
              gmailMessageId: email.id,
              // Track Gmail message ID for deduplication
              pickupAddress: offerData.pickUpAt,
              pickupCity: offerData.pickUpCity,
              pickupState: offerData.pickUpState,
              pickupContactName: offerData.pickUpContactName,
              pickupContactPhone: offerData.pickUpContactPhone,
              pickupZipCode: offerData.pickUpZip,
              pickupDate: offerData.pickupDate ? new Date(offerData.pickupDate) : null,
              deliveryAddress: offerData.deliverTo,
              deliveryCity: offerData.deliverCity,
              deliveryState: offerData.deliverState,
              deliveryContactName: offerData.deliverContactName,
              deliveryContactPhone: offerData.deliverContactPhone,
              deliveryZipCode: offerData.deliverZip,
              deliveryDate: offerData.deliveryDate ? new Date(offerData.deliveryDate) : null,
              cargoDescription: offerData.cargoType,
              cargoWeight: offerData.weight,
              cargoDimensions: offerData.dimensions,
              palletCount: offerData.palletCount,
              piecesCount: offerData.piecesCount,
              price: offerData.price,
              specialInstructions: offerData.specialInstructions,
              brokerName: offerData.brokerName,
              brokerEmail: offerData.brokerEmail,
              brokerPhone: offerData.brokerPhone,
              brokerCompany: offerData.brokerCompany,
              status: "pending"
            }).returning();
            console.log(`[Gmail API] Created offer #${newOffer.id} from email`);
            broadcastEvent({
              id: 0,
              userId: req.session.userId || null,
              type: "new_offer",
              entityType: "offer",
              entityId: newOffer.id,
              createdAt: /* @__PURE__ */ new Date(),
              isArchived: false,
              data: {
                offerId: newOffer.id,
                from: `${offerData.pickUpCity}, ${offerData.pickUpState}`,
                to: `${offerData.deliverCity}, ${offerData.deliverState}`,
                cargo: offerData.cargoType,
                price: offerData.price,
                source: "email",
                message: `New freight offer from ${offerData.pickUpCity}, ${offerData.pickUpState} to ${offerData.deliverCity}, ${offerData.deliverState}`
              }
            });
            createdOffers.push(newOffer);
          } catch (error) {
            console.error(`[Gmail API] Error processing email ${email.id}:`, error);
          }
        }
        res.json({
          success: true,
          message: `Processed ${emails.length} emails, created ${createdOffers.length} offers`,
          offersCreated: createdOffers.length,
          offers: createdOffers
        });
      } catch (error) {
        console.error("[Gmail API] Error checking emails:", error);
        res.status(500).json({
          error: "Failed to check emails",
          message: error instanceof Error ? error.message : "Unknown error"
        });
      }
    });
    router14.get("/test-connection", async (req, res) => {
      try {
        const userId = req.session?.userId || 1;
        const emails = await getUnreadEmails(userId, 1);
        res.json({
          success: true,
          message: "Gmail connection successful",
          unreadCount: emails.length
        });
      } catch (error) {
        console.error("[Gmail API] Test connection failed:", error);
        const is403 = error.code === 403;
        res.status(is403 ? 403 : 500).json({
          success: false,
          error: "Gmail connection failed",
          message: error instanceof Error ? error.message : "Unknown error",
          code: error.code,
          needsReconnection: is403,
          instructions: is403 ? "Gmail needs to be reconnected with read permissions. Go to Workspace \u2192 Connectors \u2192 Disconnect Gmail \u2192 Reconnect with full access" : void 0
        });
      }
    });
    gmail_default = router14;
  }
});

// server/routes/dispatch-settings.ts
import { Router as Router15 } from "express";
import { z as z5 } from "zod";
var router15, dispatchSettingsSchema, dispatch_settings_default;
var init_dispatch_settings = __esm({
  "server/routes/dispatch-settings.ts"() {
    "use strict";
    init_storage();
    init_auth();
    router15 = Router15();
    router15.use(authMiddleware);
    dispatchSettingsSchema = z5.object({
      autoMode: z5.enum(["full", "semi", "manual"]),
      distanceFilterMiles: z5.number().min(1).max(500),
      defaultMarginPercent: z5.number().min(1).max(50),
      minMarginPercent: z5.number().min(1).max(50),
      maxMarginPercent: z5.number().min(1).max(50),
      sendEmailImmediately: z5.boolean()
    });
    router15.get("/", async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const settings = await storage.getDispatchSettings(req.user.id);
        res.json({ settings });
      } catch (error) {
        console.error("Get dispatch settings error:", error);
        res.status(500).json({ error: "Failed to fetch dispatch settings" });
      }
    });
    router15.put("/", async (req, res) => {
      try {
        if (!req.user) {
          return res.status(401).json({ error: "Unauthorized" });
        }
        const validationResult = dispatchSettingsSchema.safeParse(req.body);
        if (!validationResult.success) {
          return res.status(400).json({
            error: "Invalid dispatch settings",
            details: validationResult.error.errors
          });
        }
        const settings = validationResult.data;
        if (settings.minMarginPercent > settings.maxMarginPercent) {
          return res.status(400).json({
            error: "Minimum margin cannot be greater than maximum margin"
          });
        }
        if (settings.defaultMarginPercent < settings.minMarginPercent || settings.defaultMarginPercent > settings.maxMarginPercent) {
          return res.status(400).json({
            error: "Default margin must be between minimum and maximum margin"
          });
        }
        const updatedSettings = await storage.updateDispatchSettings(req.user.id, settings);
        res.json({ settings: updatedSettings });
      } catch (error) {
        console.error("Update dispatch settings error:", error);
        res.status(500).json({ error: "Failed to update dispatch settings" });
      }
    });
    dispatch_settings_default = router15;
  }
});

// server/routes/onboarding.ts
import { Router as Router16 } from "express";
import { eq as eq10, and as and7 } from "drizzle-orm";
import multer3 from "multer";
import { nanoid as nanoid3 } from "nanoid";
import { z as z6 } from "zod";
var createSessionRequestSchema, router16, upload3, onboarding_default;
var init_onboarding = __esm({
  "server/routes/onboarding.ts"() {
    "use strict";
    init_db();
    init_schema();
    init_gemini_ai_service();
    init_object_storage_service();
    createSessionRequestSchema = z6.object({
      carrierId: z6.number().optional().nullable()
    });
    router16 = Router16();
    upload3 = multer3({
      storage: multer3.memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error("Invalid file type. Only JPEG, PNG, and PDF are allowed."));
        }
      }
    });
    router16.post("/sessions", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const validation = createSessionRequestSchema.safeParse(req.body);
        if (!validation.success) {
          return res.status(400).json({
            error: "Invalid request data",
            details: validation.error.errors
          });
        }
        const sessionId = nanoid3(16);
        const [session2] = await db.insert(driverOnboardingSessions).values({
          sessionId,
          dispatcherId: req.session.userId,
          carrierId: validation.data.carrierId || null,
          status: "uploading",
          structuredDraft: {},
          conversationHistory: []
        }).returning();
        console.log(`[Onboarding] Created session ${sessionId} by dispatcher #${req.session.userId}`);
        return res.status(201).json({
          sessionId: session2.sessionId,
          status: session2.status,
          createdAt: session2.createdAt
        });
      } catch (error) {
        console.error("[Onboarding] Error creating session:", error);
        return res.status(500).json({ error: "Failed to create onboarding session" });
      }
    });
    router16.get("/sessions/:sessionId", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const documents = await db.select().from(driverDocuments).where(eq10(driverDocuments.sessionId, session2.id));
        const documentsWithUrls = documents.map((doc) => {
          const fileUrl = getServerUrl(doc.storageKey);
          return {
            id: doc.id,
            documentType: doc.documentType,
            fileName: doc.fileName,
            fileSize: doc.fileSize,
            fileType: doc.mimeType,
            fileUrl,
            uploadedAt: doc.uploadedAt,
            verified: doc.verified
          };
        });
        return res.json({
          sessionId: session2.sessionId,
          status: session2.status,
          structuredDraft: session2.structuredDraft || {},
          conversationHistory: session2.conversationHistory || [],
          documents: documentsWithUrls,
          createdAt: session2.createdAt,
          updatedAt: session2.updatedAt
        });
      } catch (error) {
        console.error("[Onboarding] Error fetching session:", error);
        return res.status(500).json({ error: "Failed to fetch session" });
      }
    });
    router16.post("/sessions/:sessionId/upload", upload3.array("documents", 5), async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const files = req.files;
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No documents provided" });
        }
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "uploading") {
          return res.status(400).json({ error: "Session is not in uploading state" });
        }
        const uploadedDocuments = [];
        for (const file of files) {
          const documentType = req.body[`documentType_${file.originalname}`] || "cdl";
          const storageKey = `driver-onboarding/${sessionId}/${nanoid3(8)}_${file.originalname}`;
          try {
            await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);
            const [doc] = await db.insert(driverDocuments).values({
              sessionId: session2.id,
              documentType,
              storageKey,
              fileName: file.originalname,
              fileSize: file.size,
              mimeType: file.mimetype,
              verified: false
            }).returning();
            const fileUrl = getServerUrl(doc.storageKey);
            uploadedDocuments.push({
              id: doc.id,
              documentType: doc.documentType,
              fileName: doc.fileName,
              fileType: doc.mimeType,
              fileUrl,
              uploadedAt: doc.uploadedAt
            });
            console.log(`[Onboarding] Uploaded document ${file.originalname} for session ${sessionId}`);
          } catch (uploadError) {
            console.error(`[Onboarding] Failed to upload ${file.originalname}:`, uploadError);
          }
        }
        if (uploadedDocuments.length === 0) {
          return res.status(500).json({ error: "Failed to upload any documents" });
        }
        return res.status(201).json({
          message: `Successfully uploaded ${uploadedDocuments.length} document(s)`,
          documents: uploadedDocuments
        });
      } catch (error) {
        console.error("[Onboarding] Error uploading documents:", error);
        return res.status(500).json({ error: "Failed to upload documents" });
      }
    });
    router16.post("/sessions/:sessionId/analyze", async (req, res) => {
      const { sessionId } = req.params;
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const documents = await db.select().from(driverDocuments).where(eq10(driverDocuments.sessionId, session2.id));
        if (documents.length === 0) {
          return res.status(400).json({ error: "No documents uploaded yet" });
        }
        await db.update(driverOnboardingSessions).set({ status: "analyzing", updatedAt: /* @__PURE__ */ new Date() }).where(eq10(driverOnboardingSessions.id, session2.id));
        console.log(`[Onboarding] Analyzing ${documents.length} documents for session ${sessionId}`);
        const documentData = [];
        for (const doc of documents) {
          try {
            const buffer = await getObjectUrl(doc.storageKey);
            const base64 = buffer.toString("base64");
            documentData.push({
              base64Image: base64,
              mimeType: doc.mimeType || "image/jpeg",
              documentType: doc.documentType
            });
          } catch (error) {
            console.error(`[Onboarding] Failed to retrieve document ${doc.id}:`, error);
          }
        }
        if (documentData.length === 0) {
          await db.update(driverOnboardingSessions).set({ status: "uploading", updatedAt: /* @__PURE__ */ new Date() }).where(eq10(driverOnboardingSessions.id, session2.id));
          return res.status(500).json({ error: "Failed to retrieve documents for analysis" });
        }
        const gemini = getGeminiService();
        let hints = session2.structuredDraft || {};
        let isSupplementMode = false;
        let existingDriverData = null;
        if (session2.driverId) {
          isSupplementMode = true;
          const [driver] = await db.select().from(drivers).where(eq10(drivers.id, session2.driverId)).limit(1);
          if (driver) {
            existingDriverData = {
              firstName: driver.firstName,
              lastName: driver.lastName,
              email: driver.email,
              phone: driver.phone,
              licenseNumber: driver.licenseNumber,
              licenseState: driver.licenseState,
              licenseClass: driver.licenseClass,
              licenseExpiryDate: driver.licenseExpiry?.toISOString(),
              dateOfBirth: driver.dateOfBirth?.toISOString(),
              address: driver.address,
              city: driver.city,
              state: driver.state,
              zipCode: driver.zipCode,
              dotMedicalExpiry: driver.dotMedicalExpiry?.toISOString()
            };
            hints = { ...existingDriverData, ...hints };
          }
        }
        const analysis = await gemini.analyzeDriverDocuments(documentData, hints);
        const finalExtractedData = isSupplementMode && existingDriverData ? { ...existingDriverData, ...analysis.extractedData } : analysis.extractedData;
        const aiMessage = isSupplementMode ? "I've analyzed the supplemental documents and extracted updated information:" : "I've analyzed the documents and extracted the following information:";
        await db.update(driverOnboardingSessions).set({
          status: "confirming",
          structuredDraft: finalExtractedData,
          conversationHistory: [
            ...session2.conversationHistory || [],
            {
              role: "ai",
              message: aiMessage,
              timestamp: (/* @__PURE__ */ new Date()).toISOString(),
              data: {
                mode: isSupplementMode ? "supplement" : "create",
                extractedFields: Object.keys(analysis.extractedData).length,
                missingFields: analysis.missingFields.length,
                averageConfidence: Object.values(analysis.confidence).reduce((a, b) => a + b, 0) / Object.values(analysis.confidence).length
              }
            }
          ],
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq10(driverOnboardingSessions.id, session2.id));
        console.log(`[Onboarding] AI analysis complete for session ${sessionId} (${isSupplementMode ? "supplement" : "create"} mode)`);
        return res.json({
          message: isSupplementMode ? "Supplemental document analysis complete" : "Document analysis complete",
          mode: isSupplementMode ? "supplement" : "create",
          extractedData: analysis.extractedData,
          existingData: existingDriverData,
          mergedData: finalExtractedData,
          confidence: analysis.confidence,
          missingFields: analysis.missingFields,
          warnings: analysis.warnings
        });
      } catch (error) {
        console.error("[Onboarding] Error during analysis:", error);
        await db.update(driverOnboardingSessions).set({ status: "uploading", updatedAt: /* @__PURE__ */ new Date() }).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        );
        return res.status(500).json({
          error: "Failed to analyze documents",
          details: error.message
        });
      }
    });
    router16.patch("/sessions/:sessionId", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const updates = req.body;
        const validation = driverOnboardingDraftSchema.safeParse(updates);
        if (!validation.success) {
          return res.status(400).json({
            error: "Invalid data",
            details: validation.error.errors
          });
        }
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const mergedData = {
          ...session2.structuredDraft || {},
          ...updates
        };
        await db.update(driverOnboardingSessions).set({
          structuredDraft: mergedData,
          conversationHistory: [
            ...session2.conversationHistory || [],
            {
              role: "dispatcher",
              message: "Updated driver information",
              timestamp: (/* @__PURE__ */ new Date()).toISOString(),
              data: { updatedFields: Object.keys(updates) }
            }
          ],
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq10(driverOnboardingSessions.id, session2.id));
        console.log(`[Onboarding] Updated draft data for session ${sessionId}`);
        return res.json({
          message: "Draft data updated successfully",
          structuredDraft: mergedData
        });
      } catch (error) {
        console.error("[Onboarding] Error updating draft:", error);
        return res.status(500).json({ error: "Failed to update draft data" });
      }
    });
    router16.post("/sessions/:sessionId/confirm", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const { carrierId } = req.body;
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "confirming") {
          return res.status(400).json({ error: "Session must be in confirming state" });
        }
        const draft = session2.structuredDraft || {};
        if (!draft.firstName || !draft.lastName || !draft.licenseNumber) {
          return res.status(400).json({
            error: "Missing required fields",
            required: ["firstName", "lastName", "licenseNumber"]
          });
        }
        const [newDriver] = await db.insert(drivers).values({
          firstName: draft.firstName,
          lastName: draft.lastName,
          email: draft.email || null,
          phone: draft.phone || null,
          carrierId: carrierId || null,
          licenseNumber: draft.licenseNumber,
          licenseState: draft.licenseState || null,
          licenseClass: draft.licenseClass || null,
          licenseExpiry: draft.licenseExpiryDate ? new Date(draft.licenseExpiryDate) : null,
          dateOfBirth: draft.dateOfBirth ? new Date(draft.dateOfBirth) : null,
          address: draft.address || null,
          city: draft.city || null,
          state: draft.state || null,
          zipCode: draft.zipCode || null,
          dotMedicalExpiry: draft.dotMedicalExpiry ? new Date(draft.dotMedicalExpiry) : null,
          status: "active",
          totalTrips: 0,
          completedTrips: 0,
          rating: 5
        }).returning();
        await db.update(driverDocuments).set({ driverId: newDriver.id }).where(eq10(driverDocuments.sessionId, session2.id));
        await db.update(driverOnboardingSessions).set({
          status: "completed",
          createdDriverId: newDriver.id,
          conversationHistory: [
            ...session2.conversationHistory || [],
            {
              role: "system",
              message: `Driver profile created successfully: ${newDriver.firstName} ${newDriver.lastName}`,
              timestamp: (/* @__PURE__ */ new Date()).toISOString(),
              data: { driverId: newDriver.id }
            }
          ],
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq10(driverOnboardingSessions.id, session2.id));
        console.log(`[Onboarding] Created driver #${newDriver.id} from session ${sessionId}`);
        return res.status(201).json({
          message: "Driver profile created successfully",
          driver: {
            id: newDriver.id,
            firstName: newDriver.firstName,
            lastName: newDriver.lastName,
            email: newDriver.email,
            phone: newDriver.phone,
            licenseNumber: newDriver.licenseNumber,
            status: newDriver.status
          }
        });
      } catch (error) {
        console.error("[Onboarding] Error creating driver:", error);
        return res.status(500).json({
          error: "Failed to create driver profile",
          details: error.message
        });
      }
    });
    router16.get("/documents/:storageKey(*)", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const storageKey = decodeURIComponent(req.params.storageKey);
        const keyParts = storageKey.split("/");
        if (keyParts.length < 2 || keyParts[0] !== "driver-onboarding") {
          return res.status(403).json({ error: "Access denied" });
        }
        const sessionId = keyParts[1];
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Document not found" });
        }
        const buffer = await getObjectUrl(storageKey);
        const fileName = keyParts[keyParts.length - 1];
        let contentType = "application/octet-stream";
        if (fileName.endsWith(".pdf")) {
          contentType = "application/pdf";
        } else if (fileName.match(/\.(jpg|jpeg)$/i)) {
          contentType = "image/jpeg";
        } else if (fileName.endsWith(".png")) {
          contentType = "image/png";
        }
        res.setHeader("Content-Type", contentType);
        res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
        res.send(buffer);
      } catch (error) {
        console.error("[Onboarding] Error retrieving document:", error);
        return res.status(500).json({ error: "Failed to retrieve document" });
      }
    });
    router16.delete("/sessions/:sessionId", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const [session2] = await db.select().from(driverOnboardingSessions).where(
          and7(
            eq10(driverOnboardingSessions.sessionId, sessionId),
            eq10(driverOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const documents = await db.select().from(driverDocuments).where(eq10(driverDocuments.sessionId, session2.id));
        for (const doc of documents) {
          try {
            await deleteObject(doc.storageKey);
          } catch (error) {
            console.error(`[Onboarding] Failed to delete object ${doc.storageKey}:`, error);
          }
        }
        await db.delete(driverDocuments).where(eq10(driverDocuments.sessionId, session2.id));
        await db.update(driverOnboardingSessions).set({ status: "cancelled", updatedAt: /* @__PURE__ */ new Date() }).where(eq10(driverOnboardingSessions.id, session2.id));
        console.log(`[Onboarding] Cancelled session ${sessionId}`);
        return res.json({ message: "Session cancelled and cleaned up" });
      } catch (error) {
        console.error("[Onboarding] Error cancelling session:", error);
        return res.status(500).json({ error: "Failed to cancel session" });
      }
    });
    router16.post("/universal/upload-and-analyze", upload3.array("documents", 5), async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const files = req.files;
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No documents provided" });
        }
        console.log(`[Universal Onboarding] Received ${files.length} documents for classification`);
        const documentsForClassification = files.map((file) => ({
          base64Image: file.buffer.toString("base64"),
          mimeType: file.mimetype,
          fileName: file.originalname
        }));
        const geminiService2 = getGeminiService();
        const classification = await geminiService2.classifyDocuments(documentsForClassification);
        console.log(
          `[Universal Onboarding] Classification result: ${classification.documentType} (${classification.confidence}% confidence)`
        );
        console.log(`[Universal Onboarding] Reasoning: ${classification.reasoning}`);
        if (classification.documentType === "unknown" || classification.confidence < 40) {
          return res.status(400).json({
            error: "Unable to determine document type",
            classification: {
              type: classification.documentType,
              confidence: classification.confidence,
              reasoning: classification.reasoning,
              detectedDocuments: classification.detectedDocuments
            },
            message: "Please upload clearer images of driver license/CDL or vehicle registration/VIN documents"
          });
        }
        const sessionId = nanoid3(16);
        let session2;
        let sessionTable;
        let documentsTable;
        let storagePrefix;
        if (classification.documentType === "driver") {
          [session2] = await db.insert(driverOnboardingSessions).values({
            sessionId,
            dispatcherId: req.session.userId,
            carrierId: null,
            status: "analyzing",
            structuredDraft: {},
            conversationHistory: []
          }).returning();
          sessionTable = driverOnboardingSessions;
          documentsTable = driverDocuments;
          storagePrefix = "driver-onboarding";
          console.log(`[Universal Onboarding] Created driver onboarding session ${sessionId}`);
        } else {
          [session2] = await db.insert(vehicleOnboardingSessions).values({
            sessionId,
            dispatcherId: req.session.userId,
            carrierId: null,
            status: "analyzing",
            structuredDraft: {},
            conversationHistory: []
          }).returning();
          sessionTable = vehicleOnboardingSessions;
          documentsTable = vehicleDocuments;
          storagePrefix = "vehicle-onboarding";
          console.log(`[Universal Onboarding] Created vehicle onboarding session ${sessionId}`);
        }
        const uploadedDocuments = [];
        for (const file of files) {
          const storageKey = `${storagePrefix}/${sessionId}/${nanoid3(8)}_${file.originalname}`;
          try {
            await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);
            const [doc] = await db.insert(documentsTable).values({
              sessionId: session2.id,
              documentType: classification.detectedDocuments[0] || "unknown",
              storageKey,
              fileName: file.originalname,
              fileSize: file.size,
              mimeType: file.mimetype,
              verified: false
            }).returning();
            const fileUrl = getServerUrl(doc.storageKey);
            uploadedDocuments.push({
              id: doc.id,
              documentType: doc.documentType,
              fileName: doc.fileName,
              fileType: doc.mimeType,
              fileUrl,
              uploadedAt: doc.uploadedAt
            });
            console.log(`[Universal Onboarding] Uploaded ${file.originalname} for session ${sessionId}`);
          } catch (uploadError) {
            console.error(`[Universal Onboarding] Failed to upload ${file.originalname}:`, uploadError);
          }
        }
        if (uploadedDocuments.length === 0) {
          return res.status(500).json({ error: "Failed to upload any documents" });
        }
        let analysisResult;
        try {
          const documentsForAnalysis = await Promise.all(
            uploadedDocuments.map(async (doc) => {
              const file = files.find((f) => f.originalname === doc.fileName);
              if (!file) throw new Error(`File ${doc.fileName} not found`);
              return {
                base64Image: file.buffer.toString("base64"),
                mimeType: file.mimetype,
                documentType: doc.documentType
              };
            })
          );
          if (classification.documentType === "driver") {
            analysisResult = await geminiService2.analyzeDriverDocuments(documentsForAnalysis);
          } else {
            analysisResult = await geminiService2.analyzeVehicleDocuments(documentsForAnalysis);
          }
          await db.update(sessionTable).set({
            status: "confirming",
            structuredDraft: analysisResult.extractedData,
            updatedAt: /* @__PURE__ */ new Date()
          }).where(eq10(sessionTable.id, session2.id));
          console.log(`[Universal Onboarding] Analysis complete for session ${sessionId}`);
        } catch (analysisError) {
          console.error(`[Universal Onboarding] Analysis failed:`, analysisError);
          await db.update(sessionTable).set({ status: "error", updatedAt: /* @__PURE__ */ new Date() }).where(eq10(sessionTable.id, session2.id));
          return res.status(500).json({
            error: "Document analysis failed",
            details: analysisError.message,
            sessionId: session2.sessionId,
            documents: uploadedDocuments
          });
        }
        return res.status(201).json({
          sessionType: classification.documentType,
          sessionId: session2.sessionId,
          classification: {
            type: classification.documentType,
            confidence: classification.confidence,
            reasoning: classification.reasoning,
            detectedDocuments: classification.detectedDocuments
          },
          documents: uploadedDocuments,
          extractedData: analysisResult.extractedData,
          confidence: analysisResult.confidence,
          missingFields: analysisResult.missingFields,
          warnings: analysisResult.warnings
        });
      } catch (error) {
        console.error("[Universal Onboarding] Error:", error);
        return res.status(500).json({
          error: "Failed to process documents",
          details: error.message
        });
      }
    });
    onboarding_default = router16;
  }
});

// server/routes/vehicle-onboarding.ts
import { Router as Router17 } from "express";
import { eq as eq11, and as and8, desc as desc5 } from "drizzle-orm";
import multer4 from "multer";
import { nanoid as nanoid4 } from "nanoid";
import { z as z7 } from "zod";
var createSessionRequestSchema2, router17, upload4, vehicle_onboarding_default;
var init_vehicle_onboarding = __esm({
  "server/routes/vehicle-onboarding.ts"() {
    "use strict";
    init_db();
    init_schema();
    init_gemini_ai_service();
    init_object_storage_service();
    createSessionRequestSchema2 = z7.object({
      carrierId: z7.number().optional().nullable()
    });
    router17 = Router17();
    upload4 = multer4({
      storage: multer4.memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024
      },
      fileFilter: (req, file, cb) => {
        const allowedMimes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
        if (allowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error("Invalid file type. Only JPEG, PNG, and PDF are allowed."));
        }
      }
    });
    router17.post("/sessions", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const validation = createSessionRequestSchema2.safeParse(req.body);
        if (!validation.success) {
          return res.status(400).json({
            error: "Invalid request data",
            details: validation.error.errors
          });
        }
        const sessionId = nanoid4(16);
        const [session2] = await db.insert(vehicleOnboardingSessions).values({
          sessionId,
          dispatcherId: req.session.userId,
          carrierId: validation.data.carrierId || null,
          status: "uploading",
          structuredDraft: {},
          conversationHistory: []
        }).returning();
        console.log(`[Vehicle Onboarding] Created session ${sessionId} by dispatcher #${req.session.userId}`);
        return res.status(201).json({
          sessionId: session2.sessionId,
          status: session2.status,
          createdAt: session2.createdAt
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error creating session:", error);
        return res.status(500).json({ error: "Failed to create onboarding session" });
      }
    });
    router17.get("/sessions/:sessionId", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const [session2] = await db.select().from(vehicleOnboardingSessions).where(
          and8(
            eq11(vehicleOnboardingSessions.sessionId, sessionId),
            eq11(vehicleOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const documents = await db.select().from(vehicleDocuments).where(eq11(vehicleDocuments.sessionId, session2.id)).orderBy(desc5(vehicleDocuments.uploadedAt));
        const documentsWithUrls = documents.map((doc) => ({
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          fileType: doc.mimeType,
          fileUrl: getServerUrl(doc.storageKey),
          uploadedAt: doc.uploadedAt,
          verified: doc.verified
        }));
        return res.json({
          sessionId: session2.sessionId,
          status: session2.status,
          structuredDraft: session2.structuredDraft,
          documents: documentsWithUrls,
          createdAt: session2.createdAt,
          updatedAt: session2.updatedAt,
          createdVehicleId: session2.createdVehicleId,
          assignedDriverId: session2.assignedDriverId
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error fetching session:", error);
        return res.status(500).json({ error: "Failed to fetch session" });
      }
    });
    router17.post("/sessions/:sessionId/upload", upload4.array("documents", 5), async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const files = req.files;
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No documents provided" });
        }
        const [session2] = await db.select().from(vehicleOnboardingSessions).where(
          and8(
            eq11(vehicleOnboardingSessions.sessionId, sessionId),
            eq11(vehicleOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "uploading") {
          return res.status(400).json({ error: "Session is not in uploading state" });
        }
        const uploadedDocuments = [];
        for (const file of files) {
          const documentType = req.body[`documentType_${file.originalname}`] || "registration";
          const storageKey = `vehicle-onboarding/${sessionId}/${nanoid4(8)}_${file.originalname}`;
          try {
            await uploadToObjectStorage(storageKey, file.buffer, file.mimetype);
            const [doc] = await db.insert(vehicleDocuments).values({
              sessionId: session2.id,
              documentType,
              storageKey,
              fileName: file.originalname,
              fileSize: file.size,
              mimeType: file.mimetype,
              verified: false
            }).returning();
            const fileUrl = getServerUrl(doc.storageKey);
            uploadedDocuments.push({
              id: doc.id,
              documentType: doc.documentType,
              fileName: doc.fileName,
              fileType: doc.mimeType,
              fileUrl,
              uploadedAt: doc.uploadedAt
            });
            console.log(`[Vehicle Onboarding] Uploaded document ${file.originalname} for session ${sessionId}`);
          } catch (uploadError) {
            console.error(`[Vehicle Onboarding] Failed to upload ${file.originalname}:`, uploadError);
          }
        }
        if (uploadedDocuments.length === 0) {
          return res.status(500).json({ error: "Failed to upload any documents" });
        }
        return res.status(201).json({
          message: `Successfully uploaded ${uploadedDocuments.length} document(s)`,
          documents: uploadedDocuments
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error uploading documents:", error);
        return res.status(500).json({ error: "Failed to upload documents" });
      }
    });
    router17.post("/sessions/:sessionId/analyze", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const [session2] = await db.select().from(vehicleOnboardingSessions).where(
          and8(
            eq11(vehicleOnboardingSessions.sessionId, sessionId),
            eq11(vehicleOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        const documents = await db.select().from(vehicleDocuments).where(eq11(vehicleDocuments.sessionId, session2.id));
        if (documents.length === 0) {
          return res.status(400).json({ error: "No documents uploaded yet" });
        }
        await db.update(vehicleOnboardingSessions).set({ status: "analyzing", updatedAt: /* @__PURE__ */ new Date() }).where(eq11(vehicleOnboardingSessions.id, session2.id));
        console.log(`[Vehicle Onboarding] Analyzing ${documents.length} documents for session ${sessionId}`);
        const documentData = [];
        for (const doc of documents) {
          try {
            const buffer = await getObjectUrl(doc.storageKey);
            const base64 = buffer.toString("base64");
            documentData.push({
              base64Image: base64,
              mimeType: doc.mimeType || "image/jpeg",
              documentType: doc.documentType
            });
          } catch (error) {
            console.error(`[Vehicle Onboarding] Failed to retrieve document ${doc.id}:`, error);
          }
        }
        if (documentData.length === 0) {
          await db.update(vehicleOnboardingSessions).set({ status: "uploading", updatedAt: /* @__PURE__ */ new Date() }).where(eq11(vehicleOnboardingSessions.id, session2.id));
          return res.status(500).json({ error: "Failed to retrieve documents for analysis" });
        }
        const gemini = getGeminiService();
        const hints = session2.structuredDraft || {};
        const analysisResult = await gemini.analyzeVehicleDocuments(documentData, hints);
        await db.update(vehicleOnboardingSessions).set({
          status: "confirming",
          structuredDraft: analysisResult.extractedData,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq11(vehicleOnboardingSessions.id, session2.id));
        console.log(`[Vehicle Onboarding] Analysis complete for session ${sessionId}`);
        return res.json({
          sessionId: session2.sessionId,
          status: "confirming",
          extractedData: analysisResult.extractedData,
          confidence: analysisResult.confidence,
          missingFields: analysisResult.missingFields,
          warnings: analysisResult.warnings
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error analyzing documents:", error);
        try {
          await db.update(vehicleOnboardingSessions).set({ status: "uploading", updatedAt: /* @__PURE__ */ new Date() }).where(eq11(vehicleOnboardingSessions.sessionId, req.params.sessionId));
        } catch (e) {
          console.error("[Vehicle Onboarding] Failed to reset session status:", e);
        }
        return res.status(500).json({
          error: "Failed to analyze documents",
          details: error.message
        });
      }
    });
    router17.patch("/sessions/:sessionId", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const [session2] = await db.select().from(vehicleOnboardingSessions).where(
          and8(
            eq11(vehicleOnboardingSessions.sessionId, sessionId),
            eq11(vehicleOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "confirming") {
          return res.status(400).json({ error: "Session is not in confirming state" });
        }
        const currentDraft = session2.structuredDraft || {};
        const updatedDraft = { ...currentDraft, ...req.body };
        await db.update(vehicleOnboardingSessions).set({
          structuredDraft: updatedDraft,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq11(vehicleOnboardingSessions.id, session2.id));
        console.log(`[Vehicle Onboarding] Updated session ${sessionId} with manual corrections`);
        return res.json({
          message: "Session updated successfully",
          structuredDraft: updatedDraft
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error updating session:", error);
        return res.status(500).json({ error: "Failed to update session" });
      }
    });
    router17.post("/sessions/:sessionId/confirm", async (req, res) => {
      try {
        if (!req.session?.userId) {
          return res.status(401).json({ error: "Authentication required" });
        }
        const { sessionId } = req.params;
        const { assignedDriverId } = req.body;
        const [session2] = await db.select().from(vehicleOnboardingSessions).where(
          and8(
            eq11(vehicleOnboardingSessions.sessionId, sessionId),
            eq11(vehicleOnboardingSessions.dispatcherId, req.session.userId)
          )
        ).limit(1);
        if (!session2) {
          return res.status(404).json({ error: "Session not found" });
        }
        if (session2.status !== "confirming") {
          return res.status(400).json({ error: "Session is not in confirming state" });
        }
        const draft = session2.structuredDraft;
        console.log(`[Vehicle Onboarding] Confirming session ${sessionId}`);
        console.log(`[Vehicle Onboarding] Draft data:`, draft);
        if (!draft || !draft.vin) {
          console.log(`[Vehicle Onboarding] Missing VIN in draft`);
          return res.status(400).json({ error: "VIN is required to create vehicle" });
        }
        const validation = vehicleOnboardingDraftSchema.safeParse(draft);
        if (!validation.success) {
          console.log(`[Vehicle Onboarding] Validation failed:`, validation.error.errors);
          return res.status(400).json({
            error: "Invalid vehicle data",
            details: validation.error.errors
          });
        }
        console.log(`[Vehicle Onboarding] Creating vehicle with VIN: ${draft.vin}`);
        const [newVehicle] = await db.insert(vehicles).values({
          carrierId: session2.carrierId || null,
          vin: draft.vin,
          company: draft.make && draft.model ? `${draft.make} ${draft.model}` : "Unknown",
          makeModel: draft.make && draft.model ? `${draft.make} ${draft.model}` : null,
          year: draft.year || null,
          vehicleType: draft.vehicleType || "cargo_van",
          payloadLbs: draft.payloadLbs || null,
          status: "available",
          lat: 0,
          lng: 0,
          location: null
        }).returning();
        console.log(`[Vehicle Onboarding] \u2713 Created vehicle #${newVehicle.id} (${draft.make} ${draft.model})`);
        await db.update(vehicleOnboardingSessions).set({
          status: "completed",
          createdVehicleId: newVehicle.id,
          assignedDriverId: assignedDriverId || null,
          updatedAt: /* @__PURE__ */ new Date()
        }).where(eq11(vehicleOnboardingSessions.id, session2.id));
        if (assignedDriverId) {
          const [driver] = await db.select().from(drivers).where(eq11(drivers.id, assignedDriverId)).limit(1);
          if (driver) {
            await db.update(drivers).set({
              currentVehicleId: newVehicle.id,
              updatedAt: /* @__PURE__ */ new Date()
            }).where(eq11(drivers.id, assignedDriverId));
            console.log(`[Vehicle Onboarding] Assigned vehicle #${newVehicle.id} to driver #${assignedDriverId}`);
          }
        }
        await db.update(vehicleDocuments).set({ vehicleId: newVehicle.id }).where(eq11(vehicleDocuments.sessionId, session2.id));
        console.log(`[Vehicle Onboarding] Created vehicle #${newVehicle.id} from session ${sessionId}`);
        return res.status(201).json({
          message: "Vehicle created successfully",
          vehicleId: newVehicle.id,
          vehicle: newVehicle,
          assignedDriver: assignedDriverId || null
        });
      } catch (error) {
        console.error("[Vehicle Onboarding] Error confirming session:", error);
        return res.status(500).json({
          error: "Failed to create vehicle",
          details: error.message
        });
      }
    });
    vehicle_onboarding_default = router17;
  }
});

// server/jsonrpc/brokerage.ts
import { eq as eq12, desc as desc6 } from "drizzle-orm";
async function postLoad(params) {
  const {
    pickUpAt,
    pickUpAtGeo,
    ASAP,
    pickUpDate,
    deliverTo,
    deliverToGeo,
    direct,
    deliveryDate,
    pieces,
    weight,
    hazardous,
    stackable,
    dockLevel,
    vehicleType,
    pays,
    note,
    company,
    email,
    phone
  } = params;
  if (!pickUpAt || typeof ASAP !== "boolean" || !deliverTo || typeof direct !== "boolean" || typeof hazardous !== "boolean" || typeof stackable !== "boolean" || typeof dockLevel !== "boolean" || !vehicleType || !company || !email || !phone) {
    throw new Error("Missing required parameters");
  }
  const [load] = await db.insert(loads).values({
    pickUpAt,
    pickUpAtGeo,
    asap: ASAP,
    pickUpDate: pickUpDate ? new Date(pickUpDate) : null,
    deliverTo,
    deliverToGeo,
    direct,
    deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
    pieces: pieces || 0,
    weight: weight || 0,
    hazardous,
    stackable,
    dockLevel,
    vehicleType,
    pays,
    notes: note,
    company,
    email,
    phone
  }).returning();
  return load.id;
}
async function getLoad(params) {
  const { id } = params;
  if (!id) {
    throw new Error("Load ID is required");
  }
  const [load] = await db.select().from(loads).where(eq12(loads.id, id));
  if (!load) {
    throw new Error("Load not found");
  }
  const bids2 = await db.select().from(loadBids).where(eq12(loadBids.loadId, id)).orderBy(desc6(loadBids.createdAt));
  return {
    id: load.id,
    pickUpAt: load.pickUpAt,
    deliverTo: load.deliverTo,
    contactName: load.company,
    contactPhone: load.phone,
    contactEmail: load.email,
    pickUpDate: load.pickUpDate?.toISOString(),
    deliveryDate: load.deliveryDate?.toISOString(),
    notes: load.notes,
    miles: load.miles,
    weight: load.weight,
    pieces: load.pieces,
    stackable: load.stackable,
    hazardous: load.hazardous,
    fastLoad: load.fastLoad,
    dockLevel: load.dockLevel,
    dims: load.dims || [0, 0, 0],
    suggestedTruck: load.suggestedTruck || load.vehicleType,
    bids: bids2.map((bid) => ({
      id: bid.id,
      brokerPrice: bid.brokerPrice,
      createdAt: bid.createdAt.toISOString()
    })),
    pickUpAtGeo: load.pickUpAtGeo || null,
    deliverToGeo: load.deliverToGeo || null
  };
}
async function getOrder(params) {
  const { id } = params;
  if (!id) {
    throw new Error("Order ID is required");
  }
  const [order] = await db.select().from(orders).where(eq12(orders.id, id));
  if (!order) {
    throw new Error("Order not found");
  }
  let vehicleInfo = null;
  if (order.assignedVehicleId) {
    const [vehicle] = await db.select().from(vehicles).where(eq12(vehicles.id, order.assignedVehicleId));
    if (vehicle) {
      const status = vehicle.status || "out_of_service";
      vehicleInfo = {
        id: vehicle.id,
        type: vehicle.vehicleType,
        payload: vehicle.payloadLbs,
        size: vehicle.size ? vehicle.size.split("x").map(Number) : null,
        door: null,
        equipment: null,
        dock: "None",
        status: status === "available" ? 0 : status === "in_service" ? 1 : 2,
        make: vehicle.makeModel?.split(" ")[0] || "",
        model: vehicle.makeModel?.split(" ").slice(1).join(" ") || "",
        year: vehicle.year || null,
        statusName: status.toUpperCase().replace("_", " ")
      };
    }
  }
  const locations = await db.select().from(orderLocations).where(eq12(orderLocations.orderId, order.id)).orderBy(desc6(orderLocations.createdAt)).limit(10);
  return {
    id: order.id,
    status: order.status,
    pickUpAt: order.pickupAddress,
    deliverTo: order.deliveryAddress,
    vehicle: vehicleInfo,
    locations: locations.map((loc) => ({
      id: loc.id,
      lat: loc.lat,
      lng: loc.lng,
      accuracy: loc.accuracy,
      speed: loc.speed,
      zip: loc.zip,
      state: loc.state,
      city: loc.city,
      createdAt: loc.createdAt.toISOString()
    })),
    pickUpAtGeo: [order.pickupLat, order.pickupLng],
    deliverToGeo: [order.deliveryLat, order.deliveryLng],
    statusName: order.status.toUpperCase().replace("_", " "),
    shippingId: order.orderNumber,
    companyName: order.carrierCompany,
    eta: order.eta,
    left: order.distanceLeftMiles,
    heading: order.currentHeading
  };
}
async function getVehicles() {
  const vehiclesList = await db.select().from(vehicles).where(eq12(vehicles.status, "in_service")).limit(100);
  return vehiclesList.map((vehicle) => ({
    id: vehicle.id,
    type: vehicle.vehicleType,
    size: vehicle.size ? vehicle.size.split("x").map(Number) : null,
    door: null,
    equipment: [],
    dock: "None",
    status: 1,
    // IN SERVICE
    payload: vehicle.payloadLbs,
    availableCity: vehicle.location,
    availableDate: vehicle.availableDate?.toISOString() || null,
    make: vehicle.makeModel?.split(" ")[0] || "",
    model: vehicle.makeModel?.split(" ").slice(1).join(" ") || "",
    year: vehicle.year || null,
    locationGeo: [vehicle.lat, vehicle.lng],
    availableGeo: [vehicle.lat, vehicle.lng],
    statusName: "IN SERVICE",
    vin: vehicle.vin
  }));
}
async function handleJSONRPC(req, res) {
  try {
    const request = req.body;
    if (request.jsonrpc !== "2.0") {
      return res.json({
        jsonrpc: "2.0",
        error: {
          code: ERRORS.INVALID_REQUEST,
          message: "Invalid JSONRPC version"
        },
        id: request.id || null
      });
    }
    let result;
    switch (request.method) {
      case "postLoad":
        result = await postLoad(request.params);
        break;
      case "getLoad":
        result = await getLoad(request.params);
        break;
      case "getOrder":
        result = await getOrder(request.params);
        break;
      case "getVehicles":
        result = await getVehicles();
        break;
      default:
        return res.json({
          jsonrpc: "2.0",
          error: {
            code: ERRORS.METHOD_NOT_FOUND,
            message: `Method '${request.method}' not found`
          },
          id: request.id
        });
    }
    const response = {
      jsonrpc: "2.0",
      result,
      id: request.id
    };
    res.json(response);
  } catch (error) {
    console.error("JSONRPC Error:", error);
    res.json({
      jsonrpc: "2.0",
      error: {
        code: ERRORS.INTERNAL_ERROR,
        message: error.message || "Internal server error"
      },
      id: req.body?.id || null
    });
  }
}
var ERRORS;
var init_brokerage = __esm({
  "server/jsonrpc/brokerage.ts"() {
    "use strict";
    init_db();
    init_schema();
    ERRORS = {
      PARSE_ERROR: -32700,
      INVALID_REQUEST: -32600,
      METHOD_NOT_FOUND: -32601,
      INVALID_PARAMS: -32602,
      INTERNAL_ERROR: -32603
    };
  }
});

// server/routes.ts
import { createServer } from "http";
async function registerRoutes(app2) {
  app2.use("/api/auth", auth_default);
  app2.use("/api/orders", orders_default);
  app2.use("/api/offers", offers_default);
  app2.use("/api/bids", bids_default);
  app2.use("/api/carriers", carriers_default);
  app2.use("/api/vehicles", vehicles_default);
  app2.use("/api/users", users_default);
  app2.use("/api/driver", driver_default);
  app2.use("/api/drivers", drivers_default);
  app2.use("/api/v1", mobile_driver_default);
  app2.use("/api/agent", agent_default);
  app2.use("/api/events", events_default);
  app2.use("/api/tracking", tracking_default);
  app2.use("/api/gmail", gmail_default);
  app2.use("/api/dispatch-settings", dispatch_settings_default);
  app2.use("/api/onboarding", onboarding_default);
  app2.use("/api/vehicle-onboarding", vehicle_onboarding_default);
  app2.post("/jsonrpc/brokerage", handleJSONRPC);
  const httpServer = createServer(app2);
  return httpServer;
}
var init_routes = __esm({
  "server/routes.ts"() {
    "use strict";
    init_auth2();
    init_orders();
    init_offers();
    init_bids();
    init_carriers();
    init_vehicles();
    init_users();
    init_driver();
    init_drivers();
    init_mobile_driver();
    init_agent();
    init_events();
    init_tracking();
    init_gmail();
    init_dispatch_settings();
    init_onboarding();
    init_vehicle_onboarding();
    init_brokerage();
  }
});

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default;
var init_vite_config = __esm({
  async "vite.config.ts"() {
    "use strict";
    vite_config_default = defineConfig({
      plugins: [
        react(),
        runtimeErrorOverlay(),
        ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
          await import("@replit/vite-plugin-cartographer").then(
            (m) => m.cartographer()
          ),
          await import("@replit/vite-plugin-dev-banner").then(
            (m) => m.devBanner()
          )
        ] : []
      ],
      resolve: {
        alias: {
          "@": path.resolve(import.meta.dirname, "client", "src"),
          "@shared": path.resolve(import.meta.dirname, "shared"),
          "@assets": path.resolve(import.meta.dirname, "attached_assets")
        }
      },
      root: path.resolve(import.meta.dirname, "client"),
      build: {
        outDir: path.resolve(import.meta.dirname, "dist/public"),
        emptyOutDir: true
      },
      server: {
        fs: {
          strict: true,
          deny: ["**/.*"]
        }
      }
    });
  }
});

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { nanoid as nanoid5 } from "nanoid";
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid5()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}
var viteLogger;
var init_vite = __esm({
  async "server/vite.ts"() {
    "use strict";
    await init_vite_config();
    viteLogger = createLogger();
  }
});

// server/websocket.ts
import { WebSocketServer, WebSocket } from "ws";
function broadcastEventImpl(event) {
  if (!wss) {
    console.warn("WebSocket server not initialized");
    return;
  }
  const message = JSON.stringify({
    type: "event",
    event
  });
  let sentCount = 0;
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
      sentCount++;
    }
  });
  console.log(`Broadcasted event ${event.type} to ${sentCount} clients`);
}
function initWebSocketServer(server) {
  wss = new WebSocketServer({ server, path: "/ws" });
  setBroadcastEvent(broadcastEventImpl);
  console.log("WebSocket server initialized on /ws");
  wss.on("connection", (ws2) => {
    console.log("New WebSocket connection");
    ws2.isAlive = true;
    clients.add(ws2);
    ws2.on("pong", () => {
      ws2.isAlive = true;
    });
    ws2.on("message", (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === "auth" && data.userId) {
          ws2.userId = data.userId;
          console.log(`WebSocket authenticated for user ${data.userId}`);
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    });
    ws2.on("close", () => {
      console.log("WebSocket connection closed");
      clients.delete(ws2);
    });
    ws2.on("error", (error) => {
      console.error("WebSocket error:", error);
      clients.delete(ws2);
    });
  });
  const heartbeatInterval = setInterval(() => {
    clients.forEach((ws2) => {
      if (ws2.isAlive === false) {
        clients.delete(ws2);
        return ws2.terminate();
      }
      ws2.isAlive = false;
      ws2.ping();
    });
  }, 3e4);
  wss.on("close", () => {
    clearInterval(heartbeatInterval);
  });
  return wss;
}
var wss, clients;
var init_websocket = __esm({
  "server/websocket.ts"() {
    "use strict";
    init_websocket_utils();
    wss = null;
    clients = /* @__PURE__ */ new Set();
  }
});

// server/services/email-regex-parser.ts
function parseEmailWithRegex(email) {
  try {
    const { subject, body, from } = email;
    const subjectPattern = /^(.+?)\s+from\s+([^,]+),\s*([A-Z]{2})\s+to\s+([^,]+),\s*([A-Z]{2})\s*-\s*(.+?)\s*:\s*(\d+)\s*miles,\s*(\d+)\s*lbs\.\s*-\s*Posted by\s+(.+?)\s*\(([^\)]+)\)/i;
    const match = subject.match(subjectPattern);
    if (!match) {
      return null;
    }
    const [
      ,
      truckType,
      pickupCity,
      pickupState,
      deliveryCity,
      deliveryState,
      description,
      miles,
      weight,
      brokerCompany,
      brokerEmail
    ] = match;
    let brokerName;
    const brokerNamePattern = /(?:Broker\s+Name|Contact\s+Name)[\s:]+(.+?)(?=Broker\s+(?:Company|Phone)|Email:|Posted:|Load\s+Type:|$)/i;
    const brokerNameMatch = body.match(brokerNamePattern);
    if (brokerNameMatch) {
      brokerName = brokerNameMatch[1].trim();
    }
    let brokerPhone;
    const phonePattern = /(?:Broker\s+Phone|Phone|CALL|TEXT|TEL)[\s:]*(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/i;
    const phoneMatch = body.match(phonePattern);
    if (phoneMatch) {
      const cleanPhone = phoneMatch[1].replace(/[^\d]/g, "");
      if (cleanPhone.length === 10) {
        brokerPhone = `${cleanPhone.slice(0, 3)}.${cleanPhone.slice(3, 6)}.${cleanPhone.slice(6)}`;
      }
    }
    let price;
    const pricePattern = /(?:Posted\s+Amount|Price)[\s:]*\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i;
    const priceMatch = body.match(pricePattern);
    if (priceMatch) {
      price = parseFloat(priceMatch[1].replace(/,/g, ""));
    }
    let dimensions;
    let dimensionsLengthIn;
    let dimensionsWidthIn;
    let dimensionsHeightIn;
    const dimensionsPattern = /Dimensions[\s:]*(\d+)[LlxX\s]+(\d+)[WwxX\s]+(\d+)[Hh]?/i;
    const dimensionsMatch = body.match(dimensionsPattern);
    if (dimensionsMatch) {
      dimensionsLengthIn = parseInt(dimensionsMatch[1], 10);
      dimensionsWidthIn = parseInt(dimensionsMatch[2], 10);
      dimensionsHeightIn = parseInt(dimensionsMatch[3], 10);
      dimensions = `${dimensionsLengthIn}L x ${dimensionsWidthIn}W x ${dimensionsHeightIn}H`;
    }
    let palletCount;
    const palletPattern = /(\d+)\s*(?:pallet|plt|skid)s?/i;
    const palletMatch = body.match(palletPattern);
    if (palletMatch) {
      palletCount = parseInt(palletMatch[1], 10);
    }
    let piecesCount;
    const piecesPattern = /Pieces[\s:]*(\d+)/i;
    const piecesMatch = body.match(piecesPattern);
    if (piecesMatch) {
      piecesCount = parseInt(piecesMatch[1], 10);
    }
    let loadType;
    const loadTypePattern = /Load\s+Type[\s:]*(.+?)(?=Vehicle\s+required|Pieces:|Weight:|Dimensions:|Stackable:|Hazmat:|Dock\s+Level:|Posted:|Expires:|$)/i;
    const loadTypeMatch = body.match(loadTypePattern);
    if (loadTypeMatch) {
      loadType = loadTypeMatch[1].trim();
    }
    let vehicleRequired;
    const vehiclePattern = /Vehicle\s+required[\s:]*(.+?)(?=Pieces:|Weight:|Dimensions:|Stackable:|Hazmat:|Dock\s+Level:|Posted:|Expires:|Load\s+Type:|$)/i;
    const vehicleMatch = body.match(vehiclePattern);
    if (vehicleMatch) {
      vehicleRequired = vehicleMatch[1].trim();
    }
    let isHazmat = false;
    const hazmatPattern = /Hazmat[\s:]*(.+?)(?=Dock\s+Level:|Stackable:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const hazmatMatch = body.match(hazmatPattern);
    if (hazmatMatch) {
      isHazmat = hazmatMatch[1].trim().toLowerCase() === "yes";
    }
    let requiresDockLevel = false;
    const dockPattern = /Dock\s+Level[\s:]*(.+?)(?=Hazmat:|Stackable:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const dockMatch = body.match(dockPattern);
    if (dockMatch) {
      requiresDockLevel = dockMatch[1].trim().toLowerCase() === "yes";
    }
    let isStackable = false;
    const stackablePattern = /Stackable[\s:]*(.+?)(?=Hazmat:|Dock\s+Level:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const stackableMatch = body.match(stackablePattern);
    if (stackableMatch) {
      isStackable = stackableMatch[1].trim().toLowerCase() === "yes";
    }
    let isCsaFastLoad = false;
    const csaPattern = /CSA\/Fast\s+Load[\s:]*(.+?)(?=Hazmat:|Dock\s+Level:|Stackable:|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const csaMatch = body.match(csaPattern);
    if (csaMatch) {
      isCsaFastLoad = csaMatch[1].trim().toLowerCase() === "yes";
    }
    let postedAt;
    let expiresAt;
    const postedPattern = /Posted[\s:]*(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})/i;
    const postedMatch = body.match(postedPattern);
    if (postedMatch) {
      const [, month, day, year, hour, minute] = postedMatch;
      const fullYear = year.length === 2 ? `20${year}` : year;
      postedAt = `${fullYear}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${hour.padStart(2, "0")}:${minute}:00`;
    }
    const expiresPattern = /Expires[\s:]*(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})/i;
    const expiresMatch = body.match(expiresPattern);
    if (expiresMatch) {
      const [, month, day, year, hour, minute] = expiresMatch;
      const fullYear = year.length === 2 ? `20${year}` : year;
      expiresAt = `${fullYear}-${month.padStart(2, "0")}-${day.padStart(2, "0")} ${hour.padStart(2, "0")}:${minute}:00`;
    }
    let pickupDate;
    let deliveryDate;
    const datePattern = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/g;
    const dates = Array.from(body.matchAll(datePattern));
    if (dates.length > 2) {
      const [, month1, day1, year1] = dates[2];
      const fullYear1 = year1.length === 2 ? `20${year1}` : year1;
      pickupDate = `${fullYear1}-${month1.padStart(2, "0")}-${day1.padStart(2, "0")}`;
      if (dates.length > 3) {
        const [, month2, day2, year2] = dates[3];
        const fullYear2 = year2.length === 2 ? `20${year2}` : year2;
        deliveryDate = `${fullYear2}-${month2.padStart(2, "0")}-${day2.padStart(2, "0")}`;
      }
    }
    const parsed = {
      pickUpAt: `${pickupCity}, ${pickupState}`,
      pickUpCity: pickupCity.trim(),
      pickUpState: pickupState.trim(),
      deliverTo: `${deliveryCity}, ${deliveryState}`,
      deliverCity: deliveryCity.trim(),
      deliverState: deliveryState.trim(),
      cargoType: truckType.trim(),
      weight: parseInt(weight, 10),
      distance: parseInt(miles, 10),
      // Distance extracted from subject line
      price,
      dimensions,
      dimensionsLengthIn,
      dimensionsWidthIn,
      dimensionsHeightIn,
      palletCount,
      piecesCount,
      pickupDate,
      deliveryDate,
      postedAt,
      expiresAt,
      loadType,
      vehicleRequired,
      isHazmat,
      requiresDockLevel,
      isStackable,
      isCsaFastLoad,
      brokerCompany: brokerCompany.trim(),
      brokerEmail: brokerEmail.trim().toLowerCase(),
      brokerPhone,
      brokerName: brokerName || brokerCompany.trim(),
      status: "pending"
    };
    return parsed;
  } catch (error) {
    console.error("[Regex Parser] Error parsing email:", error);
    return null;
  }
}
var init_email_regex_parser = __esm({
  "server/services/email-regex-parser.ts"() {
    "use strict";
  }
});

// server/services/geocoding-service.ts
import axios4 from "axios";
async function geocodeCityState(city, state) {
  if (!city || !state) {
    return null;
  }
  const normalizedCity = city.trim();
  const normalizedState = state.trim().toUpperCase();
  const cacheKey = `${normalizedCity}, ${normalizedState}`;
  if (cacheKey in geocodeCache) {
    return geocodeCache[cacheKey];
  }
  const apiKey2 = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey2) {
    console.error("[Geocoding] GOOGLE_MAPS_API_KEY not found in environment variables");
    geocodeCache[cacheKey] = null;
    return null;
  }
  try {
    const address = `${normalizedCity}, ${normalizedState}, USA`;
    const url = `https://maps.googleapis.com/maps/api/geocode/json`;
    console.log(`[Geocoding] Geocoding: ${address}`);
    const response = await axios4.get(url, {
      params: {
        address,
        key: apiKey2
      },
      timeout: 5e3
    });
    if (response.data.status === "OK" && response.data.results.length > 0) {
      const result = response.data.results[0];
      const location = result.geometry.location;
      const geocodeResult = {
        lat: location.lat,
        lng: location.lng,
        formattedAddress: result.formatted_address
      };
      console.log(`[Geocoding] \u2713 Success: ${address} \u2192 (${location.lat}, ${location.lng})`);
      geocodeCache[cacheKey] = geocodeResult;
      return geocodeResult;
    } else {
      console.warn(`[Geocoding] Failed to geocode ${address}: ${response.data.status}`);
      geocodeCache[cacheKey] = null;
      return null;
    }
  } catch (error) {
    console.error(`[Geocoding] Error geocoding ${cacheKey}:`, error);
    geocodeCache[cacheKey] = null;
    return null;
  }
}
var geocodeCache;
var init_geocoding_service = __esm({
  "server/services/geocoding-service.ts"() {
    "use strict";
    geocodeCache = {};
  }
});

// server/services/email-monitor.ts
var email_monitor_exports = {};
__export(email_monitor_exports, {
  isEmailMonitoringActive: () => isEmailMonitoringActive,
  startEmailMonitoring: () => startEmailMonitoring,
  stopEmailMonitoring: () => stopEmailMonitoring
});
import { eq as eq13 } from "drizzle-orm";
async function startEmailMonitoring(intervalMs = 6e4) {
  if (isMonitoring) {
    console.log("[Email Monitor] Already monitoring");
    return;
  }
  isMonitoring = true;
  console.log(`[Email Monitor] Starting email monitoring (checking every ${intervalMs / 1e3}s)`);
  const checkEmails = async () => {
    try {
      console.log("[Email Monitor] Checking for new emails...");
      const userId = 1;
      const emails = await getUnreadEmails(userId, 5);
      if (emails.length === 0) {
        console.log("[Email Monitor] No new emails");
        return;
      }
      console.log(`[Email Monitor] Found ${emails.length} unread emails`);
      for (const email of emails) {
        try {
          console.log(`[Email Monitor] Processing: ${email.subject}`);
          let offerData = parseEmailWithRegex(email);
          let parseMethod = "regex";
          if (!offerData) {
            console.log(`[Email Monitor] Regex parser failed, trying Gemini AI...`);
            offerData = await parseEmailToOffer(email);
            parseMethod = "gemini";
          } else {
            console.log(`[Email Monitor] \u2713 Parsed with regex`);
          }
          if (!offerData) {
            console.log(`[Email Monitor] Could not parse email with any method, skipping`);
            continue;
          }
          console.log(`[Email Monitor] \u2713 Successfully parsed with ${parseMethod}`);
          const existing = await db.select().from(offers).where(eq13(offers.gmailMessageId, email.id)).limit(1);
          if (existing.length > 0) {
            console.log(`[Email Monitor] Email ${email.id} already processed as offer #${existing[0].id}, skipping`);
            continue;
          }
          let brokerId = void 0;
          if (offerData.brokerEmail) {
            let broker = await storage.getBrokerByEmail(offerData.brokerEmail);
            if (!broker) {
              const brokerData = {
                email: offerData.brokerEmail?.substring(0, 150) || null,
                name: offerData.brokerName?.substring(0, 300) || null,
                phone: offerData.brokerPhone?.substring(0, 30) || null,
                company: offerData.brokerCompany?.substring(0, 300) || null
              };
              broker = await storage.createBroker(brokerData);
              console.log(`[Email Monitor] Created new broker #${broker.id}: ${broker.email}`);
            } else {
              const updates = {};
              if (offerData.brokerName && !broker.name) updates.name = offerData.brokerName;
              if (offerData.brokerPhone && !broker.phone) updates.phone = offerData.brokerPhone;
              if (offerData.brokerCompany && !broker.company) updates.company = offerData.brokerCompany;
              if (Object.keys(updates).length > 0) {
                const updated = await storage.updateBroker(broker.id, updates);
                if (updated) {
                  broker = updated;
                  console.log(`[Email Monitor] Updated broker #${broker.id} with new info`);
                }
              }
            }
            brokerId = broker.id;
          }
          const realPrice = offerData.price ?? null;
          const pickupGeocode = await geocodeCityState(offerData.pickUpCity, offerData.pickUpState);
          const deliveryGeocode = await geocodeCityState(offerData.deliverCity, offerData.deliverState);
          const [newOffer] = await db.insert(offers).values({
            userId: 1,
            gmailMessageId: email.id,
            // Track Gmail message ID for deduplication
            brokerId,
            // Link to broker
            pickupAddress: offerData.pickUpAt,
            pickupCity: offerData.pickUpCity,
            pickupState: offerData.pickUpState,
            pickupLat: pickupGeocode?.lat || null,
            pickupLng: pickupGeocode?.lng || null,
            pickupContactName: offerData.pickUpContactName,
            pickupContactPhone: offerData.pickUpContactPhone,
            pickupZipCode: offerData.pickUpZip,
            pickupDate: offerData.pickupDate ? new Date(offerData.pickupDate) : null,
            deliveryAddress: offerData.deliverTo,
            deliveryCity: offerData.deliverCity,
            deliveryState: offerData.deliverState,
            deliveryLat: deliveryGeocode?.lat || null,
            deliveryLng: deliveryGeocode?.lng || null,
            deliveryContactName: offerData.deliverContactName,
            deliveryContactPhone: offerData.deliverContactPhone,
            deliveryZipCode: offerData.deliverZip,
            deliveryDate: offerData.deliveryDate ? new Date(offerData.deliveryDate) : null,
            cargoDescription: offerData.cargoType,
            cargoWeight: offerData.weight,
            cargoDimensions: offerData.dimensions,
            dimensionsLengthIn: offerData.dimensionsLengthIn,
            dimensionsWidthIn: offerData.dimensionsWidthIn,
            dimensionsHeightIn: offerData.dimensionsHeightIn,
            palletCount: offerData.palletCount,
            piecesCount: offerData.piecesCount,
            distanceMiles: offerData.distance || null,
            // Save extracted distance from email
            loadType: offerData.loadType?.substring(0, 100) || null,
            // Truncate to fit database constraint
            vehicleRequired: offerData.vehicleRequired?.substring(0, 100) || null,
            // Truncate to fit database constraint
            isHazmat: offerData.isHazmat || false,
            requiresDockLevel: offerData.requiresDockLevel || false,
            isStackable: offerData.isStackable || false,
            isCsaFastLoad: offerData.isCsaFastLoad || false,
            postedAt: offerData.postedAt ? new Date(offerData.postedAt) : null,
            expiresAt: offerData.expiresAt ? new Date(offerData.expiresAt) : null,
            price: realPrice,
            // Save only real price from email (null or $0 if not provided)
            specialInstructions: offerData.specialInstructions,
            status: "pending"
          }).returning();
          console.log(`[Email Monitor] \u2713 Created offer #${newOffer.id}`);
          await storage.createBrokerMessage({
            organizationId: 1,
            // Default organization
            offerId: newOffer.id,
            brokerId: brokerId || null,
            direction: "incoming",
            sentVia: "gmail",
            fromEmail: email.from,
            toEmail: email.to,
            subject: email.subject,
            body: email.body,
            gmailMessageId: email.id,
            inReplyTo: email.inReplyTo || null,
            metadata: {
              threadId: email.threadId,
              snippet: email.snippet,
              parseMethod
            }
          });
          console.log(`[Email Monitor] \u2713 Saved incoming message for offer #${newOffer.id}`);
          broadcastEvent({
            id: 0,
            userId: null,
            type: "new_offer",
            entityType: "offer",
            entityId: newOffer.id,
            createdAt: /* @__PURE__ */ new Date(),
            isArchived: false,
            data: {
              offerId: newOffer.id,
              from: `${offerData.pickUpCity}, ${offerData.pickUpState}`,
              to: `${offerData.deliverCity}, ${offerData.deliverState}`,
              cargo: offerData.cargoType,
              price: realPrice,
              // Use real email price (null or $0 if not provided)
              source: "email",
              message: `New freight offer from ${offerData.pickUpCity}, ${offerData.pickUpState} to ${offerData.deliverCity}, ${offerData.deliverState}`
            }
          });
          broadcastEvent({
            id: 0,
            userId: null,
            type: "broker_message_received",
            entityType: "offer",
            entityId: newOffer.id,
            createdAt: /* @__PURE__ */ new Date(),
            isArchived: false,
            data: {
              offerId: newOffer.id,
              brokerId,
              message: "New freight offer email received from broker"
            }
          });
        } catch (error) {
          console.error(`[Email Monitor] Error processing email:`, error);
        }
      }
    } catch (error) {
      console.error("[Email Monitor] Error in monitoring cycle:", error);
    }
  };
  await checkEmails();
  monitorInterval = setInterval(checkEmails, intervalMs);
}
function stopEmailMonitoring() {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
  }
  isMonitoring = false;
  console.log("[Email Monitor] Stopped");
}
function isEmailMonitoringActive() {
  return isMonitoring;
}
var isMonitoring, monitorInterval;
var init_email_monitor = __esm({
  "server/services/email-monitor.ts"() {
    "use strict";
    init_gmail_service();
    init_email_to_offer_parser();
    init_email_regex_parser();
    init_geocoding_service();
    init_db();
    init_schema();
    init_websocket_utils();
    init_storage();
    isMonitoring = false;
    monitorInterval = null;
  }
});

// server/event-simulator.ts
var event_simulator_exports = {};
__export(event_simulator_exports, {
  startEventSimulator: () => startEventSimulator,
  stopEventSimulator: () => stopEventSimulator
});
function startEventSimulator() {
  if (simulatorInterval) {
    console.log("Event simulator already running");
    return;
  }
  console.log("Starting event simulator...");
  const generateRandomEvent = async () => {
    try {
      const sampleOffers = await db.select().from(offers).limit(10);
      const sampleVehicles = await db.select().from(vehicles).limit(10);
      const sampleUsers = await db.select().from(users).limit(5);
      if (sampleOffers.length === 0) {
        console.log("No offers found for event simulation");
        return;
      }
      const eventTypes = ["new_offer", "driver_assigned", "vehicle_alert", "user_bid", "status_change"];
      const randomType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
      let eventData = {};
      let entityType = "";
      let entityId = null;
      let userId = null;
      switch (randomType) {
        case "new_offer": {
          const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
          entityType = "offer";
          entityId = randomOffer.id;
          eventData = {
            pickup: randomOffer.pickupAddress?.slice(0, 20) || "Unknown",
            delivery: randomOffer.deliveryAddress?.slice(0, 20) || "Unknown",
            weight: Math.floor((randomOffer.cargoWeight || 15) / 1e3),
            price: Math.floor(randomOffer.price || 3e3)
          };
          break;
        }
        case "driver_assigned": {
          const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
          const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
          entityType = "offer";
          entityId = randomOffer.id;
          userId = randomUser?.id || null;
          eventData = {
            driverName: randomUser?.username || "John Doe",
            offerId: randomOffer.id
          };
          break;
        }
        case "vehicle_alert": {
          if (sampleVehicles.length === 0) {
            return;
          }
          const randomVehicle = sampleVehicles[Math.floor(Math.random() * sampleVehicles.length)];
          const alertTypes = ["\u041F\u043E\u043B\u043E\u043C\u043A\u0430 \u0434\u0432\u0438\u0433\u0430\u0442\u0435\u043B\u044F", "\u041D\u0438\u0437\u043A\u0438\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0442\u043E\u043F\u043B\u0438\u0432\u0430", "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0442\u0435\u0445\u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u043D\u0438\u0435"];
          const alertType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
          entityType = "vehicle";
          entityId = randomVehicle.id;
          eventData = {
            alertType,
            message: randomVehicle.location || "Houston, TX",
            vehicleId: randomVehicle.id
          };
          break;
        }
        case "user_bid": {
          const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
          const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
          const bidPrice = Math.floor((randomOffer.price || 3e3) * (0.85 + Math.random() * 0.15));
          entityType = "bid";
          entityId = null;
          userId = randomUser?.id || null;
          eventData = {
            userName: randomUser?.username || "Mike Johnson",
            price: bidPrice,
            offerId: randomOffer.id
          };
          break;
        }
        case "status_change": {
          const randomOffer = sampleOffers[Math.floor(Math.random() * sampleOffers.length)];
          const statuses = ["bidding", "awarded", "in_transit", "delivered"];
          const newStatus = statuses[Math.floor(Math.random() * statuses.length)];
          entityType = "offer";
          entityId = randomOffer.id;
          eventData = {
            newStatus,
            oldStatus: randomOffer.status
          };
          break;
        }
      }
      const [newEvent] = await db.insert(events).values({
        type: randomType,
        entityType,
        entityId,
        userId,
        data: eventData
      }).returning();
      broadcastEvent(newEvent);
      console.log(`Generated event: ${randomType} (ID: ${newEvent.id})`);
    } catch (error) {
      console.error("Error generating event:", error);
    }
  };
  const getRandomInterval = () => {
    return Math.floor(3e4 + Math.random() * 3e4);
  };
  const scheduleNextEvent = () => {
    const nextInterval = getRandomInterval();
    simulatorInterval = setTimeout(async () => {
      await generateRandomEvent();
      scheduleNextEvent();
    }, nextInterval);
  };
  scheduleNextEvent();
  console.log("Event simulator started - generating events every 30-60 seconds");
}
function stopEventSimulator() {
  if (simulatorInterval) {
    clearTimeout(simulatorInterval);
    simulatorInterval = null;
    console.log("Event simulator stopped");
  }
}
var simulatorInterval;
var init_event_simulator = __esm({
  async "server/event-simulator.ts"() {
    "use strict";
    init_db();
    init_schema();
    await init_index();
    simulatorInterval = null;
  }
});

// server/index.ts
import express2 from "express";
import cors from "cors";
import session from "express-session";
import createMemoryStore from "memorystore";
import connectPgSimple from "connect-pg-simple";
import fs2 from "fs";
import path3 from "path";
var MemoryStore, PgStore, app, allowedOrigins, sessionStore;
var init_index = __esm({
  async "server/index.ts"() {
    init_db();
    init_routes();
    await init_vite();
    init_websocket();
    init_websocket_utils();
    MemoryStore = createMemoryStore(session);
    PgStore = connectPgSimple(session);
    if (process.env.NODE_ENV === "production") {
      if (!process.env.SESSION_SECRET) {
        console.error("FATAL: SESSION_SECRET must be set in production environment");
        console.error("Set it in deployment secrets before deploying");
        process.exit(1);
      }
      if (!process.env.DATABASE_URL) {
        console.error("FATAL: DATABASE_URL must be set in production environment");
        console.error("Set it in deployment secrets before deploying");
        process.exit(1);
      }
    } else {
      if (!process.env.SESSION_SECRET) {
        console.warn("WARNING: SESSION_SECRET not set. Using insecure default for development only!");
      }
    }
    app = express2();
    allowedOrigins = [
      "https://falcon-drive.replit.app",
      /^https:\/\/.*\.replit\.dev$/,
      "http://127.0.0.1:5000",
      // For screenshot service
      "http://localhost:5000"
    ];
    app.use(cors({
      origin: (origin, callback) => {
        console.log("[CORS] Request from origin:", origin || "same-origin");
        if (!origin) {
          return callback(null, true);
        }
        const isAllowed = allowedOrigins.some((allowed) => {
          if (typeof allowed === "string") {
            return allowed === origin;
          }
          return allowed.test(origin);
        });
        if (isAllowed) {
          console.log("[CORS] \u2713 Allowed origin:", origin);
          callback(null, true);
        } else {
          console.log("[CORS] \u2717 Blocked origin:", origin);
          callback(new Error("Not allowed by CORS"));
        }
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      exposedHeaders: ["Content-Type", "Authorization"],
      preflightContinue: false,
      optionsSuccessStatus: 204
    }));
    app.use(express2.json());
    app.use(express2.urlencoded({ extended: false }));
    sessionStore = process.env.NODE_ENV === "production" ? new PgStore({
      conObject: {
        connectionString: process.env.DATABASE_URL
      },
      createTableIfMissing: true
    }) : new MemoryStore({
      checkPeriod: 864e5
      // prune expired entries every 24h
    });
    app.use(
      session({
        secret: process.env.SESSION_SECRET || "insecure-dev-secret-change-in-production",
        resave: false,
        saveUninitialized: false,
        store: sessionStore,
        cookie: {
          maxAge: 7 * 24 * 60 * 60 * 1e3,
          // 7 days
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax"
        }
      })
    );
    app.use((req, res, next) => {
      const start = Date.now();
      const path4 = req.path;
      let capturedJsonResponse = void 0;
      const originalResJson = res.json;
      res.json = function(bodyJson, ...args) {
        capturedJsonResponse = bodyJson;
        return originalResJson.apply(res, [bodyJson, ...args]);
      };
      res.on("finish", () => {
        const duration = Date.now() - start;
        if (path4.startsWith("/api")) {
          let logLine = `${req.method} ${path4} ${res.statusCode} in ${duration}ms`;
          if (capturedJsonResponse) {
            logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
          }
          if (logLine.length > 80) {
            logLine = logLine.slice(0, 79) + "\u2026";
          }
          log(logLine);
        }
      });
      next();
    });
    (async () => {
      const server = await registerRoutes(app);
      initWebSocketServer(server);
      setTimeout(async () => {
        try {
          const { startEmailMonitoring: startEmailMonitoring2 } = await Promise.resolve().then(() => (init_email_monitor(), email_monitor_exports));
          await startEmailMonitoring2(6e4);
          log("\u2713 Email monitoring started");
        } catch (error) {
          log("Email monitoring failed to start (Gmail not connected?)");
          console.error(error);
        }
      }, 5e3);
      setTimeout(async () => {
        try {
          const { orders: orders2 } = await Promise.resolve().then(() => (init_schema(), schema_exports));
          const existingOrders = await db.select().from(orders2).limit(1);
          if (existingOrders.length === 0) {
            log("No tracking data found. Seeding virtual deliveries...");
            const { seedTrackingData: seedTrackingData2 } = await Promise.resolve().then(() => (init_seed_tracking_data(), seed_tracking_data_exports));
            await seedTrackingData2();
            log("Tracking data seeded successfully!");
          }
        } catch (error) {
          console.error("Error checking/seeding tracking data:", error);
        }
      }, 5e3);
      if (!process.env.REPLIT_DEPLOYMENT) {
        setTimeout(async () => {
          const { startEventSimulator: startEventSimulator2 } = await init_event_simulator().then(() => event_simulator_exports);
          startEventSimulator2();
        }, 5e3);
      }
      app.use((err, _req, res, _next) => {
        const status = err.status || err.statusCode || 500;
        const message = err.message || "Internal Server Error";
        console.error("Express error handler:", err);
        res.status(status).json({ message });
      });
      if (!process.env.REPLIT_DEPLOYMENT) {
        await setupVite(app, server);
      } else {
        const distPublicPath = path3.resolve(import.meta.dirname, "..", "dist", "public");
        const serverPublicPath = path3.resolve(import.meta.dirname, "public");
        if (fs2.existsSync(distPublicPath)) {
          log("Copying static files from dist/public to server/public...");
          if (fs2.existsSync(serverPublicPath)) {
            fs2.rmSync(serverPublicPath, { recursive: true, force: true });
          }
          fs2.cpSync(distPublicPath, serverPublicPath, { recursive: true });
          log("Static files copied successfully");
        } else {
          console.error(`ERROR: dist/public not found at ${distPublicPath}`);
          console.error('Make sure to run "npm run build" before starting production');
        }
        serveStatic(app);
      }
      const port = parseInt(process.env.PORT || "5000", 10);
      server.listen({
        port,
        host: "0.0.0.0",
        reusePort: true
      }, () => {
        log(`serving on port ${port}`);
      });
      server.on("error", (error) => {
        console.error("Server error:", error);
        if (error.code === "EADDRINUSE") {
          console.error(`Port ${port} is already in use`);
        }
        process.exit(1);
      });
    })().catch((error) => {
      console.error("Fatal error during server initialization:", error);
      process.exit(1);
    });
  }
});
await init_index();
export {
  broadcastEvent
};
