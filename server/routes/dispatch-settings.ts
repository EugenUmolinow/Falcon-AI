import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { db } from "../db";
import { organizations } from "@shared/schema";
import { eq } from "drizzle-orm";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Validation schema for dispatch settings (Unified Pricing Engine v2.0)
const dispatchSettingsSchema = z.object({
  autoMode: z.enum(["full", "semi", "manual"]),
  distanceFilterMiles: z.number().min(0), // No max limit - any distance allowed
  dispatcherMarginPercent: z.number().min(0).max(100), // Dispatcher margin: 0-100%
  sendEmailImmediately: z.boolean(),
  emailSignature: z.string().min(1).max(5000), // Organization-specific email signature (supports rich HTML)
});

// GET /api/dispatch-settings - Get organization's dispatch settings
router.get("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!req.user.organizationId) {
      return res.status(400).json({ error: "Organization ID is required" });
    }

    let settings = await storage.getDispatchSettings(req.user.organizationId);
    
    // Auto-create default settings if not exist
    if (!settings) {
      settings = await storage.createDispatchSettings({
        organizationId: req.user.organizationId,
        autoMode: "manual",
        distanceFilterMiles: 200,
        dispatcherMarginPercent: 12.0, // Default 12% dispatcher margin
        sendEmailImmediately: true,
        emailSignature: "<p>Best regards,<br>Falcon AI TMS Dispatch Team</p>",
      });
    }
    
    // Also fetch organization MC# for manual bid template
    const org = await db.select({ mcNumber: organizations.mcNumber })
      .from(organizations)
      .where(eq(organizations.id, req.user.organizationId))
      .limit(1);
    
    const mcNumber = org.length > 0 ? org[0].mcNumber : null;
    
    res.json({ settings, mcNumber });
  } catch (error) {
    console.error("Get dispatch settings error:", error);
    res.status(500).json({ error: "Failed to fetch dispatch settings" });
  }
});

// PUT /api/dispatch-settings - Update organization's dispatch settings (admin only)
router.put("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!req.user.organizationId) {
      return res.status(400).json({ error: "Organization ID is required" });
    }

    // Check admin permissions
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: "Only administrators can modify dispatch settings" });
    }

    // Validate request body
    const validationResult = dispatchSettingsSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: "Invalid dispatch settings", 
        details: validationResult.error.errors 
      });
    }

    const settings = validationResult.data;

    // Unified Pricing Engine v2.1 - dispatcher margin is configurable (0-100%)
    let updatedSettings = await storage.updateDispatchSettings(req.user.organizationId, settings);
    
    // Create settings if they don't exist yet
    if (!updatedSettings) {
      updatedSettings = await storage.createDispatchSettings({
        organizationId: req.user.organizationId,
        ...settings,
      });
    }
    
    res.json({ settings: updatedSettings });
  } catch (error) {
    console.error("Update dispatch settings error:", error);
    res.status(500).json({ error: "Failed to update dispatch settings" });
  }
});

export default router;
