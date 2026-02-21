import type { Express } from "express";
import { createServer, type Server } from "http";
import authRoutes from "./routes/auth";
import ordersRoutes from "./routes/orders";
import offersRoutes from "./routes/offers";
import bidsRoutes from "./routes/bids";
import brokersRoutes from "./routes/brokers";
import favoriteBrokersRoutes from "./routes/favorite-brokers";
import notificationsRoutes from "./routes/notifications";
import carriersRoutes from "./routes/carriers";
import vehiclesRoutes from "./routes/vehicles";
import ownersRoutes from "./routes/owners";
import usersRoutes from "./routes/users";
import driverRoutes from "./routes/driver";
import driversRoutes from "./routes/drivers";
import unitsRoutes from "./routes/units";
import mobileDriverRoutes from "./routes/mobile-driver";
import agentRoutes from "./routes/agent";
import eventsRoutes from "./routes/events";
import trackingRoutes from "./routes/tracking";
import gmailRoutes from "./routes/gmail";
import dispatchSettingsRoutes from "./routes/dispatch-settings";
import onboardingRoutes from "./routes/onboarding";
import vehicleOnboardingRoutes from "./routes/vehicle-onboarding";
import organizationsRoutes from "./routes/organizations";
import adminRoutes from "./routes/admin";
import pricingRoutes from "./routes/pricing";
import objectStorageRoutes from "./routes/object-storage";
import statsRoutes from "./routes/stats";
import paymentsRoutes from "./routes/payments";
import savedFiltersRoutes from "./routes/saved-filters";
import { handleJSONRPC } from "./jsonrpc/brokerage";
import { handleCRM2JSONRPC } from "./jsonrpc/crm2";

export async function registerRoutes(app: Express): Promise<Server> {
  // Register all API routes with /api prefix
  app.use("/api/auth", authRoutes);
  app.use("/api/orders", ordersRoutes);
  app.use("/api/offers", offersRoutes);
  app.use("/api/bids", bidsRoutes);
  app.use("/api/brokers", brokersRoutes);
  app.use("/api/favorite-brokers", favoriteBrokersRoutes);
  app.use("/api/notifications", notificationsRoutes);
  app.use("/api/carriers", carriersRoutes);
  app.use("/api/vehicles", vehiclesRoutes);
  app.use("/api/owners", ownersRoutes);
  app.use("/api/users", usersRoutes);
  app.use("/api/driver", driverRoutes);
  app.use("/api/drivers", driversRoutes);
  app.use("/api/units", unitsRoutes);
  app.use("/api/v1", mobileDriverRoutes);
  app.use("/api/agent", agentRoutes);
  app.use("/api/events", eventsRoutes);
  app.use("/api/tracking", trackingRoutes);
  app.use("/api/gmail", gmailRoutes);
  app.use("/api/dispatch-settings", dispatchSettingsRoutes);
  app.use("/api/onboarding", onboardingRoutes);
  app.use("/api/vehicle-onboarding", vehicleOnboardingRoutes);
  app.use("/api/organizations", organizationsRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/pricing", pricingRoutes);
  app.use("/api/object-storage", objectStorageRoutes);
  app.use("/api/stats", statsRoutes);
  app.use("/api/saved-filters", savedFiltersRoutes);
  app.use("/api", paymentsRoutes);

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: "1.0.0"
    });
  });

  // JSONRPC Brokerage API endpoint
  app.post("/jsonrpc/brokerage", handleJSONRPC);
  
  // JSONRPC CRM2 HR Platform API endpoint
  app.post("/jsonrpc/crm2", handleCRM2JSONRPC);

  const httpServer = createServer(app);

  return httpServer;
}
