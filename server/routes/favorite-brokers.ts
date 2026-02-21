import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// GET /api/favorite-brokers - Get all favorite brokers for current user
router.get("/", authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const favoriteBrokers = await storage.getFavoriteBrokers(req.user.id);
    res.json(favoriteBrokers);
  } catch (error) {
    console.error("Get favorite brokers error:", error);
    res.status(500).json({ error: "Failed to fetch favorite brokers" });
  }
});

// POST /api/favorite-brokers - Add broker to favorites
router.post("/", authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const schema = z.object({
      brokerId: z.number(),
    });

    const { brokerId } = schema.parse(req.body);

    // Verify broker exists
    const broker = await storage.getBroker(brokerId);
    if (!broker) {
      return res.status(404).json({ error: "Broker not found" });
    }

    await storage.addFavoriteBroker(req.user.id, brokerId);
    res.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid request data", details: error.errors });
    }
    console.error("Add favorite broker error:", error);
    res.status(500).json({ error: "Failed to add favorite broker" });
  }
});

// DELETE /api/favorite-brokers/:brokerId - Remove broker from favorites
router.delete("/:brokerId", authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerId = parseInt(req.params.brokerId);
    if (isNaN(brokerId)) {
      return res.status(400).json({ error: "Invalid broker ID" });
    }

    await storage.removeFavoriteBroker(req.user.id, brokerId);
    res.json({ success: true });
  } catch (error) {
    console.error("Remove favorite broker error:", error);
    res.status(500).json({ error: "Failed to remove favorite broker" });
  }
});

// GET /api/favorite-brokers/check/:brokerId - Check if broker is favorited
router.get("/check/:brokerId", authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const brokerId = parseInt(req.params.brokerId);
    if (isNaN(brokerId)) {
      return res.status(400).json({ error: "Invalid broker ID" });
    }

    const isFavorite = await storage.isBrokerFavorite(req.user.id, brokerId);
    res.json({ isFavorite });
  } catch (error) {
    console.error("Check favorite broker error:", error);
    res.status(500).json({ error: "Failed to check favorite status" });
  }
});

export default router;
