import { Router } from "express";
import { storage } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/users - Get users with optional role filter
router.get("/", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const { role } = req.query;
    
    // Validate role parameter if provided
    const validRoles = ["carrier", "broker", "admin", "dispatcher", "tracker", "full"];
    if (role && typeof role === "string" && !validRoles.includes(role.toLowerCase())) {
      return res.status(400).json({ 
        error: `Invalid role. Must be one of: ${validRoles.join(", ")}` 
      });
    }
    
    // Only pass organizationId if user is authenticated (not null/undefined)
    const orgFilter = (organizationId !== null && organizationId !== undefined) ? organizationId : undefined;
    
    const users = await storage.getUsers(role ? (role as string).toLowerCase() : undefined, orgFilter);
    
    // Remove password from response
    const sanitizedUsers = users.map((u) => {
      const { password, ...user } = u;
      return user;
    });
    
    res.json({ users: sanitizedUsers });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// GET /api/users/:id - Get single user
router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid user ID" });
    }
    
    const user = await storage.getUser(id);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Remove password from response
    const { password, ...sanitizedUser } = user;
    
    res.json({ user: sanitizedUser });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// PATCH /api/users/profile - Update current user's profile settings
router.patch("/profile", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const schema = z.object({
      emailSignature: z.string().optional(),
      gmailEmail: z.string().email().optional(),
    });

    const validatedData = schema.parse(req.body);

    // Only update fields that are provided
    const updateData: Partial<typeof validatedData> = {};
    if (validatedData.emailSignature !== undefined) {
      updateData.emailSignature = validatedData.emailSignature;
    }
    if (validatedData.gmailEmail !== undefined) {
      updateData.gmailEmail = validatedData.gmailEmail;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "No update data provided" });
    }

    const updatedUser = await storage.updateUser(req.user.id, updateData);

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    // Remove password from response
    const { password, ...sanitizedUser } = updatedUser;

    res.json({ user: sanitizedUser });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid request data", details: error.errors });
    }
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

export default router;
