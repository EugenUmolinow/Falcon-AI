import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// GET /api/brokers - Get brokers with pagination and search
router.get("/", authMiddleware, async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { search, page, limit } = req.query;
    
    // Parse pagination parameters
    const parsedPage = page ? parseInt(page as string) : 1;
    const parsedLimit = limit ? parseInt(limit as string) : 50;
    
    if (isNaN(parsedPage) || parsedPage < 1) {
      return res.status(400).json({ error: "Invalid page parameter" });
    }
    
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 2000) {
      return res.status(400).json({ error: "Invalid limit parameter" });
    }
    
    // Get brokers with pagination and search
    const result = await storage.getBrokers({
      search: search as string | undefined,
      page: parsedPage,
      limit: parsedLimit,
      organizationId,
    });
    
    res.json(result);
  } catch (error) {
    console.error("Get brokers error:", error);
    res.status(500).json({ error: "Failed to fetch brokers" });
  }
});

// PATCH /api/brokers/:id - Update broker notes
const updateBrokerSchema = z.object({
  notes: z.string().optional(),
});

router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const brokerId = parseInt(req.params.id);
    
    if (isNaN(brokerId)) {
      return res.status(400).json({ error: "Invalid broker ID" });
    }
    
    // Validate request body
    const validation = updateBrokerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: "Invalid request data", details: validation.error });
    }
    
    // Update broker notes without organization isolation
    // Notes are shared across all organizations
    const updatedBroker = await storage.updateBroker(
      brokerId,
      { notes: validation.data.notes }
    );
    
    if (!updatedBroker) {
      return res.status(404).json({ error: "Broker not found" });
    }
    
    res.json(updatedBroker);
  } catch (error) {
    console.error("Update broker error:", error);
    res.status(500).json({ error: "Failed to update broker" });
  }
});

export default router;
