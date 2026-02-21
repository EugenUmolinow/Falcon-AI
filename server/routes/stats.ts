import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { db } from "../db";
import { bids, users } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.use(authMiddleware);

export interface DispatcherStats {
  userId: number;
  username: string;
  totalBids: number;
  wonBids: number;
  winRate: number;
  totalMargin: number;
}

export interface OrganizationStats {
  totalBids: number;
  wonBids: number;
  totalMargin: number;
}

router.get("/dispatcher-performance", async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    const userRole = req.user?.role;

    if (!organizationId) {
      return res.status(403).json({ error: "No organization access" });
    }

    // Only admin can see dispatcher performance
    if (userRole !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }

    // Get per-dispatcher stats with margin using raw SQL for reliability
    const dispatcherRows = await db.execute(sql`
      SELECT 
        b.user_id,
        u.username,
        COUNT(b.id) as total_bids,
        COUNT(CASE WHEN b.order_id IS NOT NULL THEN 1 END) as won_bids,
        COALESCE(SUM(CASE WHEN b.order_id IS NOT NULL THEN b.margin ELSE 0 END), 0) as total_margin
      FROM bids b
      INNER JOIN users u ON b.user_id = u.id
      WHERE b.organization_id = ${organizationId}
      GROUP BY b.user_id, u.id, u.username
      ORDER BY total_margin DESC
    `);

    // Get organization totals
    const orgRows = await db.execute(sql`
      SELECT 
        COUNT(id) as total_bids,
        COUNT(CASE WHEN order_id IS NOT NULL THEN 1 END) as won_bids,
        COALESCE(SUM(CASE WHEN order_id IS NOT NULL THEN margin ELSE 0 END), 0) as total_margin
      FROM bids
      WHERE organization_id = ${organizationId}
    `);

    const dispatcherStats: DispatcherStats[] = (dispatcherRows.rows as any[]).map((row) => ({
      userId: Number(row.user_id),
      username: row.username || "",
      totalBids: Number(row.total_bids),
      wonBids: Number(row.won_bids),
      winRate: Number(row.total_bids) > 0 
        ? Math.round((Number(row.won_bids) / Number(row.total_bids)) * 100) 
        : 0,
      totalMargin: Number(row.total_margin) || 0,
    }));

    const orgRow = (orgRows.rows as any[])[0];
    const organizationStats: OrganizationStats = {
      totalBids: Number(orgRow?.total_bids) || 0,
      wonBids: Number(orgRow?.won_bids) || 0,
      totalMargin: Number(orgRow?.total_margin) || 0,
    };

    res.json({ dispatchers: dispatcherStats, organization: organizationStats });
  } catch (error: any) {
    console.error("Dispatcher performance stats error:", error);
    res.status(500).json({ error: error.message || "Failed to fetch dispatcher stats" });
  }
});

export default router;
