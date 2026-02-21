import { Router } from "express";
import { storage } from "../storage";
import { insertOfferSchema, createManualOfferSchema } from "@shared/schema";
import { validateRequest } from "../middleware/validation";
import { authMiddleware } from "../middleware/auth";
import { getRecommendedDriverPrice } from "../services/carrier-pricing-service";
import { AutoDispatchService } from "../services/auto-dispatch";
import { calculateRouteDistance } from "../services/route-distance-service";
import { z } from "zod";

const router = Router();

// GET /api/offers - Get all offers with optional filters and pagination
router.get("/", authMiddleware, async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { status, userId, page, limit, sortBy, sortOrder, searchQuery, brokerId, brokerIds, pickupState, pickupStates, deliveryStates } = req.query;
    
    // Validate status parameter
    const validStatuses = ["open", "bidding", "awarded", "rejected", "pending"];
    if (status && typeof status === "string" && !validStatuses.includes(status.toLowerCase())) {
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` 
      });
    }
    
    // Validate and parse pagination parameters
    const parsedPage = page ? parseInt(page as string) : 1;
    const parsedLimit = limit ? parseInt(limit as string) : 50;
    
    if (isNaN(parsedPage) || parsedPage < 1) {
      return res.status(400).json({ error: "Invalid page parameter. Must be a positive number." });
    }
    
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 200) {
      return res.status(400).json({ error: "Invalid limit parameter. Must be between 1 and 200." });
    }
    
    // Validate userId parameter
    if (userId) {
      const parsedUserId = parseInt(userId as string);
      if (isNaN(parsedUserId)) {
        return res.status(400).json({ error: "Invalid userId. Must be a number." });
      }
    }
    
    // Validate sort parameters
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
    
    const filters: any = {
      page: parsedPage,
      limit: parsedLimit,
      currentUserId: req.user?.id, // For per-user read status tracking
      organizationId, // For calculating nearest unit based on user's organization
    };
    
    // Shared offer pool: All organizations see all offers
    // organizationId is used for calculating nearest unit, not filtering offers
    
    if (status) filters.status = (status as string).toLowerCase();
    if (userId) filters.userId = parseInt(userId as string);
    if (sortBy) filters.sortBy = sortBy;
    if (sortOrder) filters.sortOrder = sortOrder as 'asc' | 'desc';
    if (searchQuery && typeof searchQuery === 'string') filters.searchQuery = searchQuery;
    
    // Broker filter - support both single brokerId and multiple brokerIds
    if (brokerIds) {
      const ids = Array.isArray(brokerIds) ? brokerIds : [brokerIds];
      filters.brokerIds = ids.map((id: any) => parseInt(id as string)).filter((id: number) => !isNaN(id));
    } else if (brokerId) {
      filters.brokerId = parseInt(brokerId as string);
    }
    
    // Pickup states filter (array)
    if (pickupStates) {
      const states = Array.isArray(pickupStates) ? pickupStates : [pickupStates];
      filters.pickupStates = states.filter((s: any) => typeof s === 'string' && s.length > 0);
    } else if (pickupState && typeof pickupState === 'string') {
      // Backward compatibility with single pickupState
      filters.pickupStates = [pickupState];
    }
    
    // Delivery states filter (array)
    if (deliveryStates) {
      const states = Array.isArray(deliveryStates) ? deliveryStates : [deliveryStates];
      filters.deliveryStates = states.filter((s: any) => typeof s === 'string' && s.length > 0);
    }
    
    const result = await storage.getOffers(filters);
    res.json(result);
  } catch (error) {
    console.error("Get offers error:", error);
    res.status(500).json({ error: "Failed to fetch offers" });
  }
});

// POST /api/offers - Create offer manually (dispatcher creates)
router.post("/", authMiddleware, validateRequest(createManualOfferSchema), async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const data = req.body;
    let brokerId = data.brokerId;

    // If no brokerId provided, create or find broker
    if (!brokerId && data.brokerEmail) {
      // Check if broker exists by email
      const existingBroker = await storage.getBrokerByEmail(data.brokerEmail, organizationId);
      
      if (existingBroker) {
        brokerId = existingBroker.id;
      } else {
        // Create new broker
        const newBroker = await storage.createBroker({
          organizationId,
          email: data.brokerEmail,
          name: data.brokerName || null,
          phone: data.brokerPhone || null,
          company: data.brokerCompany || null,
        });
        brokerId = newBroker.id;
      }
    }

    if (!brokerId) {
      return res.status(400).json({ error: "Broker information is required" });
    }

    // Calculate route distance using Google Maps Directions API
    let distanceMiles: number | null = null;
    if (data.pickupAddress && data.deliveryAddress) {
      try {
        console.log(`[Create Offer] Calculating route distance: ${data.pickupAddress} → ${data.deliveryAddress}`);
        const routeResult = await calculateRouteDistance(data.pickupAddress, data.deliveryAddress);
        if (routeResult) {
          distanceMiles = Math.round(routeResult.distanceMiles);
          console.log(`[Create Offer] Route distance calculated: ${distanceMiles} miles`);
        }
      } catch (routeError) {
        console.error('[Create Offer] Failed to calculate route distance:', routeError);
      }
    }

    // Create offer
    const offer = await storage.createOffer({
      organizationId,
      userId: req.user.id,
      pickupAddress: data.pickupAddress,
      pickupLat: data.pickupLat || null,
      pickupLng: data.pickupLng || null,
      pickupCity: data.pickupCity || null,
      pickupState: data.pickupState || null,
      pickupDate: data.pickupDate ? new Date(data.pickupDate) : null,
      deliveryAddress: data.deliveryAddress,
      deliveryLat: data.deliveryLat || null,
      deliveryLng: data.deliveryLng || null,
      deliveryCity: data.deliveryCity || null,
      deliveryState: data.deliveryState || null,
      deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : null,
      vehicleRequired: data.vehicleRequired || null,
      cargoDescription: data.cargoDescription || null,
      cargoWeight: data.cargoWeight || null,
      cargoDimensions: data.cargoDimensions || null,
      palletCount: data.palletCount || null,
      price: data.price || null,
      distanceMiles: distanceMiles,
      brokerId,
      brokerEmail: data.brokerEmail,
      status: "open",
    });

    res.json(offer);
  } catch (error) {
    console.error("Create offer error:", error);
    res.status(500).json({ error: "Failed to create offer" });
  }
});

// POST /api/offers/:id/recommend-driver-price - Get recommended driver price (public for viewing)
router.post("/:id/recommend-driver-price", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    const offer = await storage.getOffer(id);
    
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }
    
    // Call Carrier Pricing Service to get recommended driver price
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
      breakdown: recommendation.breakdown,
    });
  } catch (error) {
    console.error("Get driver price recommendation error:", error);
    res.status(500).json({ error: "Failed to get price recommendation" });
  }
});

// POST /api/offers/calculate-route - Calculate route distance and price via Google Maps and Carrier Pricing Engine
router.post("/calculate-route", async (req, res) => {
  try {
    const { origin, destination, vehicleType } = req.body;
    
    if (!origin || !destination) {
      return res.status(400).json({ error: "Origin and destination are required" });
    }
    
    // Calculate route distance using Google Maps Directions API
    const routeResult = await calculateRouteDistance(origin, destination);
    
    if (!routeResult) {
      return res.json({ 
        success: false, 
        message: "Unable to calculate route distance. Google Maps API may be unavailable or route not found." 
      });
    }
    
    let suggestedPrice = null;
    
    // Simple price calculation based on distance and vehicle type
    if (vehicleType && routeResult.distanceMiles) {
      const baseRates: Record<string, number> = {
        'CARGO VAN': 1.5,
        'SPRINTER': 1.7,
        'SMALL STRAIGHT': 2.0,
        'LARGE STRAIGHT': 2.5,
        'TRACTOR': 3.0,
      };
      
      const ratePerMile = baseRates[vehicleType] || 1.5;
      suggestedPrice = Math.round(routeResult.distanceMiles * ratePerMile);
    }
    
    res.json({
      success: true,
      distance: routeResult.distanceMiles,
      distanceMeters: routeResult.distanceMeters,
      duration: routeResult.durationText,
      durationSeconds: routeResult.durationSeconds,
      suggestedPrice,
    });
  } catch (error) {
    console.error("Calculate route distance error:", error);
    res.status(500).json({ error: "Failed to calculate route distance" });
  }
});

// POST /api/offers/:id/calculate-route - Calculate route distance via Google Maps (public for viewing)
router.post("/:id/calculate-route", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    const { origin, destination } = req.body;
    
    if (!origin || !destination) {
      return res.status(400).json({ error: "Origin and destination are required" });
    }
    
    // Calculate route distance using Google Maps Directions API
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
      durationSeconds: routeResult.durationSeconds,
    });
  } catch (error) {
    console.error("Calculate route distance error:", error);
    res.status(500).json({ error: "Failed to calculate route distance" });
  }
});

// All other routes require authentication
router.use(authMiddleware);

// GET /api/offers/search - Search offers
router.get("/search", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { q } = req.query;
    
    if (!q || typeof q !== "string") {
      return res.status(400).json({ error: "Search term is required" });
    }
    
    const offers = await storage.searchOffers(q, organizationId);
    res.json({ offers });
  } catch (error) {
    console.error("Search offers error:", error);
    res.status(500).json({ error: "Failed to search offers" });
  }
});

// GET /api/offers/:id - Get single offer
router.get("/:id", async (req, res) => {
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

// POST /api/offers/:id/mark-read - Mark offer as read by current user
router.post("/:id/mark-read", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const offerId = parseInt(req.params.id);
    
    if (isNaN(offerId)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    // Check if offer exists
    const offer = await storage.getOffer(offerId);
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }
    
    // Mark as read (will be idempotent - composite PK prevents duplicates)
    await storage.markOfferAsRead(offerId, req.user.id, req.user.organizationId ?? null);
    
    res.json({ success: true });
  } catch (error) {
    console.error("Mark offer as read error:", error);
    res.status(500).json({ error: "Failed to mark offer as read" });
  }
});

// POST /api/offers - Create new offer
const createOfferSchema = insertOfferSchema.omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

router.post("/", validateRequest(createOfferSchema), async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    const offer = await storage.createOffer({
      ...req.body,
      userId: req.user.id,
      organizationId: req.user?.organizationId ?? null,
    });
    res.status(201).json({ offer });
  } catch (error) {
    console.error("Create offer error:", error);
    res.status(500).json({ error: "Failed to create offer" });
  }
});

// PATCH /api/offers/:id - Update offer
router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    const offer = await storage.updateOffer(id, req.body);
    
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }
    
    res.json({ offer });
  } catch (error) {
    console.error("Update offer error:", error);
    res.status(500).json({ error: "Failed to update offer" });
  }
});

// DELETE /api/offers/:id - Delete offer
router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    const deleted = await storage.deleteOffer(id);
    
    if (!deleted) {
      return res.status(404).json({ error: "Offer not found" });
    }
    
    res.json({ message: "Offer deleted successfully" });
  } catch (error) {
    console.error("Delete offer error:", error);
    res.status(500).json({ error: "Failed to delete offer" });
  }
});

// POST /api/offers/:id/auto-dispatch - Execute auto-dispatch workflow for an offer
router.post("/:id/auto-dispatch", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }
    
    // Get authenticated user
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    // Optional custom notes from request body
    const { notes } = req.body;
    
    console.log(`[API] Auto-dispatch requested for offer #${id} by user #${userId}`);
    
    // Execute auto-dispatch workflow
    const autoDispatch = new AutoDispatchService(storage);
    const result = await autoDispatch.dispatchOffer(id, userId, notes, organizationId);
    
    if (!result.success) {
      // Check if offer was not found (404)
      const offerNotFound = result.errors?.some(e => e.includes("not found"));
      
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
        aiInsights: result.aiInsights,
      },
      warnings: result.errors, // Include warnings if any (e.g., email send failure)
    });
  } catch (error) {
    console.error("Auto-dispatch error:", error);
    res.status(500).json({ error: "Failed to execute auto-dispatch" });
  }
});

// POST /api/offers/archive-old - Archive offers older than specified days
router.post("/archive-old", authMiddleware, async (req, res) => {
  try {
    const { daysOld } = req.body;
    
    // Validate daysOld parameter
    if (!daysOld || typeof daysOld !== "number" || daysOld < 1) {
      return res.status(400).json({ 
        error: "Invalid daysOld parameter. Must be a positive number." 
      });
    }
    
    console.log(`[API] Archiving offers older than ${daysOld} days`);
    
    const archivedCount = await storage.archiveOldOffers(daysOld);
    
    res.json({
      message: `Successfully archived ${archivedCount} offer(s)`,
      archivedCount,
    });
  } catch (error) {
    console.error("Archive offers error:", error);
    res.status(500).json({ error: "Failed to archive offers" });
  }
});

export default router;
