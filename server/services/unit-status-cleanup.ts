/**
 * Unit Status Cleanup Service
 * 
 * Automatically clears temporary statuses:
 * - "in_bid": Cleared after 15 minutes (visual indicator only)
 * - "on_load": Kept until manually changed (persistent status)
 * 
 * Runs every 5 minutes to check for expired "in_bid" statuses
 */

import { db } from "../db";
import { units, unitHistory } from "@shared/schema";
import { eq, and, lt, sql } from "drizzle-orm";

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const IN_BID_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

let cleanupInterval: NodeJS.Timeout | null = null;

/**
 * Cleans up expired "in_bid" statuses
 * Changes status from "in_bid" → "available" if lastBidAt is older than 15 minutes
 */
export async function cleanupExpiredBidStatuses() {
  try {
    console.log("[Unit Status Cleanup] Starting cleanup check...");

    // Calculate timeout threshold (current time - 15 minutes)
    const timeoutThreshold = new Date(Date.now() - IN_BID_TIMEOUT_MS);

    // Find all units with "in_bid" status older than 15 minutes
    const expiredUnits = await db
      .select()
      .from(units)
      .where(
        and(
          eq(units.status, "in_bid"),
          lt(units.lastBidAt, timeoutThreshold)
        )
      );

    if (expiredUnits.length === 0) {
      console.log("[Unit Status Cleanup] No expired 'in_bid' statuses found");
      return { cleaned: 0 };
    }

    console.log(`[Unit Status Cleanup] Found ${expiredUnits.length} expired unit(s), clearing...`);

    let cleanedCount = 0;

    // Update each expired unit in a transaction with audit logging
    for (const unit of expiredUnits) {
      try {
        await db.transaction(async (tx) => {
          // Update status to "available"
          await tx
            .update(units)
            .set({
              status: "available",
              updatedAt: new Date(),
            })
            .where(eq(units.id, unit.id));

          // Log the automatic cleanup
          await tx.insert(unitHistory).values({
            unitId: unit.id,
            userId: null, // System action
            action: "status_auto_cleared",
            fieldName: "status",
            oldValue: "in_bid",
            newValue: "available",
            description: `Auto-cleared 'in_bid' status after 15 minutes (lastBidAt: ${unit.lastBidAt?.toISOString()})`,
          });
        });

        cleanedCount++;
        console.log(`[Unit Status Cleanup] ✓ Cleared unit #${unit.unitNumber} (ID: ${unit.id})`);
      } catch (error) {
        console.error(`[Unit Status Cleanup] ✗ Failed to clear unit #${unit.unitNumber}:`, error);
      }
    }

    console.log(`[Unit Status Cleanup] ✓ Cleanup complete: ${cleanedCount}/${expiredUnits.length} units cleared`);

    return { cleaned: cleanedCount, total: expiredUnits.length };
  } catch (error) {
    console.error("[Unit Status Cleanup] Error during cleanup:", error);
    return { cleaned: 0, error };
  }
}

/**
 * Starts the automatic status cleanup job
 * Runs every 5 minutes
 */
export function startStatusCleanupJob() {
  if (cleanupInterval) {
    console.log("[Unit Status Cleanup] Job already running");
    return;
  }

  console.log(`[Unit Status Cleanup] Starting job (interval: ${CLEANUP_INTERVAL_MS / 1000}s, timeout: ${IN_BID_TIMEOUT_MS / 1000}s)`);

  // Run immediately on startup
  cleanupExpiredBidStatuses();

  // Then run every 5 minutes
  cleanupInterval = setInterval(() => {
    cleanupExpiredBidStatuses();
  }, CLEANUP_INTERVAL_MS);

  console.log("[Unit Status Cleanup] ✓ Job started successfully");
}

/**
 * Stops the automatic status cleanup job
 */
export function stopStatusCleanupJob() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    console.log("[Unit Status Cleanup] Job stopped");
  }
}

/**
 * Helper: Manually trigger cleanup (useful for testing)
 */
export async function triggerManualCleanup() {
  console.log("[Unit Status Cleanup] Manual cleanup triggered");
  return await cleanupExpiredBidStatuses();
}
