import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

// Extend Express types
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        email: string;
        role: string;
        licenseType: string;
        organizationId: number | null;
      };
    }
  }
}

// Extend express-session types
declare module "express-session" {
  interface SessionData {
    userId: number;
    organizationId: number | null;
  }
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get user from database
    const user = await storage.getUser(req.session.userId);
    
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    // Ensure organizationId is in session (for existing sessions)
    if (req.session && user.organizationId && !req.session.organizationId) {
      req.session.organizationId = user.organizationId;
    }

    // Attach user to request with organizationId for data isolation
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      licenseType: user.licenseType || 'dispatcher',
      organizationId: user.organizationId || null,
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}

export function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (req.user.role !== role && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }

    next();
  };
}
