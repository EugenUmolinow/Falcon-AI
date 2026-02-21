import { Router } from "express";
import { storage } from "../storage";
import { insertCarrierSchema } from "@shared/schema";
import { validateRequest } from "../middleware/validation";
import { authMiddleware } from "../middleware/auth";

const router = Router();
router.use(authMiddleware);

// GET /api/carriers
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { userId } = req.query;
    const carriers = await storage.getCarriers(
      userId ? parseInt(userId as string) : undefined,
      organizationId
    );
    res.json({ carriers });
  } catch (error) {
    console.error("Get carriers error:", error);
    res.status(500).json({ error: "Failed to fetch carriers" });
  }
});

// GET /api/carriers/:id
router.get("/:id", async (req, res) => {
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

// POST /api/carriers
const createCarrierSchema = insertCarrierSchema.pick({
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
  status: true,
});

router.post("/", validateRequest(createCarrierSchema), async (req, res) => {
  try {
    const carrier = await storage.createCarrier({
      ...req.body,
      organizationId: req.user?.organizationId ?? null,
    });
    res.status(201).json({ carrier });
  } catch (error) {
    console.error("Create carrier error:", error);
    res.status(500).json({ error: "Failed to create carrier" });
  }
});

// PATCH /api/carriers/:id
router.patch("/:id", async (req, res) => {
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

// DELETE /api/carriers/:id
router.delete("/:id", async (req, res) => {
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

export default router;
