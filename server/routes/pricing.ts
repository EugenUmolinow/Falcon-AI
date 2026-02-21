import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { UnifiedPricingEngine, PricingContext } from "../services/unified-pricing-engine";
import { AIPricingRecommendations } from "../services/ai-pricing-recommendations";
import { z } from "zod";

const router = Router();
router.use(authMiddleware);

// POST /api/pricing/calculate
// Calculate pricing for an offer with optional custom settings
router.post("/calculate", async (req, res) => {
  try {
    const schema = z.object({
      offerId: z.number(),
      vehicleId: z.number().optional(), // Optional vehicle for v2.1 context & AI recommendations
      vehicleType: z.string().optional(),
      customMarginPercent: z.number().optional(),
    });

    const { offerId, vehicleId, vehicleType, customMarginPercent } = schema.parse(req.body);
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id;

    // Get dispatcher margin from organization settings (if not custom)
    let marginPercent = customMarginPercent;
    if (marginPercent === undefined && organizationId) {
      const settings = await storage.getDispatchSettings(organizationId);
      if (settings) {
        marginPercent = settings.dispatcherMarginPercent;
        console.log(`[Pricing API] Using organization margin: ${marginPercent}%`);
      }
    }

    // Get offer
    const offer = await storage.getOffer(offerId, organizationId);
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }

    // Build v2.1 PricingContext if vehicle is provided
    let pricingContext: PricingContext | undefined;
    let vehicle = null;
    let driver = null;
    
    if (vehicleId) {
      vehicle = await storage.getVehicle(vehicleId, organizationId);
      if (vehicle) {
        // Get assigned driver for this vehicle
        driver = await storage.getDriverByVehicleId(vehicleId);
        
        pricingContext = {
          vehicle: {
            size: vehicle.size,
            payloadLbs: vehicle.payloadLbs,
            isDockHigh: vehicle.isDockHigh,
            speedMph: vehicle.speedMph,
          },
          driver: driver ? {
            driverType: driver.driverType,
            driverNotes: driver.driverNotes,
          } : undefined,
        };
        
        console.log(`[Pricing API] v2.1 context: Vehicle #${vehicleId} (${vehicle.vehicleType}), Driver: ${driver ? `${driver.firstName} ${driver.lastName} (${driver.driverType || 'solo'})` : 'none'}`);
      }
    }

    // Calculate pricing using Unified Pricing Engine v2.1 with context
    const pricingResult = UnifiedPricingEngine.calculatePrice(
      offer,
      vehicleType || vehicle?.vehicleType,
      marginPercent,
      pricingContext
    );

    // Get AI recommendations if vehicle is provided (use already fetched vehicle)
    let aiRecommendation = null;
    if (vehicle) {
      aiRecommendation = await AIPricingRecommendations.getRecommendation(
        offer,
        vehicle,
        pricingResult
      );
    }

    // Save audit to database (non-blocking, optional)
    let auditId = null;
    try {
      const audit = await storage.createPricingAudit({
        offerId: offer.id,
        vehicleId: vehicleId || null,
        userId: userId || null,
        
        // Input parameters
        distanceMiles: pricingResult.distanceMiles,
        weightLbs: pricingResult.breakdown.weightLbs,
        vehicleType: pricingResult.breakdown.vehicleType,
        
        // Special requirements flags
        isFragile: offer.isFragile || false,
        isRefrigerated: offer.isRefrigerated || false,
        isUrgent: offer.isUrgent || false,
        isHazmat: offer.isHazmat || false,
        
        // Calculated pricing from breakdown
        marketRate: pricingResult.breakdown.marketRate,
        marketRateRange: pricingResult.breakdown.marketRateRange,
        weightMultiplier: pricingResult.breakdown.weightMultiplier,
        vehicleMultiplier: pricingResult.breakdown.vehicleMultiplier,
        specialMultiplier: pricingResult.breakdown.specialMultiplier,
        appliedSurcharges: JSON.stringify(pricingResult.breakdown.appliedSurcharges),
        
        calculatedPrice: pricingResult.breakdown.calculatedPrice,
        minimumGuarantee: pricingResult.breakdown.minimumGuarantee,
        driverCost: pricingResult.driverCost,
        
        ourMargin: pricingResult.ourMargin,
        ourMarginPercent: pricingResult.ourMarginPercent,
        ourBid: pricingResult.ourBid,
        
        // Flags
        minimumApplied: pricingResult.minimumApplied,
        
        // Metadata
        calculationMethod: pricingResult.breakdown.method,
        confidence: pricingResult.breakdown.confidence,
        
        // AI recommendation (if available)
        aiRecommendedPrice: aiRecommendation?.recommendedPrice || null,
        aiReasoning: aiRecommendation?.reasoning || null,
        aiWinProbability: aiRecommendation?.winProbability || null,
      });
      auditId = audit.id;
    } catch (auditError) {
      // Audit is optional - don't fail the request if it fails
      console.warn("[Pricing API] Failed to save audit (non-critical):", auditError instanceof Error ? auditError.message : auditError);
    }

    res.json({
      success: true,
      pricing: {
        ...pricingResult,
        aiRecommendation: aiRecommendation || null,
      },
      auditId,
    });
  } catch (error: any) {
    console.error("[Pricing API] Calculate error:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid request", details: error.errors });
    }
    
    res.status(500).json({ error: "Failed to calculate pricing", message: error.message });
  }
});

// GET /api/pricing/audits/:offerId
// Get pricing audit trail for an offer
router.get("/audits/:offerId", async (req, res) => {
  try {
    const offerId = parseInt(req.params.offerId);
    const organizationId = req.user?.organizationId ?? null;

    if (isNaN(offerId)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }

    // Verify offer exists and user has access
    const offer = await storage.getOffer(offerId, organizationId);
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }

    // Get all audits for this offer
    const audits = await storage.getPricingAudits(offerId);

    res.json({
      success: true,
      audits: audits.map(audit => ({
        ...audit,
        appliedSurcharges: audit.appliedSurcharges 
          ? JSON.parse(audit.appliedSurcharges as string)
          : [],
      })),
    });
  } catch (error: any) {
    console.error("[Pricing API] Get audits error:", error);
    res.status(500).json({ error: "Failed to fetch pricing audits", message: error.message });
  }
});

// GET /api/pricing/recommendations/:offerId
// Get AI pricing recommendations for an offer
router.get("/recommendations/:offerId", async (req, res) => {
  try {
    const offerId = parseInt(req.params.offerId);
    const organizationId = req.user?.organizationId ?? null;

    if (isNaN(offerId)) {
      return res.status(400).json({ error: "Invalid offer ID" });
    }

    // Verify offer exists and user has access
    const offer = await storage.getOffer(offerId, organizationId);
    if (!offer) {
      return res.status(404).json({ error: "Offer not found" });
    }

    res.json({
      success: true,
      message: "Use POST /api/pricing/calculate with vehicleId to get AI recommendations",
    });
  } catch (error: any) {
    console.error("[Pricing API] Get recommendations error:", error);
    res.status(500).json({ error: "Failed to fetch AI recommendations", message: error.message });
  }
});

export default router;
